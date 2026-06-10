"use client";

import { useEffect, useState } from "react";
import {
  Banknote,
  Check,
  ExternalLink,
  FileText,
  Inbox,
  Loader2,
  RotateCcw,
  ShieldCheck,
  X,
} from "lucide-react";

import type {
  IntegrationHealth,
  PaygentJob,
  PaygentReviewResult,
} from "@/lib/types";

type Role = "client" | "freelancer";

type Stage =
  | "not_funded"
  | "funded"
  | "hired"
  | "reviewing"
  | "rejected"
  | "resubmitting"
  | "paid";

type Tab = "overview" | "activity" | "files" | "decisions";

type CriterionState = "pending" | "evaluating" | "passed" | "failed";

type ActivityEntry = { id: number; time: string; text: string };

type DecisionEntry = {
  id: number;
  time: string;
  verdict: "Revision requested" | "Approved";
  summary: string;
  notes: string | null;
  ralioReply: string | null;
  recordingUrl: string;
  criteriaMet: string;
};

type EvidenceFile = { id: number; label: string; src: string };

const CONTRACT = {
  title: "Design a lead magnet for Demi",
  client: "Demi",
  freelancer: "Maya Chen",
  freelancerRole: "Product designer",
  amount: "$2,400",
  paymentModel: "Fixed price",
  brandReference: "withdemi.com",
  brief:
    "Maya Chen will design a lead magnet for Demi — a founder-facing asset that converts visitors on withdemi.com. The final design must reuse Demi's existing UI system. Escrow releases automatically once Paygent verifies the success criteria.",
};

const CRITERIA = [
  "Lead magnet concept and final asset",
  "Matches the existing Demi UI",
  "Clear founder pain and offer",
  "Email capture CTA is production-ready",
];

const CRITERIA_KEYWORDS: string[][] = [
  ["lead magnet", "downloadable", "download", "asset", "magnet"],
  ["demi ui", "brand", "visual", "design", "style", "match"],
  ["founder", "pain", "offer", "headline", "copy"],
  ["email", "capture", "cta", "form", "conversion", "sign-up"],
];

const REVIEW_CHECKS = [
  "Locating the lead magnet asset",
  "Checking fit against the existing Demi UI",
  "Assessing founder pain and offer clarity",
  "Validating the email capture CTA",
];

const CHECK_STEP_MS = 7000;

const LIVE_JOB_BASE = {
  id: "job_demi_lead_magnet",
  title: "Design a lead magnet for Demi",
  buyer: "Demi",
  freelancer: "Maya Chen",
  amount: 1,
  currency: "GBP",
  ralioAgentId: "5ed9c138-b3dd-44bc-87fd-49b9790f80e3",
  targetUrl: "https://withdemi.com",
  sourceAccountLabel: "/v0/bank/accounts/ralio-49a110af-001",
  destinationAccountLabel: "/v0/bank/accounts/ralio-49a110af-002",
  status: "ready_for_review",
} satisfies Omit<PaygentJob, "fulfillmentCriteria">;

const FIRST_SUBMISSION_JOB: PaygentJob = {
  ...LIVE_JOB_BASE,
  fulfillmentCriteria:
    "The deliverable is a downloadable founder-facing lead magnet for Demi: a distinct guide, checklist, or report offered behind an email capture form on the review target. Verify on the page: (1) a distinct downloadable lead magnet asset exists with its own headline and description; (2) the lead magnet matches Demi's existing UI (typography, color, components); (3) its copy states a clear founder pain and offer; (4) an email capture form gates the download and is production-ready. A booking link, consultation CTA, or open assessment tool does not count as the downloadable lead magnet. List each absent requirement under missingRequirements, naming the lead magnet explicitly if it is not found.",
};

const REVISION_JOB: PaygentJob = {
  ...LIVE_JOB_BASE,
  fulfillmentCriteria:
    "Maya Chen's revised lead magnet for Demi has been delivered as the free Workflow Fit Check — a self-guided assessment reachable from the homepage via the 'Check my workflow fit' call to action. Verify on the review target: (1) the Workflow Fit Check entry point exists and opens as the lead magnet; (2) the page matches Demi's existing UI (typography, color, components); (3) the copy states a clear operational pain and offer for company leaders; (4) the primary conversion call to action ('Book a call' or 'Check my workflow fit') is production-ready and functional. The site is Demi's own brand reference and should be judged against modern B2B SaaS design standards. The page must load on the public domain with no placeholder copy.",
};

