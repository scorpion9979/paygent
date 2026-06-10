import type { AnchorEvidence, AnchorReviewRun } from "@/lib/types";

type Fetcher = typeof fetch;

type AnchorBrowserClientOptions = {
  apiKey: string;
  baseUrl?: string;
  fetcher?: Fetcher;
};

type AnchorResult = {
  pageLoaded?: unknown;
  domainMatchesCriteria?: unknown;
  requiredSectionsFound?: unknown;
  missingRequirements?: unknown;
  brokenInteractions?: unknown;
  placeholderCopyFound?: unknown;
  confidence?: unknown;
  designScore?: unknown;
  notes?: unknown;
  desktopScreenshot?: unknown;
  mobileScreenshot?: unknown;
  anchorRecordingUrl?: unknown;
};

type AnchorResultEnvelope = {
  result?: unknown;
};

const ANCHOR_BASE_URL = "https://api.anchorbrowser.io";

export class AnchorBrowserClient {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly fetcher: Fetcher;

  constructor({
    apiKey,
    baseUrl = ANCHOR_BASE_URL,
    fetcher = fetch,
  }: AnchorBrowserClientOptions) {
    if (!apiKey) {
      throw new Error("ANCHOR_API_KEY is required to run live browser review.");
    }

    this.apiKey = apiKey;
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.fetcher = fetcher;
  }

  async verify(reviewRun: AnchorReviewRun): Promise<AnchorEvidence> {
    const response = await this.fetcher(`${this.baseUrl}/v1/tools/perform-web-task`, {
      method: "POST",
      headers: {
        "anchor-api-key": this.apiKey,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        url: reviewRun.targetUrl,
        prompt: reviewRun.prompt,
        agent: "browser-use",
        detect_elements: true,
        human_intervention: false,
        highlight_elements: true,
        max_steps: 80,
        async: false,
        output_schema: anchorOutputSchema,
      }),
    });

    if (!response.ok) {
      throw new Error(`Anchor review failed: ${await readError(response)}`);
    }

    const payload = (await response.json()) as AnchorPayload;

    const result = unwrapAnchorResult(payload);
    const [desktopScreenshot, mobileScreenshot] = await Promise.all([
      this.captureScreenshot(reviewRun.targetUrl, 1440, 1100),
      this.captureScreenshot(reviewRun.targetUrl, 390, 844),
    ]);

    return {
      targetUrl: reviewRun.targetUrl,
      pageLoaded: coerceBoolean(result.pageLoaded),
      domainMatchesCriteria: coerceBoolean(result.domainMatchesCriteria),
      requiredSectionsFound: coerceStringArray(result.requiredSectionsFound),
      missingRequirements: coerceStringArray(result.missingRequirements),
      brokenInteractions: coerceStringArray(result.brokenInteractions),
      placeholderCopyFound: coerceBoolean(result.placeholderCopyFound),
      desktopScreenshot: coerceScreenshot(
        result.desktopScreenshot,
        desktopScreenshot,
      ),
      mobileScreenshot: coerceScreenshot(result.mobileScreenshot, mobileScreenshot),
      anchorRecordingUrl:
        coerceOptionalString(result.anchorRecordingUrl) ??
        "https://anchorbrowser.io",
      confidence: coerceScore(result.confidence),
      designScore: coerceDesignScore(result.designScore),
      notes:
        coerceOptionalString(result.notes) ??
        "Anchor completed browser inspection without extra notes.",
    };
  }

  private async captureScreenshot(
    url: string,
    width: number,
    height: number,
  ): Promise<string> {
    const response = await this.fetcher(`${this.baseUrl}/v1/tools/screenshot`, {
      method: "POST",
      headers: {
        "anchor-api-key": this.apiKey,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        url,
        width,
        height,
        wait: 1200,
        image_quality: 92,
        capture_full_height: false,
        scroll_all_content: false,
      }),
    });

    if (!response.ok) {
      throw new Error(`Anchor screenshot failed: ${await readError(response)}`);
    }

    const buffer = Buffer.from(await response.arrayBuffer());

    return `data:image/png;base64,${buffer.toString("base64")}`;
  }
}

const anchorOutputSchema = {
  type: "object",
  required: [
    "pageLoaded",
    "domainMatchesCriteria",
    "requiredSectionsFound",
    "missingRequirements",
    "brokenInteractions",
    "placeholderCopyFound",
    "confidence",
    "designScore",
    "notes",
  ],
  properties: {
    pageLoaded: { type: "boolean" },
    domainMatchesCriteria: { type: "boolean" },
    requiredSectionsFound: { type: "array", items: { type: "string" } },
    missingRequirements: { type: "array", items: { type: "string" } },
    brokenInteractions: { type: "array", items: { type: "string" } },
    placeholderCopyFound: { type: "boolean" },
    confidence: { type: "number", minimum: 0, maximum: 1 },
    designScore: { type: "number", minimum: 0, maximum: 100 },
    notes: { type: "string" },
    desktopScreenshot: { type: "string" },
    mobileScreenshot: { type: "string" },
    anchorRecordingUrl: { type: "string" },
  },
};

type AnchorPayload = {
  data?: { result?: unknown };
  result?: unknown;
};

function unwrapAnchorResult(payload: AnchorPayload): AnchorResult {
  const candidates = [payload.data?.result, payload.result];

  for (const candidate of candidates) {
    const result = normalizeAnchorResult(candidate);

    if (result) {
      return result;
    }
  }

  throw new Error("Anchor response did not include a parseable result.");
}

function normalizeAnchorResult(candidate: unknown): AnchorResult | null {
  if (!candidate) {
    return null;
  }

  if (typeof candidate === "string") {
    return parseAnchorResultString(candidate);
  }

  if (!isRecord(candidate)) {
    return null;
  }

  if (isAnchorResultEnvelope(candidate)) {
    return normalizeAnchorResult(candidate.result);
  }

  return candidate as AnchorResult;
}

function parseAnchorResultString(value: string): AnchorResult {
  const trimmed = value.trim();
  const json = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "");

  try {
    return normalizeAnchorResult(JSON.parse(json)) ?? { notes: value };
  } catch {
    return { notes: value };
  }
}

function isAnchorResultEnvelope(result: Record<string, unknown>): result is AnchorResultEnvelope {
  return "result" in result;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function readError(response: Response): Promise<string> {
  const text = await response.text();

  if (!text) {
    return `${response.status} ${response.statusText}`;
  }

  return `${response.status} ${text}`;
}

function coerceBoolean(value: unknown): boolean {
  return value === true || value === "true";
}

function coerceStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((item): item is string => typeof item === "string");
}

function coerceOptionalString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function coerceScreenshot(value: unknown, fallback: string): string {
  const screenshot = coerceOptionalString(value);

  if (
    screenshot?.startsWith("data:image/") ||
    screenshot?.startsWith("https://") ||
    screenshot?.startsWith("http://")
  ) {
    return screenshot;
  }

  return fallback;
}

function coerceScore(value: unknown): number {
  const score = typeof value === "number" ? value : Number(value);

  if (!Number.isFinite(score)) {
    return 0;
  }

  return Math.max(0, Math.min(1, score));
}

function coerceDesignScore(value: unknown): number {
  const score = typeof value === "number" ? value : Number(value);

  if (!Number.isFinite(score)) {
    return 0;
  }

  return Math.round(Math.max(0, Math.min(100, score)));
}
