import { describe, expect, it } from "vitest";

import {
  createReviewRun,
  decidePayout,
  extractReviewTarget,
} from "@/lib/review-engine";
import { paygentDemoJob } from "@/lib/demo-data";
import type { AnchorEvidence } from "@/lib/types";

const baseJob = paygentDemoJob;

const passingEvidence: AnchorEvidence = {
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
  desktopScreenshot: "/evidence/linear-desktop.png",
  mobileScreenshot: "/evidence/linear-mobile.png",
  anchorRecordingUrl: "https://anchorbrowser.io/recordings/demo-linear",
  confidence: 0.94,
  designScore: 96,
  notes:
    "The page is polished, responsive, and presents a complete B2B SaaS marketing experience.",
};

describe("Paygent review engine", () => {
  it("extracts a review target when criteria embed a URL", () => {
    expect(
      extractReviewTarget(
        "Approve only if the work at https://linear.app satisfies this job.",
      ),
    ).toBe("https://linear.app");
  });

  it("builds an Anchor review run from the locked job target", () => {
    const run = createReviewRun(baseJob);

    expect(run.targetUrl).toBe("https://linear.app");
    expect(run.startedBy).toBe("freelancer_request_review");
    expect(run.prompt).toContain("Review target URL: https://linear.app");
    expect(run.prompt).toContain(baseJob.fulfillmentCriteria);
    expect(run.prompt).toContain("Do not use any freelancer-submitted URL");
  });

  it("authorizes a Ralio payout only when the Anchor evidence satisfies the criteria", () => {
    const decision = decidePayout(baseJob, passingEvidence);

    expect(decision.status).toBe("approved");
    expect(decision.ralioMessage).toContain("amount: £1.00 GBP");
    expect(decision.ralioMessage).toContain(
      "source account: /v0/bank/accounts/ralio-49a110af-001",
    );
    expect(decision.ralioMessage).toContain(
      "destination account: /v0/bank/accounts/ralio-49a110af-002",
    );
    expect(decision.ralioMessage).toContain(
      "reference: Freelance escrow payout",
    );
    expect(decision.ralioMessage).toContain("internal transfer");
    expect(decision.ralioMessage).not.toContain("beneficiary");
    expect(decision.ralioMessage).not.toContain("freelancer");
    expect(decision.ralioMessage).not.toContain("job_linear_demo");
    expect(decision.ralioMessage).not.toContain("Anchor verified");
  });

  it("blocks Ralio payout and returns revision notes when verification fails", () => {
    const decision = decidePayout(baseJob, {
      ...passingEvidence,
      pageLoaded: true,
      missingRequirements: ["pricing link", "contact or sales CTA"],
      brokenInteractions: ["mobile nav does not open"],
      placeholderCopyFound: true,
      confidence: 0.66,
      designScore: 58,
    });

    expect(decision.status).toBe("revision_required");
    expect(decision.ralioMessage).toBeNull();
    expect(decision.revisionNotes).toContain("pricing link");
    expect(decision.revisionNotes).toContain("placeholder copy");
  });
});
