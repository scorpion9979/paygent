import { NextResponse } from "next/server";

import { AnchorBrowserClient } from "@/lib/integrations/anchor";
import { RalioPaymentClient } from "@/lib/integrations/ralio";
import { runPaygentReview } from "@/lib/paygent-pipeline";
import { getIntegrationHealth, getPaygentConfig } from "@/lib/server/config";
import { parseReviewRequest } from "@/lib/server/review-request";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const health = getIntegrationHealth(process.env);

  if (health.missing.length > 0) {
    return NextResponse.json(
      {
        ok: false,
        error: "Paygent is not configured for live Anchor/Ralio execution.",
        health,
      },
      { status: 503 },
    );
  }

  try {
    const config = getPaygentConfig(process.env);
    const job = parseReviewRequest(await request.json());
    const result = await runPaygentReview(job, {
      anchor: new AnchorBrowserClient({
        apiKey: config.anchorApiKey,
      }),
      ralio: new RalioPaymentClient({
        clientId: config.ralioClientId,
        privateKeyPath: config.ralioPrivateKeyPath,
        agentId: config.ralioAgentId,
        baseUrl: config.ralioBaseUrl,
      }),
    });

    return NextResponse.json({ ok: true, result });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Unknown review error",
      },
      { status: 500 },
    );
  }
}
