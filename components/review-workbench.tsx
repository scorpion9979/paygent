"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileText,
  Loader2,
  Play,
  RefreshCcw,
  ShieldAlert,
  ShieldCheck,
  TimerReset,
} from "lucide-react";

import { createReviewRun } from "@/lib/review-engine";
import type {
  AnchorEvidence,
  IntegrationHealth,
  PaygentJob,
  PaygentReviewResult,
  ReviewDecisionStatus,
} from "@/lib/types";

type ReviewWorkbenchProps = {
  job: PaygentJob;
};

const inputClass =
  "h-9 w-full rounded-md border border-line-strong bg-surface px-3 text-sm text-fg transition-colors placeholder:text-faint hover:border-faint focus:border-mute focus:ring-2 focus:ring-white/10";

export function ReviewWorkbench({ job: initialJob }: ReviewWorkbenchProps) {
  const [job, setJob] = useState(initialJob);
  const [health, setHealth] = useState<IntegrationHealth | null>(null);
  const [result, setResult] = useState<PaygentReviewResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const reviewRun = useMemo(() => createReviewRun(job), [job]);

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

  async function runLiveReview() {
    setIsRunning(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/review", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ job }),
      });
      const payload = (await response.json()) as
        | { ok: true; result: PaygentReviewResult }
        | {
            ok: false;
            error: string;
            health?: IntegrationHealth;
          };

      if (!payload.ok) {
        if (payload.health) {
          setHealth(payload.health);
        }
        throw new Error(payload.error);
      }

      setResult(payload.result);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Live review failed.");
    } finally {
      setIsRunning(false);
    }
  }

  function resetResult() {
    setResult(null);
    setError(null);
  }

  return (
    <section
      aria-label="Paygent review workbench"
      className="grid grid-cols-1 gap-px border-b border-line bg-line lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.24fr)_minmax(0,0.94fr)]"
    >
      <article className="bg-background p-6">
        <PanelHeading
          eyebrow="Buyer-authored contract"
          icon={<FileText aria-hidden="true" className="size-4 text-mute" />}
          title="Live job criteria"
        />
        <JobEditor job={job} onChange={setJob} />
        <div className="mt-4 rounded-md border border-accent/30 bg-accent/10 p-3.5">
          <p className="label-mono text-accent-bright">
            Review target extracted from criteria
          </p>
          <p className="mt-1.5 break-all font-mono text-[13px] text-fg">
            {reviewRun.targetUrl}
          </p>
        </div>
      </article>

      <article className="bg-background p-6">
        <PanelHeading
          eyebrow="Freelancer action"
          icon={
            <ClipboardCheck aria-hidden="true" className="size-4 text-mute" />
          }
          title="Request live review"
        />

        <IntegrationStatus health={health} />

        <button
          className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-fg text-sm font-medium text-background transition-colors hover:bg-mute disabled:opacity-60"
          disabled={isRunning}
          onClick={runLiveReview}
          type="button"
        >
          {isRunning ? (
            <Loader2 aria-hidden="true" className="size-4 animate-spin" />
          ) : (
            <Play aria-hidden="true" className="size-4" />
          )}
          {isRunning ? "Running Anchor + Ralio" : "Run Live Review"}
        </button>

        {error ? (
          <div
            className="mt-4 flex items-start gap-2.5 rounded-md border border-danger/40 bg-danger/10 p-3.5 text-[13px] leading-relaxed text-danger"
            role="alert"
          >
            <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span className="break-words">{error}</span>
          </div>
        ) : null}

        {result ? (
          <>
            <EvidenceFrame evidence={result.evidence} />
            <EvidenceList evidence={result.evidence} />
          </>
        ) : (
          <EmptyEvidence isRunning={isRunning} />
        )}
      </article>

      <article className="bg-background p-6">
        <PanelHeading
          eyebrow="Release gate"
          icon={<DecisionIcon status={result?.decision.status ?? "idle"} />}
          title="Ralio payout decision"
        />

        <DecisionState decisionStatus={result?.decision.status ?? "idle"} />

        {result ? (
          <>
            <ScoreGrid evidence={result.evidence} />
            <div className="mt-4 rounded-md border border-line bg-surface p-3.5">
              <p className="text-[13px] leading-relaxed text-mute">
                {result.decision.summary}
              </p>
              {result.decision.revisionNotes ? (
                <p className="mt-2.5 text-[13px] font-medium leading-relaxed text-danger">
                  {result.decision.revisionNotes}
                </p>
              ) : null}
            </div>

            <div className="mt-4 rounded-md border border-line-strong bg-raised p-3.5">
              <p className="label-mono text-accent-bright">
                {result.ralio ? "Ralio live response" : "Ralio instruction"}
              </p>
              <p className="mt-2 text-[13px] leading-relaxed text-mute">
                {result.ralio
                  ? result.ralio.reply
                  : (result.decision.ralioMessage ??
                    "No payment instruction prepared.")}
              </p>
            </div>

            {result.ralio ? <TransactionList result={result} /> : null}

            <a
              className="mt-4 inline-flex h-9 w-full items-center justify-center gap-2 rounded-md border border-line-strong text-[13px] font-medium text-fg transition-colors hover:bg-raised"
              href={result.evidence.anchorRecordingUrl}
              rel="noreferrer"
              target="_blank"
            >
              View Anchor recording
              <ExternalLink aria-hidden="true" className="size-3.5" />
            </a>
          </>
        ) : (
          <div className="mt-4 flex min-h-[190px] flex-col items-center justify-center rounded-md border border-dashed border-line-strong p-5 text-center">
            <TimerReset aria-hidden="true" className="size-5 text-faint" />
            <p className="mt-3 max-w-[280px] text-[13px] leading-relaxed text-faint">
              Ralio is not called until live Anchor evidence is reviewed.
            </p>
          </div>
        )}

        {result || error ? (
          <button
            className="mt-3 inline-flex h-9 w-full items-center justify-center gap-2 rounded-md border border-line-strong text-[13px] font-medium text-mute transition-colors hover:bg-raised hover:text-fg"
            onClick={resetResult}
            type="button"
          >
            <RefreshCcw aria-hidden="true" className="size-3.5" />
            Reset result
          </button>
        ) : null}
      </article>
    </section>
  );
}

