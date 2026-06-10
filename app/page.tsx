import {
  Banknote,
  Bot,
  CircleDollarSign,
  Globe,
  LockKeyhole,
  ShieldCheck,
  Triangle,
} from "lucide-react";

import { ReviewWorkbench } from "@/components/review-workbench";
import { integrationFacts, paygentDemoJob } from "@/lib/demo-data";

const flowSteps = [
  { icon: LockKeyhole, label: "Criteria locked", detail: "Buyer authors the contract" },
  { icon: Globe, label: "Anchor inspects", detail: "Live browser verification" },
  { icon: Bot, label: "Agent reasons", detail: "Evidence scored against policy" },
  { icon: Banknote, label: "Ralio pays", detail: "Guarded transfer on approval" },
];

export default function Home() {
  const amount = new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: paygentDemoJob.currency,
  }).format(paygentDemoJob.amount);

  const escrowFacts = [
    { label: "Amount", value: amount },
    { label: "Buyer", value: paygentDemoJob.buyer },
    { label: "Freelancer", value: paygentDemoJob.freelancer },
    { label: "Source", value: paygentDemoJob.sourceAccountLabel },
    { label: "Destination", value: paygentDemoJob.destinationAccountLabel },
  ];

  return (
    <div className="relative min-h-screen">
      <div aria-hidden="true" className="hero-glow pointer-events-none absolute inset-x-0 top-0 h-[480px]" />

      <header className="sticky top-0 z-40 border-b border-line bg-black/70 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between gap-4 px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-md border border-line-strong bg-raised"
            >
              <Triangle className="size-3.5 fill-fg text-fg" />
            </span>
            <span className="truncate font-medium tracking-tight">Paygent</span>
            <span aria-hidden="true" className="text-line-strong">
              /
            </span>
            <span className="truncate text-sm text-mute">Escrow Console</span>
          </div>
          <div aria-label="Demo environment" className="flex items-center gap-2">
            <span className="inline-flex h-7 items-center gap-2 rounded-full border border-line px-3 text-xs font-medium text-mute">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-ok" />
              Live integration
            </span>
            <span className="hidden h-7 items-center rounded-full border border-line px-3 font-mono text-[11px] text-faint sm:inline-flex">
              anchor + ralio
            </span>
          </div>
        </div>
      </header>

      <main className="relative mx-auto w-full max-w-[1200px] border-x border-line">
        <section
          aria-labelledby="job-title"
          className="relative overflow-hidden border-b border-line px-6 pb-12 pt-16 sm:pt-20"
        >
          <div aria-hidden="true" className="hero-grid absolute inset-0" />
          <div className="relative animate-rise">
            <p className="label-mono mb-4 text-accent-bright">Funded job · {paygentDemoJob.id}</p>
            <h1 className="text-gradient max-w-3xl text-balance text-4xl font-semibold leading-[1.05] tracking-tighter sm:text-6xl">
              Release payments only after agentic proof.
            </h1>
            <p className="mt-5 max-w-2xl text-pretty leading-relaxed text-mute">
              <span className="text-fg">{paygentDemoJob.title}.</span> The freelancer
              only clicks <strong className="font-medium text-fg">Run Live Review</strong>.
              Paygent extracts the target from the buyer&apos;s fulfillment criteria,
              sends Anchor Browser to verify it, and instructs Ralio only when the
              evidence clears the payout policy.
            </p>
          </div>

          <dl
            aria-label="Escrow facts"
            className="relative mt-12 grid animate-rise grid-cols-1 gap-px overflow-hidden rounded-lg border border-line bg-line [animation-delay:120ms] sm:grid-cols-3 lg:grid-cols-5"
          >
            {escrowFacts.map((fact) => (
              <div className="bg-surface p-4" key={fact.label}>
                <dt className="label-mono">{fact.label}</dt>
                <dd className="mt-2 break-all text-sm font-medium text-fg">
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section
          aria-label="Payment verification flow"
          className="grid grid-cols-1 gap-px border-b border-line bg-line sm:grid-cols-2 lg:grid-cols-4"
        >
          {flowSteps.map((step, index) => (
            <div
              className="group relative flex animate-rise items-start gap-3 bg-background p-5 transition-colors hover:bg-raised"
              key={step.label}
              style={{ animationDelay: `${180 + index * 70}ms` }}
            >
              <step.icon
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-faint transition-colors group-hover:text-accent-bright"
              />
              <div>
                <p className="text-sm font-medium">
                  <span className="mr-2 font-mono text-xs text-faint">
                    0{index + 1}
                  </span>
                  {step.label}
                </p>
                <p className="mt-1 text-[13px] leading-snug text-faint">{step.detail}</p>
              </div>
            </div>
          ))}
        </section>

        <ReviewWorkbench job={paygentDemoJob} />

        <section
          aria-label="Integration map"
          className="grid grid-cols-1 gap-px bg-line sm:grid-cols-3"
        >
          {integrationFacts.map((fact) => (
            <article
              className="flex items-start gap-4 bg-background p-6 transition-colors hover:bg-raised"
              key={fact.label}
            >
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-md border border-line bg-surface"
              >
                {fact.label === "Anchor" ? (
                  <Globe className="size-4 text-mute" />
                ) : fact.label === "Ralio" ? (
                  <CircleDollarSign className="size-4 text-mute" />
                ) : (
                  <ShieldCheck className="size-4 text-mute" />
                )}
              </span>
              <div className="min-w-0">
                <p className="label-mono">{fact.label}</p>
                <h3 className="mt-1.5 font-mono text-sm text-fg">{fact.value}</h3>
                <p className="mt-1 text-[13px] leading-relaxed text-faint">
                  {fact.detail}
                </p>
              </div>
            </article>
          ))}
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-[1200px] items-center justify-between px-6 py-6">
          <p className="font-mono text-[11px] uppercase tracking-widest text-faint">
            Paygent · agentic escrow demo
          </p>
          <p className="text-[13px] text-faint">
            No payout without evidence.
          </p>
        </div>
      </footer>
    </div>
  );
}
