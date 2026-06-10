import { describe, expect, it, vi } from "vitest";

import { paygentDemoJob } from "@/lib/demo-data";
import { runPaygentReview } from "@/lib/paygent-pipeline";
import type { AnchorEvidence } from "@/lib/types";

const anchorEvidence: AnchorEvidence = {
  targetUrl: "https://linear.app",
  pageLoaded: true,
  domainMatchesCriteria: true,
  requiredSectionsFound: [
    "hero",
    "product navigation",
    "pricing link",
    "customer proof",
    "sales CTA",
    "docs/resources link",
    "sign-up path",
  ],
  missingRequirements: [],
  brokenInteractions: [],
  placeholderCopyFound: false,
  desktopScreenshot: "data:image/png;base64,desktop",
  mobileScreenshot: "data:image/png;base64,mobile",
  anchorRecordingUrl: "https://anchorbrowser.io/recordings/live-run",
  confidence: 0.93,
  designScore: 94,
  notes: "Live Anchor review passed the buyer criteria.",
};

describe("Paygent integration pipeline", () => {
  it("runs Anchor first, then calls Ralio only after payout approval", async () => {
    const verify = vi.fn(async () => anchorEvidence);
    const pay = vi.fn(async () => ({
      mode: "live" as const,
      conversationId: "conv_123",
      reply: "Payment intent created and payment executed.",
      transactions: [
        {
          id: "txn_123",
          amount: "1.00",
          currency: "GBP",
          status: "executed",
          date: "2026-06-10T12:00:00Z",
          creditor: "Ralio Wallet Savings Account",
          debtor: "Northstar Ops Ltd",
          reference: "Freelance escrow payout",
          paymentIntentId: "intent_123",
        },
      ],
    }));

    const result = await runPaygentReview(paygentDemoJob, {
      anchor: { verify },
      ralio: { pay },
    });

    expect(verify).toHaveBeenCalledOnce();
    expect(verify.mock.calls[0]?.[0].targetUrl).toBe("https://linear.app");
    expect(pay).toHaveBeenCalledOnce();
    expect(pay.mock.calls[0]?.[0].decision.ralioMessage).toContain(
      "amount: £1.00 GBP",
    );
    expect(pay.mock.calls[0]?.[0].decision.ralioMessage).toContain(
      "source account: /v0/bank/accounts/ralio-49a110af-001",
    );
    expect(pay.mock.calls[0]?.[0].decision.ralioMessage).toContain(
      "destination account: /v0/bank/accounts/ralio-49a110af-002",
    );
    expect(result.decision.status).toBe("approved");
    expect(result.ralio?.reply).toContain("Payment intent");
  });

  it("does not call Ralio when Anchor evidence fails the criteria", async () => {
    const verify = vi.fn(async () => ({
      ...anchorEvidence,
      missingRequirements: ["pricing link"],
      confidence: 0.62,
    }));
    const pay = vi.fn();

    const result = await runPaygentReview(paygentDemoJob, {
      anchor: { verify },
      ralio: { pay },
    });

    expect(verify).toHaveBeenCalledOnce();
    expect(pay).not.toHaveBeenCalled();
    expect(result.decision.status).toBe("revision_required");
    expect(result.ralio).toBeNull();
  });
});