function PanelHeading({
  eyebrow,
  icon,
  title,
}: {
  eyebrow: string;
  icon: React.ReactNode;
  title: string;
}) {
  return (
    <div className="mb-5 flex items-start justify-between gap-3">
      <div>
        <p className="label-mono">{eyebrow}</p>
        <h2 className="mt-1.5 text-base font-medium tracking-tight">{title}</h2>
      </div>
      <span
        aria-hidden="true"
        className="flex size-8 shrink-0 items-center justify-center rounded-md border border-line bg-surface"
      >
        {icon}
      </span>
    </div>
  );
}

function JobEditor({
  job,
  onChange,
}: {
  job: PaygentJob;
  onChange: (job: PaygentJob) => void;
}) {
  return (
    <div className="grid gap-3.5">
      <Field label="Title">
        <input
          className={inputClass}
          onChange={(event) => onChange({ ...job, title: event.target.value })}
          value={job.title}
        />
      </Field>
      <div className="grid grid-cols-[1fr_0.72fr] gap-3">
        <Field label="Amount">
          <input
            className={inputClass}
            min="1"
            onChange={(event) =>
              onChange({ ...job, amount: Number(event.target.value) })
            }
            type="number"
            value={job.amount}
          />
        </Field>
        <Field label="Currency">
          <select
            className={inputClass}
            onChange={(event) =>
              onChange({
                ...job,
                currency: event.target.value as PaygentJob["currency"],
              })
            }
            value={job.currency}
          >
            <option value="GBP">GBP</option>
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
          </select>
        </Field>
      </div>
      <Field label="Ralio source account">
        <input
          className={`${inputClass} font-mono text-[13px]`}
          onChange={(event) =>
            onChange({ ...job, sourceAccountLabel: event.target.value })
          }
          value={job.sourceAccountLabel}
        />
      </Field>
      <Field label="Ralio destination account">
        <input
          className={`${inputClass} font-mono text-[13px]`}
          onChange={(event) =>
            onChange({ ...job, destinationAccountLabel: event.target.value })
          }
          value={job.destinationAccountLabel}
        />
      </Field>
      <Field label="Fulfillment criteria">
        <textarea
          className={`${inputClass} min-h-[210px] resize-y py-2.5 leading-relaxed`}
          onChange={(event) =>
            onChange({ ...job, fulfillmentCriteria: event.target.value })
          }
          rows={11}
          value={job.fulfillmentCriteria}
        />
      </Field>
    </div>
  );
}