function timeNow() {
  return new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function failedCriteria(result: PaygentReviewResult): boolean[] {
  if (result.decision.status === "approved") {
    return CRITERIA.map(() => false);
  }

  const blockers = [
    ...result.evidence.missingRequirements,
    ...result.evidence.brokenInteractions,
    result.decision.revisionNotes,
    result.decision.summary,
  ]
    .join(" ")
    .toLowerCase();
  const failed = CRITERIA_KEYWORDS.map((keywords) =>
    keywords.some((keyword) => blockers.includes(keyword)),
  );

  if (!failed.some(Boolean)) {
    failed[0] = true;
  }

  return failed;
}

export function EscrowWorkspace() {
  const [role, setRole] = useState<Role>("client");
  const [stage, setStage] = useState<Stage>("not_funded");
  const [tab, setTab] = useState<Tab>("overview");
  const [checkIndex, setCheckIndex] = useState(0);
  const [submissionCount, setSubmissionCount] = useState(0);
  const [completionNote, setCompletionNote] = useState("");
  const [revisionNote, setRevisionNote] = useState("");
  const [review, setReview] = useState<PaygentReviewResult | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [health, setHealth] = useState<IntegrationHealth | null>(null);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [decisions, setDecisions] = useState<DecisionEntry[]>([]);
  const [files, setFiles] = useState<EvidenceFile[]>([]);

  useEffect(() => {
    let active = true;

    async function loadHealth() {
      try {
        const response = await fetch("/api/config", { cache: "no-store" });
        const config = (await response.json()) as IntegrationHealth;

        if (active) {
          setHealth(config);
        }
      } catch {
        if (active) {
          setHealth({
            anchorConfigured: false,
            ralioConfigured: false,
            missing: ["Unable to read /api/config"],
          });
        }
      }
    }

    void loadHealth();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (stage !== "reviewing") {
      return;
    }

    const ticker = setInterval(
      () =>
        setCheckIndex((index) =>
          Math.min(index + 1, REVIEW_CHECKS.length - 1),
        ),
      CHECK_STEP_MS,
    );

    return () => {
      clearInterval(ticker);
    };
  }, [stage]);

  function log(text: string) {
    setActivity((entries) => [
      { id: Date.now() + entries.length, time: timeNow(), text },
      ...entries,
    ]);
  }

  async function runLiveReview(job: PaygentJob, attempt: number) {
    setReviewError(null);
    setCheckIndex(0);
    setStage("reviewing");

    try {
      const response = await fetch("/api/review", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ job }),
      });
      const payload = (await response.json()) as
        | { ok: true; result: PaygentReviewResult }
        | { ok: false; error: string; health?: IntegrationHealth };

      if (!payload.ok) {
        if (payload.health) {
          setHealth(payload.health);
        }
        throw new Error(payload.error);
      }

      applyResult(payload.result, attempt);
    } catch (caught) {
      setReviewError(
        caught instanceof Error ? caught.message : "Live review failed.",
      );
      setStage(attempt === 1 ? "hired" : "resubmitting");
    }
  }

  function applyResult(result: PaygentReviewResult, attempt: number) {
    const approved = result.decision.status === "approved";
    const failed = failedCriteria(result);
    const metCount = failed.filter((value) => !value).length;
    const time = timeNow();

    setReview(result);
    setFiles((current) => [
      ...current,
      {
        id: Date.now(),
        label: `Desktop capture — review #${attempt}`,
        src: result.evidence.desktopScreenshot,
      },
      {
        id: Date.now() + 1,
        label: `Mobile capture — review #${attempt}`,
        src: result.evidence.mobileScreenshot,
      },
    ]);
    setDecisions((entries) => [
      {
        id: Date.now(),
        time,
        verdict: approved ? "Approved" : "Revision requested",
        summary: result.decision.summary,
        notes: result.decision.revisionNotes || null,
        ralioReply: result.ralio?.reply ?? null,
        recordingUrl: result.evidence.anchorRecordingUrl,
        criteriaMet: `${metCount}/4 criteria met`,
      },
      ...entries,
    ]);

    if (approved) {
      setActivity((entries) => [
        {
          id: Date.now() + entries.length + 1,
          time,
          text: `Escrow released to ${CONTRACT.freelancer} via Ralio`,
        },
        {
          id: Date.now() + entries.length,
          time,
          text: "Paygent approved the work — all success criteria met",
        },
        ...entries,
      ]);
      setStage("paid");
    } else {
      setActivity((entries) => [
        {
          id: Date.now() + entries.length,
          time,
          text: `Paygent requested a revision — ${
            result.evidence.missingRequirements[0] ?? "criteria unmet"
          }`,
        },
        ...entries,
      ]);
      setStage("rejected");
    }
  }

  function fundEscrow() {
    log(`${CONTRACT.client} funded escrow · ${CONTRACT.amount}`);
    setStage("funded");
  }

  function hireMaya() {
    log(`${CONTRACT.freelancer} was hired`);
    setStage("hired");
  }

  function submitWork() {
    log(
      `${CONTRACT.freelancer} submitted work for review${
        completionNote.trim() ? ` — “${completionNote.trim()}”` : ""
      }`,
    );
    setSubmissionCount(1);
    void runLiveReview(FIRST_SUBMISSION_JOB, 1);
  }

  function openResubmission() {
    setReviewError(null);
    setStage("resubmitting");
  }

  function resubmitWork() {
    log(
      `${CONTRACT.freelancer} submitted a revision${
        revisionNote.trim() ? ` — “${revisionNote.trim()}”` : ""
      }`,
    );
    const attempt = submissionCount + 1;

    setSubmissionCount(attempt);
    void runLiveReview(REVISION_JOB, attempt);
  }

  function reset() {
    setRole("client");
    setStage("not_funded");
    setTab("overview");
    setCheckIndex(0);
    setSubmissionCount(0);
    setCompletionNote("");
    setRevisionNote("");
    setReview(null);
    setReviewError(null);
    setActivity([]);
    setDecisions([]);
    setFiles([]);
  }

  const failed = review ? failedCriteria(review) : CRITERIA.map(() => false);

  function criterionState(index: number): CriterionState {
    if (stage === "reviewing") {
      return index === checkIndex ? "evaluating" : "pending";
    }
    if (stage === "rejected" || stage === "resubmitting") {
      return failed[index] ? "failed" : "passed";
    }
    if (stage === "paid") {
      return "passed";
    }
    return "pending";
  }

  const criteriaStates = CRITERIA.map((_, index) => criterionState(index));
  const metCount = criteriaStates.filter((state) => state === "passed").length;
  const failureSummary = review
    ? review.decision.revisionNotes || review.decision.summary
    : "";
  const leadMagnetMissing = failed[0];

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <TopNav onReset={reset} onRoleChange={setRole} role={role} />

      <div className="flex min-h-0 flex-1">
        <Sidebar />

        <main className="flex min-w-0 flex-1 flex-col bg-panel">
          <RecordHeader activeTab={tab} onTabChange={setTab} stage={stage} />
          <ProgressRow stage={stage} />

          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
            {tab === "overview" ? (
              role === "client" ? (
                <ClientOverview
                  checkIndex={checkIndex}
                  failureSummary={failureSummary}
                  onFund={fundEscrow}
                  onHire={hireMaya}
                  recordingUrl={review?.evidence.anchorRecordingUrl ?? null}
                  stage={stage}
                />
              ) : (
                <FreelancerOverview
                  checkIndex={checkIndex}
                  completionNote={completionNote}
                  failureSummary={failureSummary}
                  health={health}
                  onCompletionNoteChange={setCompletionNote}
                  onOpenResubmission={openResubmission}
                  onResubmit={resubmitWork}
                  onRevisionNoteChange={setRevisionNote}
                  onSubmit={submitWork}
                  recordingUrl={review?.evidence.anchorRecordingUrl ?? null}
                  reviewError={reviewError}
                  revisionNote={revisionNote}
                  stage={stage}
                />
              )
            ) : tab === "activity" ? (
              <ActivityFeed entries={activity} />
            ) : tab === "files" ? (
              <FilesList files={files} />
            ) : (
              <DecisionLog entries={decisions} />
            )}
          </div>
        </main>

        <Inspector
          criteriaStates={criteriaStates}
          leadMagnetMissing={leadMagnetMissing}
          metCount={metCount}
          stage={stage}
        />
      </div>
    </div>
  );
}

