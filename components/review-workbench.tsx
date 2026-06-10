"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileText,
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
    <section className="workbench" aria-label="Paygent review workbench">
      <article className="criteria-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Buyer-authored contract</p>
            <h2>Live job criteria</h2>
          </div>
          <FileText aria-hidden="true" />
        </div>
        <JobEditor job={job} onChange={setJob} />
        <div className="target-lock">
          <span>Review target extracted from criteria</span>
          <strong>{reviewRun.targetUrl}</strong>
        </div>
      </article>

      <article className="review-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Freelancer action</p>
            <h2>Request live review</h2>
          </div>
          <ClipboardCheck aria-hidden="true" />
        </div>

        <IntegrationStatus health={health} />

        <button
          className="primary-action"
          disabled={isRunning}
          onClick={runLiveReview}
          type="button"
        >
          <Play aria-hidden="true" />
          {isRunning ? "Running Anchor + Ralio" : "Run Live Review"}
        </button>

        {error ? (
          <div className="live-error" role="alert">
            <AlertTriangle aria-hidden="true" />
            <span>{error}</span>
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

      <article className="payout-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Release gate</p>
            <h2>Ralio payout decision</h2>
          </div>
          <DecisionIcon status={result?.decision.status ?? "idle"} />
        </div>

        <DecisionState decisionStatus={result?.decision.status ?? "idle"} />

        {result ? (
          <>
            <ScoreGrid evidence={result.evidence} />
            <div className="decision-copy">
              <p>{result.decision.summary}</p>
              {result.decision.revisionNotes ? (
                <p className="revision-copy">{result.decision.revisionNotes}</p>
              ) : null}
            </div>

            <div className="ralio-box">
              <span>
                {result.ralio ? "Ralio live response" : "Ralio instruction"}
              </span>
              <p>
                {result.ralio
                  ? result.ralio.reply
                  : (result.decision.ralioMessage ??
                    "No payment instruction prepared.")}
              </p>
            </div>

            {result.ralio ? <TransactionList result={result} /> : null}

            <a
              className="recording-link"
              href={result.evidence.anchorRecordingUrl}
              rel="noreferrer"
              target="_blank"
            >
              View Anchor recording
              <ExternalLink aria-hidden="true" />
            </a>
          </>
        ) : (
          <div className="empty-panel">
            <TimerReset aria-hidden="true" />
            <p>Ralio is not called until live Anchor evidence is reviewed.</p>
          </div>
        )}

        {result || error ? (
          <button className="secondary-action" onClick={resetResult} type="button">
            <RefreshCcw aria-hidden="true" />
            Reset result
          </button>
        ) : null}
      </article>
    </section>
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
    <div className="job-editor">
      <label>
        <span>Title</span>
        <input
          onChange={(event) => onChange({ ...job, title: event.target.value })}
          value={job.title}
        />
      </label>
      <div className="job-editor-grid">
        <label>
          <span>Amount</span>
          <input
            min="1"
            onChange={(event) =>
              onChange({ ...job, amount: Number(event.target.value) })
            }
            type="number"
            value={job.amount}
          />
        </label>
        <label>
          <span>Currency</span>
          <select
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
        </label>
      </div>
      <label>
        <span>Ralio source account</span>
        <input
          onChange={(event) =>
            onChange({ ...job, sourceAccountLabel: event.target.value })
          }
          value={job.sourceAccountLabel}
        />
      </label>
      <label>
        <span>Ralio destination account</span>
        <input
          onChange={(event) =>
            onChange({ ...job, destinationAccountLabel: event.target.value })
          }
          value={job.destinationAccountLabel}
        />
      </label>
      <label>
        <span>Fulfillment criteria</span>
        <textarea
          onChange={(event) =>
            onChange({ ...job, fulfillmentCriteria: event.target.value })
          }
          rows={11}
          value={job.fulfillmentCriteria}
        />
      </label>
    </div>
  );
}

