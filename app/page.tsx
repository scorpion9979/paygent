import {
  ArrowRight,
  Banknote,
  Bot,
  CircleDollarSign,
  Globe,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";

import { ReviewWorkbench } from "@/components/review-workbench";
import { integrationFacts, paygentDemoJob } from "@/lib/demo-data";

export default function Home() {
  const amount = new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: paygentDemoJob.currency,
  }).format(paygentDemoJob.amount);

  return (
    <main className="app-shell">
      <header className="topbar" aria-label="Paygent workspace header">
        <div className="brand-block">
          <div className="brand-mark" aria-hidden="true">
            Pg
          </div>
          <div>
            <p className="eyebrow">Paygent escrow console</p>
            <h1>Release freelance payments only after agentic proof.</h1>
          </div>
        </div>
        <div className="header-actions" aria-label="Demo environment">
          <span className="environment-pill">Live integration</span>
          <span className="environment-pill muted">Anchor + Ralio</span>
        </div>
      </header>

      <section className="hero-band" aria-labelledby="job-title">
        <div className="job-summary">
          <p className="eyebrow">Funded job</p>
          <h2 id="job-title">{paygentDemoJob.title}</h2>
          <p>
            The freelancer only clicks <strong>Request Review</strong>. Paygent
            extracts the target from the original fulfillment criteria, sends
            Anchor Browser to verify it, then instructs Ralio only when the
            evidence clears the payout policy.
          </p>
        </div>

        <dl className="escrow-strip" aria-label="Escrow facts">
          <div>
            <dt>Amount</dt>
            <dd>{amount}</dd>
          </div>
          <div>
            <dt>Buyer</dt>
            <dd>{paygentDemoJob.buyer}</dd>
          </div>
          <div>
            <dt>Freelancer</dt>
            <dd>{paygentDemoJob.freelancer}</dd>
          </div>
          <div>
            <dt>Source</dt>
            <dd>{paygentDemoJob.sourceAccountLabel}</dd>
          </div>
          <div>
            <dt>Destination</dt>
            <dd>{paygentDemoJob.destinationAccountLabel}</dd>
          </div>
        </dl>
      </section>

      <section className="flow-rail" aria-label="Payment verification flow">
        <div className="flow-step">
          <LockKeyhole aria-hidden="true" />
          <span>Criteria locked</span>
        </div>
        <ArrowRight aria-hidden="true" className="flow-arrow" />
        <div className="flow-step">
          <Globe aria-hidden="true" />
          <span>Anchor inspects</span>
        </div>
        <ArrowRight aria-hidden="true" className="flow-arrow" />
        <div className="flow-step">
          <Bot aria-hidden="true" />
          <span>Agent reasons</span>
        </div>
        <ArrowRight aria-hidden="true" className="flow-arrow" />
        <div className="flow-step">
          <Banknote aria-hidden="true" />
          <span>Ralio pays</span>
        </div>
      </section>

      <ReviewWorkbench job={paygentDemoJob} />

      <section className="integration-band" aria-label="Integration map">
        {integrationFacts.map((fact) => (
          <article className="integration-panel" key={fact.label}>
            <div className="integration-icon" aria-hidden="true">
              {fact.label === "Anchor" ? (
                <Globe />
              ) : fact.label === "Ralio" ? (
                <CircleDollarSign />
              ) : (
                <ShieldCheck />
              )}
            </div>
            <div>
              <p>{fact.label}</p>
              <h3>{fact.value}</h3>
              <span>{fact.detail}</span>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
