export type JobStatus =
  | "funded"
  | "ready_for_review"
  | "under_review"
  | "revision_required"
  | "paid";

export type ReviewDecisionStatus =
  | "approved"
  | "revision_required"
  | "human_review";

export type PaygentJob = {
  id: string;
  title: string;
  buyer: string;
  freelancer: string;
  amount: number;
  currency: "GBP" | "USD" | "EUR";
  ralioAgentId: string;
  targetUrl: string;
  sourceAccountLabel: string;
  destinationAccountLabel: string;
  status: JobStatus;
  fulfillmentCriteria: string;
};

export type AnchorEvidence = {
  targetUrl: string;
  pageLoaded: boolean;
  domainMatchesCriteria: boolean;
  requiredSectionsFound: string[];
  missingRequirements: string[];
  brokenInteractions: string[];
  placeholderCopyFound: boolean;
  desktopScreenshot: string;
  mobileScreenshot: string;
  anchorRecordingUrl: string;
  confidence: number;
  designScore: number;
  notes: string;
};

export type AnchorReviewRun = {
  jobId: string;
  targetUrl: string;
  startedBy: "freelancer_request_review";
  prompt: string;
};

export type PayoutDecision = {
  status: ReviewDecisionStatus;
  summary: string;
  revisionNotes: string;
  ralioMessage: string | null;
};

export type PaygentRalioTransaction = {
  id: string;
  amount: string;
  currency: string;
  status: string;
  date: string | null;
  creditor: string | null;
  debtor: string | null;
  reference: string | null;
  paymentIntentId: string | null;
};

export type RalioPaymentResult = {
  mode: "live";
  conversationId: string;
  reply: string;
  transactions: PaygentRalioTransaction[];
};

export type PaygentReviewResult = {
  reviewRun: AnchorReviewRun;
  evidence: AnchorEvidence;
  decision: PayoutDecision;
  ralio: RalioPaymentResult | null;
};

export type IntegrationHealth = {
  anchorConfigured: boolean;
  ralioConfigured: boolean;
  missing: string[];
};