function Field({
  children,
  label,
}: {
  children: React.ReactNode;
  label: string;
}) {
  return (
    <label className="grid gap-1.5">
      <span className="text-[13px] font-medium text-mute">{label}</span>
      {children}
    </label>
  );
}

function IntegrationStatus({ health }: { health: IntegrationHealth | null }) {
  const missing = health?.missing ?? [];

  return (
    <div className="overflow-hidden rounded-md border border-line">
      <div className="grid grid-cols-2 gap-px bg-line">
        <StatusCell
          configured={health?.anchorConfigured}
          detail={
            health
              ? health.anchorConfigured
                ? "Live key loaded"
                : "Missing key"
              : "Checking key"
          }
          label="Anchor"
        />
        <StatusCell
          configured={health?.ralioConfigured}
          detail={
            health
              ? health.ralioConfigured
                ? "Binding loaded"
                : "Missing binding"
              : "Checking binding"
          }
          label="Ralio"
        />
      </div>
      <p className="border-t border-line bg-surface px-3.5 py-2.5 text-xs leading-relaxed text-faint">
        {!health
          ? "Checking live Anchor and Ralio configuration."
          : missing.length > 0
            ? `Set ${missing.join(", ")} in .env.local before running.`
            : "Live review will inspect with Anchor, then call Ralio on approval."}
      </p>
    </div>
  );
}

function StatusCell({
  configured,
  detail,
  label,
}: {
  configured: boolean | undefined;
  detail: string;
  label: string;
}) {
  const dotClass =
    configured === undefined
      ? "bg-warn animate-dot-pulse"
      : configured
        ? "bg-ok"
        : "bg-danger";

  return (
    <div className="bg-surface p-3.5">
      <p className="label-mono">{label}</p>
      <p className="mt-2 flex items-center gap-2 text-[13px] font-medium text-fg">
        <span aria-hidden="true" className={`size-1.5 rounded-full ${dotClass}`} />
        {detail}
      </p>
    </div>
  );
}

function EvidenceFrame({ evidence }: { evidence: AnchorEvidence }) {
  return (
    <div className="mt-4 grid grid-cols-[minmax(0,1fr)_minmax(120px,0.32fr)] gap-3">
      <figure className="relative m-0 aspect-video overflow-hidden rounded-md border border-line bg-surface">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt="Anchor Browser desktop evidence capture"
          className="size-full object-cover"
          src={evidence.desktopScreenshot}
        />
        <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-3 pb-2.5 pt-8">
          <span className="label-mono text-mute">Anchor desktop</span>
          <span className="block text-xs font-medium text-fg">
            Live evidence captured
          </span>
        </figcaption>
      </figure>
      <figure className="relative m-0 aspect-[9/16] overflow-hidden rounded-md border border-line bg-surface">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt="Anchor Browser mobile evidence capture"
          className="size-full object-cover"
          src={evidence.mobileScreenshot}
        />
        <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-2.5 pb-2 pt-8">
          <span className="label-mono text-mute">Mobile</span>
        </figcaption>
      </figure>
    </div>
  );
}

function EmptyEvidence({ isRunning }: { isRunning: boolean }) {
  return (
    <div className="mt-4 flex min-h-[320px] flex-col items-center justify-center rounded-md border border-dashed border-line-strong p-5 text-center">
      {isRunning ? (
        <Loader2 aria-hidden="true" className="size-5 animate-spin text-accent-bright" />
      ) : (
        <TimerReset aria-hidden="true" className="size-5 text-faint" />
      )}
      <p className="mt-3 max-w-[300px] text-[13px] leading-relaxed text-faint">
        {isRunning
          ? "Anchor is inspecting the live site and capturing screenshots."
          : "No evidence exists yet. Click Run Live Review to call Anchor."}
      </p>
    </div>
  );
}

