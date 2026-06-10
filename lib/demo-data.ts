import type { PaygentJob } from "@/lib/types";

export const paygentDemoJob: PaygentJob = {
  id: "job_linear_demo",
  title: "AI productivity landing page escrow",
  buyer: "Northstar Ops Ltd",
  freelancer: "Ralio Wallet Savings Account",
  amount: 1,
  currency: "GBP",
  ralioAgentId: "5ed9c138-b3dd-44bc-87fd-49b9790f80e3",
  sourceAccountLabel: "/v0/bank/accounts/ralio-49a110af-001",
  destinationAccountLabel: "/v0/bank/accounts/ralio-49a110af-002",
  status: "ready_for_review",
  fulfillmentCriteria:
    "Transfer £1 from /v0/bank/accounts/ralio-49a110af-001 to /v0/bank/accounts/ralio-49a110af-002 only if the work at https://linear.app satisfies this job: create a polished B2B SaaS marketing website for an AI-era productivity tool. The site must load on the public domain, include a strong hero section, product navigation, pricing link, customer or social-proof section, contact or sales CTA, docs or resources link, clear sign-up path, polished visual design, responsive desktop and mobile layouts, and no placeholder copy. Freelancer action: click Request Review. Do not accept extra URLs or evidence.",
};

export const integrationFacts = [
  {
    label: "Anchor",
    value: "perform-web-task",
    detail: "browser inspection, screenshots, logs, recording",
  },
  {
    label: "Paygent",
    value: "review engine",
    detail: "criteria parsing, evidence scoring, payout decision",
  },
  {
    label: "Ralio",
    value: "chat + guardrails",
    detail: "internal transfer, spend limits, audit trail",
  },
];
