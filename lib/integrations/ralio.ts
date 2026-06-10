import { RalioClient } from "@ralioco/sdk";
import type { ChatReply, RalioClientOptions, Transaction } from "@ralioco/sdk";
import { randomUUID } from "node:crypto";

import type {
  AnchorEvidence,
  PaygentJob,
  PayoutDecision,
  RalioPaymentResult,
} from "@/lib/types";

type RalioClientLike = {
  chat: {
    send(params: {
      agentId?: string;
      message: string;
      conversationId?: string;
    }): Promise<ChatReply>;
  };
  transactions: {
    list(params?: {
      agentId?: string;
      limit?: number;
    }): Promise<Transaction[]>;
  };
  close(): void;
};

type RalioPaymentClientOptions = {
  clientId: string;
  privateKeyPath: string;
  agentId?: string;
  baseUrl?: string;
  timeoutMs?: number;
  createClient?: (options: RalioClientOptions) => Promise<RalioClientLike>;
};

type PayInput = {
  job: PaygentJob;
  evidence: AnchorEvidence;
  decision: PayoutDecision;
};

export class RalioPaymentClient {
  private readonly options: RalioPaymentClientOptions;
  private readonly createClient: (
    options: RalioClientOptions,
  ) => Promise<RalioClientLike>;

  constructor(options: RalioPaymentClientOptions) {
    if (!options.clientId) {
      throw new Error("RALIO_CLIENT_ID is required to execute payment.");
    }

    if (!options.privateKeyPath) {
      throw new Error("RALIO_PRIVATE_KEY_PATH is required to execute payment.");
    }

    this.options = options;
    this.createClient =
      options.createClient ??
      ((clientOptions) =>
        RalioClient.create(clientOptions) as Promise<RalioClientLike>);
  }

  async pay({ decision }: PayInput): Promise<RalioPaymentResult> {
    if (decision.status !== "approved" || !decision.ralioMessage) {
      throw new Error("Ralio payment requires an approved Paygent decision.");
    }

    const client = await this.createClient({
      clientId: this.options.clientId,
      privateKeyPath: this.options.privateKeyPath,
      baseUrl: this.options.baseUrl,
      timeoutMs: this.options.timeoutMs ?? 45_000,
    });

    try {
      const agentId = this.options.agentId;
      const reply = await client.chat.send({
        agentId,
        message: decision.ralioMessage,
        conversationId: randomUUID(),
      });
      const transactions = await client.transactions.list({
        agentId,
        limit: 5,
      });

      return {
        mode: "live",
        conversationId: reply.conversationId,
        reply: reply.reply,
        transactions: transactions.map((transaction) => ({
          id: transaction.id,
          amount: transaction.amount,
          currency: transaction.currency,
          status: transaction.status,
          date: transaction.date,
          creditor: transaction.creditor,
          debtor: transaction.debtor,
          reference: transaction.reference,
          paymentIntentId: transaction.paymentIntentId,
        })),
      };
    } finally {
      client.close();
    }
  }
}