function EvidenceList({ evidence }: { evidence: AnchorEvidence }) {
  const checks = [
    { label: "Public page loads", passed: evidence.pageLoaded },
    { label: "Domain matches criteria", passed: evidence.domainMatchesCriteria },
    { label: "No placeholder copy", passed: !evidence.placeholderCopyFound },
    {
      label: "No broken interactions",
      passed: evidence.brokenInteractions.length === 0,
    },
  ];

  return (
    <div className="mt-3.5 grid grid-cols-2 gap-2">
      {checks.map((check) => (
        <div
          className="flex items-center gap-2 rounded-md border border-line bg-surface px-3 py-2.5 text-[13px] font-medium text-mute"
          key={check.label}
        >
          {check.passed ? (
            <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-ok" />
          ) : (
            <AlertTriangle
              aria-hidden="true"
              className="size-4 shrink-0 text-warn"
            />
          )}
          <span>{check.label}</span>
        </div>
      ))}
    </div>
  );
}

function DecisionIcon({
  status,
}: {
  status: ReviewDecisionStatus | "idle";
}) {
  if (status === "approved") {
    return <ShieldCheck aria-hidden="true" className="size-4 text-ok" />;
  }

  if (status === "human_review") {
    return <ShieldAlert aria-hidden="true" className="size-4 text-warn" />;
  }

  if (status === "revision_required") {
    return <AlertTriangle aria-hidden="true" className="size-4 text-danger" />;
  }

  return <ShieldCheck aria-hidden="true" className="size-4 text-mute" />;
}

function DecisionState({
  decisionStatus,
}: {
  decisionStatus: ReviewDecisionStatus | "idle";
}) {
  const copy = {
    idle: {
      cardClass: "border-line bg-surface",
      dotClass: "bg-faint",
      label: "Awaiting live review",
      detail: "No payment instruction exists before Anchor returns evidence.",
    },
    approved: {
      cardClass: "border-ok/40 bg-ok/10",
      dotClass: "bg-ok",
      label: "Approved for payout",
      detail: "Ralio payment instruction was sent to the configured agent.",
    },
    revision_required: {
      cardClass: "border-danger/40 bg-danger/10",
      dotClass: "bg-danger",
      label: "Revision required",
      detail: "Ralio remains blocked.",
    },
    human_review: {
      cardClass: "border-warn/40 bg-warn/10",
      dotClass: "bg-warn",
      label: "Human review",
      detail: "Buyer override required before Ralio can be called.",
    },
  }[decisionStatus];

  return (
    <div className={`rounded-md border p-4 ${copy.cardClass}`}>
      <p className="flex items-center gap-2 text-sm font-medium text-fg">
        <span
          aria-hidden="true"
          className={`size-1.5 rounded-full ${copy.dotClass}`}
        />
        {copy.label}
      </p>
      <p className="mt-1.5 text-[13px] leading-relaxed text-mute">{copy.detail}</p>
    </div>
  );
}

function ScoreGrid({ evidence }: { evidence: AnchorEvidence }) {
  const scores = [
    { label: "Confidence", value: `${Math.round(evidence.confidence * 100)}%` },
    { label: "Design", value: `${evidence.designScore}/100` },
    { label: "Missing", value: `${evidence.missingRequirements.length}` },
    { label: "Broken", value: `${evidence.brokenInteractions.length}` },
  ];

  return (
    <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-line bg-line">
      {scores.map((score) => (
        <div className="bg-surface p-3.5" key={score.label}>
          <dt className="label-mono">{score.label}</dt>
          <dd className="mt-1.5 font-mono text-lg font-medium text-fg">
            {score.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function TransactionList({ result }: { result: PaygentReviewResult }) {
  if (!result.ralio) {
    return null;
  }

  return (
    <div className="mt-4 rounded-md border border-line bg-surface p-3.5">
      <p className="label-mono">Recent Ralio transactions</p>
      <div className="mt-2.5 grid gap-2">
        {result.ralio.transactions.length > 0 ? (
          result.ralio.transactions.map((transaction) => (
            <div
              className="rounded-md border border-line bg-raised p-3"
              key={transaction.id}
            >
              <p className="label-mono text-ok">{transaction.status}</p>
              <p className="mt-1 break-all font-mono text-xs text-mute">
                {transaction.amount} {transaction.currency} ·{" "}
                {transaction.paymentIntentId ?? transaction.id}
              </p>
            </div>
          ))
        ) : (
          <p className="text-[13px] text-faint">
            No transaction rows returned by Ralio yet.
          </p>
        )}
      </div>
    </div>
  );
}
