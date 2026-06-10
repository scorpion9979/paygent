import type { PaygentJob } from "@/lib/types";

type RawReviewRequest = {
  job?: Partial<PaygentJob> & {
    amount?: unknown;
  };
};

const DEFAULT_RALIO_AGENT_ID = "resolved-by-credential-binding";

export function parseReviewRequest(payload: unknown): PaygentJob {
  if (!isObject(payload) || !isObject((payload as RawReviewRequest).job)) {
    throw new Error("job is required");
  }

  const job = (payload as { job: NonNullable<RawReviewRequest["job"]> }).job;
  const amount = Number(job.amount);

  if (!job.id || typeof job.id !== "string") {
    throw new Error("job.id is required");
  }

  if (!job.title || typeof job.title !== "string") {
    throw new Error("job.title is required");
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("job.amount must be a positive number");
  }

  if (job.currency !== "GBP" && job.currency !== "USD" && job.currency !== "EUR") {
    throw new Error("job.currency must be GBP, USD, or EUR");
  }

  if (
    !job.destinationAccountLabel ||
    typeof job.destinationAccountLabel !== "string"
  ) {
    throw new Error("job.destinationAccountLabel is required");
  }

  if (!job.sourceAccountLabel || typeof job.sourceAccountLabel !== "string") {
    throw new Error("job.sourceAccountLabel is required");
  }

  if (!job.fulfillmentCriteria || typeof job.fulfillmentCriteria !== "string") {
    throw new Error("job.fulfillmentCriteria is required");
  }

  if (!job.targetUrl || typeof job.targetUrl !== "string") {
    throw new Error("job.targetUrl is required");
  }

  return {
    id: job.id,
    title: job.title,
    buyer: stringOrDefault(job.buyer, "Buyer"),
    freelancer: stringOrDefault(job.freelancer, "Freelancer"),
    amount,
    currency: job.currency,
    ralioAgentId: stringOrDefault(job.ralioAgentId, DEFAULT_RALIO_AGENT_ID),
    targetUrl: job.targetUrl,
    sourceAccountLabel: job.sourceAccountLabel,
    destinationAccountLabel: job.destinationAccountLabel,
    status: "ready_for_review",
    fulfillmentCriteria: job.fulfillmentCriteria,
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stringOrDefault(value: unknown, fallback: string): string {
  return typeof value === "string" && value.length > 0 ? value : fallback;
}
