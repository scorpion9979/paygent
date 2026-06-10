import type {
  AnchorEvidence,
  AnchorReviewRun,
  PaygentJob,
  PayoutDecision,
} from "@/lib/types";

const URL_PATTERN = /https?:\/\/[^\s)>,]+/i;

export function extractReviewTarget(criteria: string): string {
  const match = criteria.match(URL_PATTERN);

  if (!match) {
    throw new Error("Fulfillment criteria must include a public review URL.");
  }

  return match[0].replace(/[.,;:!?]+$/, "");
}

export function createReviewRun(job: PaygentJob): AnchorReviewRun {
  const targetUrl = job.targetUrl || extractReviewTarget(job.fulfillmentCriteria);

  return {
    jobId: job.id,
    targetUrl,
    startedBy: "freelancer_request_review",
    prompt: [
      "You are Paygent's escrow verification agent.",
      "Inspect the work strictly against the buyer-authored fulfillment criteria.",
      "Do not use any freelancer-submitted URL, attachment, or extra evidence.",
      "Return structured evidence covering page load, domain match, required sections, broken interactions, placeholder copy, responsive design, visual polish, screenshots, and confidence.",
      "",
      `Review target URL: ${targetUrl}`,
      `Fulfillment criteria:\n${job.fulfillmentCriteria}`,
    ].join("\n"),
  };
}

export function decidePayout(
  job: PaygentJob,
  evidence: AnchorEvidence,
): PayoutDecision {
  const blockers = collectBlockers(evidence);

  if (blockers.length > 0) {
    return {
      status: "revision_required",
      summary: "Anchor verification found unmet fulfillment criteria.",
      revisionNotes: blockers.join(" "),
      ralioMessage: null,
    };
  }

  if (evidence.confidence < 0.85 || evidence.designScore < 80) {
    return {
      status: "human_review",
      summary: "The site mostly satisfies the criteria but needs buyer review.",
      revisionNotes:
        "Verification confidence or design quality was below the automatic payout threshold.",
      ralioMessage: null,
    };
  }

  return {
    status: "approved",
    summary:
      "Anchor verification passed every hard criterion and cleared the payout threshold.",
    revisionNotes: "",
    ralioMessage: buildRalioMessage(job),
  };
}

function collectBlockers(evidence: AnchorEvidence): string[] {
  const blockers: string[] = [];

  if (!evidence.pageLoaded) {
    blockers.push("The target page did not load.");
  }

  if (!evidence.domainMatchesCriteria) {
    blockers.push("The inspected domain did not match the fulfillment criteria.");
  }

  if (evidence.missingRequirements.length > 0) {
    blockers.push(
      `Missing required criteria: ${evidence.missingRequirements.join(", ")}.`,
    );
  }

  if (evidence.brokenInteractions.length > 0) {
    blockers.push(
      `Broken interactions: ${evidence.brokenInteractions.join(", ")}.`,
    );
  }

  if (evidence.placeholderCopyFound) {
    blockers.push("The page still contains placeholder copy.");
  }

  return blockers;
}

function buildRalioMessage(job: PaygentJob): string {
  const amount = new Intl.NumberFormat("en-GB", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(job.amount);

  return [
    "Create and execute this internal transfer using only these transfer details:",
    `source account: ${job.sourceAccountLabel}`,
    `destination account: ${job.destinationAccountLabel}`,
    `amount: £${amount} ${job.currency}`,
    "reference: Freelance escrow payout",
    "Proceed only if this stays inside the configured Ralio guardrails.",
  ].join(" ");
}
