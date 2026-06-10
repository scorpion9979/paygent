import { describe, expect, it, vi } from "vitest";

import { AnchorBrowserClient } from "@/lib/integrations/anchor";
import { createReviewRun } from "@/lib/review-engine";
import { paygentDemoJob } from "@/lib/demo-data";

describe("AnchorBrowserClient", () => {
  it("calls Anchor perform-web-task with criteria-derived URL and structured output schema", async () => {
    const fetcher = vi.fn(async (url: string | URL | Request) => {
      if (String(url).endsWith("/v1/tools/screenshot")) {
        return new Response(new Uint8Array([137, 80, 78, 71]), {
          status: 200,
          headers: { "content-type": "image/png" },
        });
      }

      return new Response(
        JSON.stringify({
          data: {
            result: {
              pageLoaded: true,
              domainMatchesCriteria: true,
              requiredSectionsFound: ["hero", "pricing link"],
              missingRequirements: [],
              brokenInteractions: [],
              placeholderCopyFound: false,
              confidence: 0.91,
              designScore: 92,
              notes: "Passed.",
            },
          },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    });

    const client = new AnchorBrowserClient({
      apiKey: "anchor_test_key",
      fetcher,
    });

    const evidence = await client.verify(createReviewRun(paygentDemoJob));

    expect(fetcher).toHaveBeenCalledTimes(3);
    const [url, init] = fetcher.mock.calls[0] ?? [];
    expect(String(url)).toBe("https://api.anchorbrowser.io/v1/tools/perform-web-task");
    expect(init?.headers).toMatchObject({ "anchor-api-key": "anchor_test_key" });
    expect(JSON.parse(String(init?.body))).toMatchObject({
      url: "https://linear.app",
      async: false,
      human_intervention: false,
    });
    expect(evidence.targetUrl).toBe("https://linear.app");
    expect(evidence.confidence).toBe(0.91);
    expect(evidence.desktopScreenshot).toMatch(/^data:image\/png;base64,/);
    expect(evidence.mobileScreenshot).toMatch(/^data:image\/png;base64,/);
  });

  it("parses Anchor's nested JSON-string result shape from live perform-web-task", async () => {
    const anchorResult = JSON.stringify({
      pageLoaded: true,
      domainMatchesCriteria: true,
      requiredSectionsFound: ["hero", "pricing link", "sign-up path"],
      missingRequirements: [],
      brokenInteractions: [],
      placeholderCopyFound: false,
      confidence: 0.93,
      designScore: 94,
      notes: "Live Anchor task passed.",
      desktopScreenshot: "/tmp/browser_use_agent_screenshot.png",
      mobileScreenshot: "https://anchorbrowser.io/evidence/mobile.png",
    });
    const fetcher = vi.fn(async (url: string | URL | Request) => {
      if (String(url).endsWith("/v1/tools/screenshot")) {
        return new Response(new Uint8Array([137, 80, 78, 71]), {
          status: 200,
          headers: { "content-type": "image/png" },
        });
      }

      return new Response(
        JSON.stringify({
          result: {
            result: anchorResult,
          },
          data: {
            result: {
              result: anchorResult,
            },
          },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    });

    const client = new AnchorBrowserClient({
      apiKey: "anchor_test_key",
      fetcher,
    });

    const evidence = await client.verify(createReviewRun(paygentDemoJob));

    expect(evidence.pageLoaded).toBe(true);
    expect(evidence.domainMatchesCriteria).toBe(true);
    expect(evidence.requiredSectionsFound).toContain("pricing link");
    expect(evidence.confidence).toBe(0.93);
    expect(evidence.designScore).toBe(94);
    expect(evidence.desktopScreenshot).toMatch(/^data:image\/png;base64,/);
    expect(evidence.desktopScreenshot).not.toContain("/tmp/browser_use_agent");
    expect(evidence.mobileScreenshot).toBe(
      "https://anchorbrowser.io/evidence/mobile.png",
    );
  });
});
