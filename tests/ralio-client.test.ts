import { describe, expect, it, vi } from "vitest";

import { RalioPaymentClient } from "@/lib/integrations/ralio";
import { paygentDemoJob } from "@/lib/demo-data";
import { decidePayout } from "@/lib/review-engine";
import type { AnchorEvidence } from "@/lib/types";

const passingEvidence: AnchorEvidence = {
  targetUrl: "https://linear.app",
  pageLoaded: true,
  domainMatchesCriteria: true,
  requiredSectionsFound: ["hero", "pricing link", "sign-up path"],
  missingRequirements: [],
  brokenInteractions: [],
  placeholderCopyFound: false,
  desktopScreenshot: "data:image/png;base64,desktop",
  mobileScreenshot: "data:image/png;base64,mobile",
  anchorRecordingUrl: "https://anchorbrowser.io/recordings/live-run",
  confidence: 0.94,
  designScore: 96,
  notes: "Live Anchor review passed.",
};

describe("RalioPaymentClient", () => {
  it("drives the Ralio agent through chat.send with the approved payout instruction", async () => {
    const send = vi.fn(async () => ({
      reply: "Payment intent created.",
      conversationId: "conv_123",
      newMessages: [],
    }));
    const list = vi.fn(async () => [
      {
        id: "txn_123",
        amount: "1.00",
        currency: "GBP",
        status: "executed",
        date: null,
        creditor: "Ralio Wallet Savings Account",
        debtor: "Northstar Ops Ltd",
        reference: "Freelance escrow payout",
        paymentIntentId: "intent_123",
      },
    ]);

    const client = new RalioPaymentClient({
      createClient: async () => ({
        chat: { send },
        transactions: { list },
        close: vi.fn(),
      }),
      clientId: "cb_test",
      privateKeyPath: "/tmp/ralio-key.pem",
      agentId: paygentDemoJob.ralioAgentId,
    });

    const result = await client.pay({
      job: paygentDemoJob,
      evidence: passingEvidence,
      decision: decidePayout(paygentDemoJob, passingEvidence),
    });

    expect(send).toHaveBeenCalledOnce();
    expect(send.mock.calls[0]?.[0]).toMatchObject({
      agentId: paygentDemoJob.ralioAgentId,
    });
    expect(send.mock.calls[0]?.[0].conversationId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(send.mock.calls[0]?.[0].message).toContain("amount: £1.00 GBP");
    expect(send.mock.calls[0]?.[0].message).toContain(
      "source account: /v0/bank/accounts/ralio-49a110af-001",
    );
    expect(send.mock.calls[0]?.[0].message).toContain(
      "destination account: /v0/bank/accounts/ralio-49a110af-002",
    );
    expect(send.mock.calls[0]?.[0].message).toContain(
      "reference: Freelance escrow payout",
    );
    expect(send.mock.calls[0]?.[0].message).toContain("internal transfer");
    expect(send.mock.calls[0]?.[0].message).not.toContain("beneficiary");
    expect(send.mock.calls[0]?.[0].message).not.toContain("freelancer");
    expect(send.mock.calls[0]?.[0].message).not.toContain("job_linear_demo");
    expect(send.mock.calls[0]?.[0].message).not.toContain("Anchor verified");
    expect(list).toHaveBeenCalledWith({
      agentId: paygentDemoJob.ralioAgentId,
      limit: 5,
    });
    expect(result.mode).toBe("live");
    expect(result.transactions[0]?.paymentIntentId).toBe("intent_123");
  });
});
