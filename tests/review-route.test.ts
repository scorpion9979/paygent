import { describe, expect, it } from "vitest";

import { parseReviewRequest } from "@/lib/server/review-request";

describe("review request parsing", () => {
  it("rejects requests without a concrete job payload", () => {
    expect(() => parseReviewRequest({})).toThrow("job is required");
  });

  it("accepts a concrete job payload and preserves fulfillment criteria", () => {
    const job = parseReviewRequest({
      job: {
        id: "job_live_001",
        title: "Live paid review",
        buyer: "Northstar Ops Ltd",
        freelancer: "Freelancer",
        amount: 1,
        currency: "GBP",
        targetUrl: "https://linear.app",
        sourceAccountLabel: "/v0/bank/accounts/ralio-49a110af-001",
        destinationAccountLabel: "/v0/bank/accounts/ralio-49a110af-002",
        fulfillmentCriteria:
          "Pay only if the site has pricing, docs, a sign-up path, responsive layouts, and no placeholder copy.",
      },
    });

    expect(job).toMatchObject({
      id: "job_live_001",
      amount: 1,
      currency: "GBP",
      targetUrl: "https://linear.app",
      sourceAccountLabel: "/v0/bank/accounts/ralio-49a110af-001",
      destinationAccountLabel: "/v0/bank/accounts/ralio-49a110af-002",
      status: "ready_for_review",
    });
  });
});