function IntegrationStatus({ health }: { health: IntegrationHealth | null }) {
  const anchorConfigured = health?.anchorConfigured;
  const ralioConfigured = health?.ralioConfigured;
  const missing = health?.missing ?? [];
  const anchorClass = health
    ? anchorConfigured
      ? "configured"
      : "missing"
    : "checking";
  const ralioClass = health
    ? ralioConfigured
      ? "configured"
      : "missing"
    : "checking";

  return (
    <div className="integration-status">
      <div className={anchorClass}>
        <span>Anchor</span>
        <strong>
          {health
            ? anchorConfigured
              ? "live key loaded"
              : "missing key"
            : "checking key"}
        </strong>
      </div>
      <div className={ralioClass}>
        <span>Ralio</span>
        <strong>
          {health
            ? ralioConfigured
              ? "binding loaded"
              : "missing binding"
            : "checking binding"}
        </strong>
      </div>
      {!health ? (
        <p>Checking live Anchor and Ralio configuration.</p>
      ) : missing.length > 0 ? (
        <p>Set {missing.join(", ")} in `.env.local` before running.</p>
      ) : (
        <p>Live review will inspect with Anchor, then call Ralio on approval.</p>
      )}
    </div>
  );
}

function EvidenceFrame({ evidence }: { evidence: AnchorEvidence }) {
  return (
    <div className="evidence-stack">
      <div className="evidence-frame">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt="Anchor Browser desktop evidence capture"
          src={evidence.desktopScreenshot}
        />
        <div className="evidence-overlay">
          <span>Anchor desktop screenshot</span>
          <strong>Live evidence captured</strong>
        </div>
      </div>
      <div className="evidence-frame mobile-capture">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt="Anchor Browser mobile evidence capture"
          src={evidence.mobileScreenshot}
        />
        <div className="evidence-overlay">
          <span>Anchor mobile screenshot</span>
          <strong>Live evidence captured</strong>
        </div>
      </div>
    </div>
  );
}

function EmptyEvidence({ isRunning }: { isRunning: boolean }) {
  return (
    <div className="empty-panel evidence-empty">
      <TimerReset aria-hidden="true" />
      <p>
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
    <div className="evidence-list">
      {checks.map((check) => (
        <div className="evidence-row" key={check.label}>
          {check.passed ? (
            <CheckCircle2 aria-hidden="true" />
          ) : (
            <AlertTriangle aria-hidden="true" />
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
    return <ShieldCheck aria-hidden="true" />;
  }

  if (status === "human_review") {
    return <ShieldAlert aria-hidden="true" />;
  }

  return <AlertTriangle aria-hidden="true" />;
}

function DecisionState({
  decisionStatus,
}: {
  decisionStatus: ReviewDecisionStatus | "idle";
}) {
  const copy = {
    idle: {
      className: "idle",
      label: "Awaiting live review",
      detail: "No payment instruction exists before Anchor returns evidence.",
    },
    approved: {
      className: "approved",
      label: "Approved for payout",
      detail: "Ralio payment instruction was sent to the configured agent.",
    },
    revision_required: {
      className: "revision",
      label: "Revision required",
      detail: "Ralio remains blocked.",
    },
    human_review: {
      className: "manual",
      label: "Human review",
      detail: "Buyer override required before Ralio can be called.",
    },
  }[decisionStatus];

  return (
    <div className={`decision-state ${copy.className}`}>
      <span>{copy.label}</span>
      <p>{copy.detail}</p>
    </div>
  );
}

function ScoreGrid({ evidence }: { evidence: AnchorEvidence }) {
  return (
    <dl className="score-grid">
      <div>
        <dt>Confidence</dt>
        <dd>{Math.round(evidence.confidence * 100)}%</dd>
      </div>
      <div>
        <dt>Design</dt>
        <dd>{evidence.designScore}/100</dd>
      </div>
      <div>
        <dt>Missing</dt>
        <dd>{evidence.missingRequirements.length}</dd>
      </div>
      <div>
        <dt>Broken</dt>
        <dd>{evidence.brokenInteractions.length}</dd>
      </div>
    </dl>
  );
}

function TransactionList({ result }: { result: PaygentReviewResult }) {
  if (!result.ralio) {
    return null;
  }

  return (
    <div className="transaction-list">
      <span>Recent Ralio transactions</span>
      {result.ralio.transactions.length > 0 ? (
        result.ralio.transactions.map((transaction) => (
          <div className="transaction-row" key={transaction.id}>
            <strong>{transaction.status}</strong>
            <p>
              {transaction.amount} {transaction.currency} ·{" "}
              {transaction.paymentIntentId ?? transaction.id}
            </p>
          </div>
        ))
      ) : (
        <p>No transaction rows returned by Ralio yet.</p>
      )}
    </div>
  );
}