function TopNav({
  onReset,
  onRoleChange,
  role,
}: {
  onReset: () => void;
  onRoleChange: (role: Role) => void;
  role: Role;
}) {
  return (
    <header className="flex h-12 shrink-0 items-center justify-between border-b border-line bg-panel px-4">
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          aria-hidden="true"
          className="flex size-6 items-center justify-center rounded-md bg-accent text-[11px] font-semibold text-white"
        >
          P
        </span>
        <span className="font-medium tracking-tight">Paygent</span>
        <span aria-hidden="true" className="text-faint">
          /
        </span>
        <span className="truncate text-mute">Contracts</span>
      </div>

      <div className="flex items-center gap-2">
        <div
          aria-label="View as"
          className="flex rounded-md border border-line bg-canvas p-0.5"
          role="group"
        >
          {(["client", "freelancer"] as const).map((option) => (
            <button
              aria-pressed={role === option}
              className={`h-6 rounded px-2.5 text-xs font-medium capitalize transition-colors ${
                role === option
                  ? "bg-panel text-ink shadow-sm ring-1 ring-line"
                  : "text-mute hover:text-ink"
              }`}
              key={option}
              onClick={() => onRoleChange(option)}
              type="button"
            >
              {option}
            </button>
          ))}
        </div>
        <button
          className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-faint transition-colors hover:bg-hover hover:text-mute"
          onClick={onReset}
          type="button"
        >
          <RotateCcw aria-hidden="true" className="size-3" />
          Reset
        </button>
      </div>
    </header>
  );
}

