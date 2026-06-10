import type { IntegrationHealth } from "@/lib/types";

export type PaygentConfig = {
  anchorApiKey: string;
  ralioClientId: string;
  ralioPrivateKeyPath: string;
  ralioAgentId?: string;
  ralioBaseUrl?: string;
};

export function getIntegrationHealth(env: NodeJS.ProcessEnv): IntegrationHealth {
  const requiredEnv = [
    ["ANCHOR_API_KEY", env.ANCHOR_API_KEY, "anchor_live_or_test_key"],
    [
      "RALIO_CLIENT_ID",
      env.RALIO_CLIENT_ID,
      "cb_from_ralio_console_credential_binding",
    ],
    [
      "RALIO_PRIVATE_KEY_PATH",
      env.RALIO_PRIVATE_KEY_PATH,
      "/absolute/path/to/ralio-key.pem",
    ],
  ] satisfies Array<[string, string | undefined, string]>;
  const missing = requiredEnv
    .filter(([, value, placeholder]) => !value || value === placeholder)
    .map(([key]) => key);

  return {
    anchorConfigured: !missing.includes("ANCHOR_API_KEY"),
    ralioConfigured: !missing.some((key) => key.startsWith("RALIO_")),
    missing,
  };
}

export function getPaygentConfig(env: NodeJS.ProcessEnv): PaygentConfig {
  const health = getIntegrationHealth(env);

  if (health.missing.length > 0) {
    throw new Error(
      `Missing Paygent integration configuration: ${health.missing.join(", ")}`,
    );
  }

  return {
    anchorApiKey: env.ANCHOR_API_KEY ?? "",
    ralioClientId: env.RALIO_CLIENT_ID ?? "",
    ralioPrivateKeyPath: env.RALIO_PRIVATE_KEY_PATH ?? "",
    ralioAgentId: env.RALIO_AGENT_ID || undefined,
    ralioBaseUrl: env.RALIO_BASE_URL,
  };
}
