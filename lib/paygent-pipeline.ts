import type {
  AnchorEvidence,
  AnchorReviewRun,
  PaygentJob,
  PaygentReviewResult,
  RalioPaymentResult,
} from "@/lib/types";
import { createReviewRun, decidePayout } from "@/lib/review-engine";

type AnchorPort = {
  verify(reviewRun: AnchorReviewRun): Promise<AnchorEvidence>;
};

type RalioPort = {
  pay(input: {
    job: PaygentJob;
    evidence: AnchorEvidence;
    decision: ReturnType<typeof decidePayout>;
  }): Promise<RalioPaymentResult>;
};

type RunPaygentReviewPorts = {
  anchor: AnchorPort;
  ralio: RalioPort;
};

export async function runPaygentReview(
  job: PaygentJob,
  ports: RunPaygentReviewPorts,
): Promise<PaygentReviewResult> {
  const reviewRun = createReviewRun(job);
  const evidence = await ports.anchor.verify(reviewRun);
  const decision = decidePayout(job, evidence);

  if (decision.status !== "approved") {
    return {
      reviewRun,
      evidence,
      decision,
      ralio: null,
    };
  }

  const ralio = await ports.ralio.pay({ job, evidence, decision });

  return {
    reviewRun,
    evidence,
    decision,
    ralio,
  };
}