function Sidebar() {
  const navItems = [
    { icon: Inbox, label: "Inbox", active: false },
    { icon: FileText, label: "Contracts", active: true },
    { icon: Banknote, label: "Payouts", active: false },
    { icon: ShieldCheck, label: "Disputes", active: false },
  ];

  return (
    <aside className="hidden w-56 shrink-0 flex-col border-r border-line bg-canvas lg:flex">
      <nav className="px-2 pt-3">
        {navItems.map((item) => (
          <button
            className={`flex h-7 w-full items-center gap-2 rounded-md px-2 text-[13px] transition-colors ${
              item.active
                ? "bg-hover font-medium text-ink"
                : "text-mute hover:bg-hover hover:text-ink"
            }`}
            key={item.label}
            type="button"
          >
            <item.icon aria-hidden="true" className="size-3.5 text-faint" />
            {item.label}
          </button>
        ))}
      </nav>

      <div className="mt-5 px-4 text-[11px] font-medium uppercase tracking-wide text-faint">
        Contracts
      </div>
      <div className="mt-1.5 px-2">
        <button
          className="w-full rounded-md bg-hover px-2 py-1.5 text-left ring-1 ring-line"
          type="button"
        >
          <span className="block truncate text-[13px] font-medium text-ink">
            {CONTRACT.title}
          </span>
          <span className="mt-0.5 block text-xs text-faint">
            {CONTRACT.freelancer} · {CONTRACT.amount}
          </span>
        </button>
      </div>
    </aside>
  );
}

function RecordHeader({
  activeTab,
  onTabChange,
  stage,
}: {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
  stage: Stage;
}) {
  const tabs: { id: Tab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "activity", label: "Activity" },
    { id: "files", label: "Files" },
    { id: "decisions", label: "Decision log" },
  ];

  return (
    <div className="shrink-0 border-b border-line px-6 pt-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="truncate text-[15px] font-semibold tracking-tight">
          {CONTRACT.title}
        </h1>
        <StageBadge stage={stage} />
      </div>
      <div className="mt-3 flex gap-4" role="tablist">
        {tabs.map((tabItem) => (
          <button
            aria-selected={activeTab === tabItem.id}
            className={`-mb-px border-b-2 pb-2 text-[13px] transition-colors ${
              activeTab === tabItem.id
                ? "border-ink font-medium text-ink"
                : "border-transparent text-mute hover:text-ink"
            }`}
            key={tabItem.id}
            onClick={() => onTabChange(tabItem.id)}
            role="tab"
            type="button"
          >
            {tabItem.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function StageBadge({ stage }: { stage: Stage }) {
  const badge = {
    not_funded: { label: "Not funded", className: "bg-canvas text-mute ring-line" },
    funded: {
      label: "Escrow funded",
      className: "bg-accent-soft text-accent ring-accent-line",
    },
    hired: {
      label: "Awaiting submission",
      className: "bg-accent-soft text-accent ring-accent-line",
    },
    reviewing: {
      label: "In review",
      className: "bg-warn-soft text-warn ring-line",
    },
    rejected: {
      label: "Revision requested",
      className: "bg-danger-soft text-danger ring-danger-line",
    },
    resubmitting: {
      label: "Revision requested",
      className: "bg-danger-soft text-danger ring-danger-line",
    },
    paid: { label: "Paid", className: "bg-ok-soft text-ok ring-ok-line" },
  }[stage];

  return (
    <span
      className={`inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium ring-1 ${badge.className}`}
    >
      <span
        aria-hidden="true"
        className={`size-1.5 rounded-full bg-current ${
          stage === "reviewing" ? "animate-dot-pulse" : ""
        }`}
      />
      {badge.label}
    </span>
  );
}

function ProgressRow({ stage }: { stage: Stage }) {
  const reached = {
    not_funded: 0,
    funded: 1,
    hired: 2,
    reviewing: 3,
    rejected: 3,
    resubmitting: 3,
    paid: 5,
  }[stage];

  const steps = ["Fund", "Hire", "Submit", "Verify", "Paid"];

  return (
    <div className="flex h-11 shrink-0 items-center gap-1 border-b border-line px-6">
      {steps.map((step, index) => {
        const done = index < reached;
        const failed =
          step === "Verify" && (stage === "rejected" || stage === "resubmitting");
        const active = !done && !failed && index === reached;

        return (
          <div className="flex items-center gap-1" key={step}>
            {index > 0 ? (
              <span aria-hidden="true" className="mx-1 h-px w-5 bg-line-strong" />
            ) : null}
            <span
              className={`flex items-center gap-1.5 text-xs font-medium ${
                failed
                  ? "text-danger"
                  : done
                    ? "text-accent"
                    : active
                      ? "text-ink"
                      : "text-faint"
              }`}
            >
              {failed ? (
                <X aria-hidden="true" className="size-3" />
              ) : done ? (
                <Check aria-hidden="true" className="size-3" />
              ) : (
                <span
                  aria-hidden="true"
                  className={`size-1.5 rounded-full ${
                    active ? "bg-ink" : "bg-line-strong"
                  }`}
                />
              )}
              {step}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function ClientOverview({
  checkIndex,
  failureSummary,
  onFund,
  onHire,
  recordingUrl,
  stage,
}: {
  checkIndex: number;
  failureSummary: string;
  onFund: () => void;
  onHire: () => void;
  recordingUrl: string | null;
  stage: Stage;
}) {
  return (
    <div className="max-w-2xl">
      {stage === "not_funded" ? (
        <ActionCard
          action="Fund escrow"
          detail={`Hold ${CONTRACT.amount} with Paygent. Funds only release when the work passes every success criterion.`}
          onAction={onFund}
          title="Escrow is not funded"
        />
      ) : stage === "funded" ? (
        <ActionCard
          action="Hire Maya"
          detail={`${CONTRACT.freelancer} · ${CONTRACT.freelancerRole}. Hiring notifies her that escrow is funded and work can begin.`}
          onAction={onHire}
          title="Escrow funded — ready to hire"
        />
      ) : stage === "hired" ? (
        <StatusCard
          detail="You'll be notified when she submits. Paygent reviews every submission against the success criteria before any funds move."
          title={`Waiting for ${CONTRACT.freelancer} to submit work`}
        />
      ) : stage === "reviewing" ? (
        <ReviewProgress checkIndex={checkIndex} />
      ) : stage === "rejected" || stage === "resubmitting" ? (
        <StatusCard
          detail={`${failureSummary} Escrow stays held until a revision passes review. No action is needed from you.`}
          title="Paygent requested a revision"
          tone="danger"
        />
      ) : (
        <StatusCard
          detail={`${CONTRACT.amount} released to ${CONTRACT.freelancer}. Escrow balance is $0. The full review trail is in the decision log.`}
          title="Contract complete"
          tone="ok"
        />
      )}

      <RecordingLink recordingUrl={recordingUrl} stage={stage} />
      <DetailsGrid stage={stage} />

      <h3 className="mb-1.5 mt-6 text-[13px] font-medium">Brief</h3>
      <p className="leading-relaxed text-mute">{CONTRACT.brief}</p>
    </div>
  );
}

function FreelancerOverview({
  checkIndex,
  completionNote,
  failureSummary,
  health,
  onCompletionNoteChange,
  onOpenResubmission,
  onResubmit,
  onRevisionNoteChange,
  onSubmit,
  recordingUrl,
  reviewError,
  revisionNote,
  stage,
}: {
  checkIndex: number;
  completionNote: string;
  failureSummary: string;
  health: IntegrationHealth | null;
  onCompletionNoteChange: (value: string) => void;
  onOpenResubmission: () => void;
  onResubmit: () => void;
  onRevisionNoteChange: (value: string) => void;
  onSubmit: () => void;
  recordingUrl: string | null;
  reviewError: string | null;
  revisionNote: string | null;
  stage: Stage;
}) {
  if (stage === "not_funded" || stage === "funded") {
    return (
      <div className="max-w-2xl">
        <StatusCard
          detail={`${CONTRACT.client} is setting up escrow for this contract. You'll be able to submit work once you're hired.`}
          title="You haven't been hired yet"
        />
        <DetailsGrid stage={stage} />
      </div>
    );
  }

  if (stage === "hired") {
    return (
      <div className="max-w-2xl">
        <h2 className="text-[15px] font-semibold tracking-tight">
          Submit completed work
        </h2>
        <p className="mt-1 text-mute">
          Paygent reviews your submission against the success criteria on the
          right. {CONTRACT.amount} releases automatically when everything passes.
        </p>
        <HealthNotice health={health} />
        <ErrorNotice message={reviewError} />
        <label className="mt-4 block">
          <span className="mb-1.5 block text-[13px] font-medium">
            Completion note
          </span>
          <textarea
            className="min-h-[120px] w-full resize-y rounded-md border border-line-strong bg-panel px-3 py-2 text-[13px] leading-relaxed transition-colors placeholder:text-faint hover:border-faint focus:border-accent focus:ring-2 focus:ring-accent/15"
            onChange={(event) => onCompletionNoteChange(event.target.value)}
            value={completionNote}
          />
        </label>
        <button
          className="mt-3 inline-flex h-8 items-center rounded-md bg-accent px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-accent-hover"
          onClick={onSubmit}
          type="button"
        >
          Submit work
        </button>
      </div>
    );
  }

  if (stage === "reviewing") {
    return (
      <div className="max-w-2xl">
        <ReviewProgress checkIndex={checkIndex} />
        <DetailsGrid stage={stage} />
      </div>
    );
  }

  if (stage === "rejected") {
    return (
      <div className="max-w-2xl">
        <StatusCard
          detail={`${failureSummary} Address the note and resubmit — Paygent re-checks every criterion.`}
          title="Revision needed"
          tone="danger"
        />
        <RecordingLink recordingUrl={recordingUrl} stage={stage} />
        <button
          className="mt-4 inline-flex h-8 items-center rounded-md bg-accent px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-accent-hover"
          onClick={onOpenResubmission}
          type="button"
        >
          Resubmit work
        </button>
      </div>
    );
  }

  if (stage === "resubmitting") {
    return (
      <div className="max-w-2xl">
        <h2 className="text-[15px] font-semibold tracking-tight">
          Submit a revision
        </h2>
        <p className="mt-1 text-mute">
          Address the review note, then resubmit. Paygent re-checks every
          criterion.
        </p>
        <ErrorNotice message={reviewError} />
        <label className="mt-4 block">
          <span className="mb-1.5 block text-[13px] font-medium">
            Revision note
          </span>
          <textarea
            className="min-h-[120px] w-full resize-y rounded-md border border-line-strong bg-panel px-3 py-2 text-[13px] leading-relaxed transition-colors placeholder:text-faint hover:border-faint focus:border-accent focus:ring-2 focus:ring-accent/15"
            onChange={(event) => onRevisionNoteChange(event.target.value)}
            value={revisionNote ?? ""}
          />
        </label>
        <button
          className="mt-3 inline-flex h-8 items-center rounded-md bg-accent px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-accent-hover"
          onClick={onResubmit}
          type="button"
        >
          Resubmit
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <StatusCard
        detail="Released by Paygent after every success criterion passed. The payment settled via Ralio."
        title={`${CONTRACT.amount} landed in your account`}
        tone="ok"
      />
      <RecordingLink recordingUrl={recordingUrl} stage={stage} />
      <DetailsGrid stage={stage} />
    </div>
  );
}

function HealthNotice({ health }: { health: IntegrationHealth | null }) {
  if (!health || health.missing.length === 0) {
    return null;
  }

  return (
    <div className="mt-3 rounded-md border border-line bg-warn-soft px-3 py-2 text-[13px] text-warn">
      Live review is not connected. Set {health.missing.join(", ")} in
      .env.local.
    </div>
  );
}

function ErrorNotice({ message }: { message: string | null }) {
  if (!message) {
    return null;
  }

  return (
    <div className="mt-3 rounded-md border border-danger-line bg-danger-soft px-3 py-2 text-[13px] text-danger" role="alert">
      {message}
    </div>
  );
}

function RecordingLink({
  recordingUrl,
  stage,
}: {
  recordingUrl: string | null;
  stage: Stage;
}) {
  if (!recordingUrl || (stage !== "rejected" && stage !== "resubmitting" && stage !== "paid")) {
    return null;
  }

  return (
    <a
      className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-accent hover:text-accent-hover"
      href={recordingUrl}
      rel="noreferrer"
      target="_blank"
    >
      View review recording
      <ExternalLink aria-hidden="true" className="size-3" />
    </a>
  );
}

function ActionCard({
  action,
  detail,
  onAction,
  title,
}: {
  action: string;
  detail: string;
  onAction: () => void;
  title: string;
}) {
  return (
    <div className="rounded-lg border border-line bg-panel p-4">
      <h2 className="text-[13px] font-semibold">{title}</h2>
      <p className="mt-1 leading-relaxed text-mute">{detail}</p>
      <button
        className="mt-3 inline-flex h-8 items-center rounded-md bg-accent px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-accent-hover"
        onClick={onAction}
        type="button"
      >
        {action}
      </button>
    </div>
  );
}

function StatusCard({
  detail,
  title,
  tone,
}: {
  detail: string;
  title: string;
  tone?: "ok" | "danger";
}) {
  const toneClass =
    tone === "ok"
      ? "border-ok-line bg-ok-soft"
      : tone === "danger"
        ? "border-danger-line bg-danger-soft"
        : "border-line bg-canvas";

  return (
    <div className={`rounded-lg border p-4 ${toneClass}`}>
      <h2 className="text-[13px] font-semibold">{title}</h2>
      <p className="mt-1 leading-relaxed text-mute">{detail}</p>
    </div>
  );
}

function ReviewProgress({ checkIndex }: { checkIndex: number }) {
  return (
    <div className="rounded-lg border border-line bg-canvas p-4">
      <h2 className="flex items-center gap-2 text-[13px] font-semibold">
        <Loader2 aria-hidden="true" className="size-3.5 animate-spin text-accent" />
        Paygent is reviewing the submission
      </h2>
      <ul className="mt-3 space-y-1.5">
        {REVIEW_CHECKS.map((check, index) => (
          <li className="flex items-center gap-2 text-[13px]" key={check}>
            {index < checkIndex ? (
              <Check aria-hidden="true" className="size-3.5 text-ok" />
            ) : index === checkIndex ? (
              <Loader2
                aria-hidden="true"
                className="size-3.5 animate-spin text-faint"
              />
            ) : (
              <span
                aria-hidden="true"
                className="mx-[3px] size-2 rounded-full border border-line-strong"
              />
            )}
            <span className={index <= checkIndex ? "text-ink" : "text-faint"}>
              {check}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-faint">
        Paygent is inspecting the live work in a browser. This usually takes
        about a minute.
      </p>
    </div>
  );
}

function DetailsGrid({ stage }: { stage: Stage }) {
  const escrow =
    stage === "not_funded"
      ? "Not funded"
      : stage === "paid"
        ? "Released"
        : "Held by Paygent";
  const details = [
    { label: "Client", value: CONTRACT.client },
    { label: "Freelancer", value: CONTRACT.freelancer },
    { label: "Amount", value: CONTRACT.amount },
    { label: "Payment model", value: CONTRACT.paymentModel },
    { label: "Brand reference", value: CONTRACT.brandReference },
    { label: "Escrow", value: escrow },
  ];

  return (
    <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
      {details.map((detail) => (
        <div key={detail.label}>
          <dt className="text-xs text-faint">{detail.label}</dt>
          <dd className="mt-0.5 text-[13px] font-medium">{detail.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function ActivityFeed({ entries }: { entries: ActivityEntry[] }) {
  if (entries.length === 0) {
    return <p className="text-mute">No activity yet.</p>;
  }

  return (
    <ul className="max-w-2xl">
      {entries.map((entry) => (
        <li
          className="flex items-baseline gap-3 border-b border-line py-2.5 last:border-b-0"
          key={entry.id}
        >
          <span className="w-16 shrink-0 text-xs text-faint">{entry.time}</span>
          <span className="text-[13px]">{entry.text}</span>
        </li>
      ))}
    </ul>
  );
}

function FilesList({ files }: { files: EvidenceFile[] }) {
  if (files.length === 0) {
    return <p className="text-mute">No files yet.</p>;
  }

  return (
    <ul className="grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-3">
      {files.map((file) => (
        <li key={file.id}>
          <div className="overflow-hidden rounded-md border border-line bg-canvas">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              alt={file.label}
              className="aspect-video w-full object-cover object-top"
              src={file.src}
            />
          </div>
          <p className="mt-1.5 text-xs font-medium text-mute">{file.label}</p>
        </li>
      ))}
    </ul>
  );
}

function DecisionLog({ entries }: { entries: DecisionEntry[] }) {
  if (entries.length === 0) {
    return <p className="text-mute">Paygent hasn&apos;t reviewed this contract yet.</p>;
  }

  return (
    <ul className="max-w-2xl space-y-3">
      {entries.map((entry) => (
        <li className="rounded-lg border border-line bg-panel p-3.5" key={entry.id}>
          <div className="flex items-center justify-between gap-3">
            <span
              className={`text-[13px] font-semibold ${
                entry.verdict === "Approved" ? "text-ok" : "text-danger"
              }`}
            >
              {entry.verdict}
            </span>
            <span className="text-xs text-faint">
              {entry.criteriaMet} · {entry.time}
            </span>
          </div>
          <p className="mt-1 text-[13px] text-mute">{entry.summary}</p>
          {entry.notes ? (
            <p className="mt-1 text-[13px] text-danger">{entry.notes}</p>
          ) : null}
          {entry.ralioReply ? (
            <p className="mt-2 rounded-md bg-canvas px-2.5 py-2 text-xs leading-relaxed text-mute">
              <span className="font-medium text-ink">Ralio:</span>{" "}
              {entry.ralioReply}
            </p>
          ) : null}
          <a
            className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:text-accent-hover"
            href={entry.recordingUrl}
            rel="noreferrer"
            target="_blank"
          >
            View review recording
            <ExternalLink aria-hidden="true" className="size-3" />
          </a>
        </li>
      ))}
    </ul>
  );
}

function Inspector({
  criteriaStates,
  leadMagnetMissing,
  metCount,
  stage,
}: {
  criteriaStates: CriterionState[];
  leadMagnetMissing: boolean;
  metCount: number;
  stage: Stage;
}) {
  const status = {
    not_funded: {
      dot: "bg-line-strong",
      label: "Monitoring contract",
      sub: "Verification runs when work is submitted.",
    },
    funded: {
      dot: "bg-line-strong",
      label: "Monitoring contract",
      sub: "Verification runs when work is submitted.",
    },
    hired: {
      dot: "bg-accent",
      label: "Waiting for submission",
      sub: "Every criterion is checked before funds move.",
    },
    reviewing: {
      dot: "bg-warn animate-dot-pulse",
      label: "Reviewing submission…",
      sub: "Checking fit against the existing Demi UI.",
    },
    rejected: {
      dot: "bg-danger",
      label: leadMagnetMissing ? "Lead magnet missing." : "Criteria unmet.",
      sub: "Revision requested · escrow held.",
    },
    resubmitting: {
      dot: "bg-danger",
      label: leadMagnetMissing ? "Lead magnet missing." : "Criteria unmet.",
      sub: "Revision requested · escrow held.",
    },
    paid: {
      dot: "bg-ok",
      label: "Approved — funds released",
      sub: "All success criteria met.",
    },
  }[stage];

  const escrowBalance =
    stage === "not_funded"
      ? "$0"
      : stage === "paid"
        ? "$0"
        : CONTRACT.amount;
  const escrowNote =
    stage === "not_funded" ? "Not funded" : stage === "paid" ? "Released" : "Held";
  const payout = stage === "paid" ? CONTRACT.amount : "$0";

  return (
    <aside className="hidden w-72 shrink-0 flex-col overflow-y-auto border-l border-line bg-panel xl:flex">
      <section className="border-b border-line p-4">
        <h3 className="text-xs font-medium uppercase tracking-wide text-faint">
          Paygent
        </h3>
        <p className="mt-2 flex items-center gap-2 text-[13px] font-medium">
          <span aria-hidden="true" className={`size-1.5 rounded-full ${status.dot}`} />
          {status.label}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-mute">{status.sub}</p>
      </section>

      <section className="border-b border-line p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-medium uppercase tracking-wide text-faint">
            Success criteria
          </h3>
          <span className="text-xs font-medium text-mute">{metCount}/4 met</span>
        </div>
        <ul className="mt-2.5 space-y-2">
          {CRITERIA.map((criterion, index) => {
            const state = criteriaStates[index];

            return (
              <li className="flex items-start gap-2 text-[13px]" key={criterion}>
                {state === "passed" ? (
                  <Check aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-ok" />
                ) : state === "failed" ? (
                  <X aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-danger" />
                ) : state === "evaluating" ? (
                  <Loader2
                    aria-hidden="true"
                    className="mt-0.5 size-3.5 shrink-0 animate-spin text-faint"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="mx-[3px] mt-1 size-2 shrink-0 rounded-full border border-line-strong"
                  />
                )}
                <span
                  className={
                    state === "failed"
                      ? "text-danger"
                      : state === "pending"
                        ? "text-mute"
                        : "text-ink"
                  }
                >
                  {criterion}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="border-b border-line p-4">
        <h3 className="text-xs font-medium uppercase tracking-wide text-faint">
          Freelancer
        </h3>
        <div className="mt-2.5 flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex size-7 items-center justify-center rounded-full bg-accent-soft text-[11px] font-semibold text-accent ring-1 ring-accent-line"
          >
            MC
          </span>
          <div>
            <p className="text-[13px] font-medium">{CONTRACT.freelancer}</p>
            <p className="text-xs text-faint">{CONTRACT.freelancerRole}</p>
          </div>
        </div>
      </section>

      <section className="p-4">
        <h3 className="text-xs font-medium uppercase tracking-wide text-faint">
          Payout
        </h3>
        <dl className="mt-2.5 space-y-2">
          <div className="flex items-baseline justify-between">
            <dt className="text-[13px] text-mute">Escrow balance</dt>
            <dd className="text-[13px] font-medium">
              {escrowBalance}
              <span className="ml-1.5 text-xs font-normal text-faint">
                {escrowNote}
              </span>
            </dd>
          </div>
          <div className="flex items-baseline justify-between">
            <dt className="text-[13px] text-mute">Paid to {CONTRACT.freelancer}</dt>
            <dd
              className={`text-[13px] font-medium ${
                stage === "paid" ? "text-ok" : ""
              }`}
            >
              {payout}
            </dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-faint">
          {CONTRACT.paymentModel} · settled via Ralio
        </p>
      </section>
    </aside>
  );
}
