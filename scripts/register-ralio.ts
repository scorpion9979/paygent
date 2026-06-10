import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";

import { register } from "@ralioco/sdk";

import { requireValue, upsertLocalEnv } from "./env-file";

const ticket = requireValue(
  "RALIO_REG_TICKET",
  process.env.RALIO_REG_TICKET ?? process.argv[2],
);
const agentId = process.env.RALIO_AGENT_ID ?? process.argv[3];
const envPrivateKeyPath =
  process.env.RALIO_PRIVATE_KEY_PATH &&
  process.env.RALIO_PRIVATE_KEY_PATH !== "/absolute/path/to/ralio-key.pem"
    ? process.env.RALIO_PRIVATE_KEY_PATH
    : undefined;
const privateKeyPath = resolve(
  process.cwd(),
  envPrivateKeyPath ?? ".secrets/ralio-paygent-key.pem",
);

await mkdir(resolve(process.cwd(), ".secrets"), { recursive: true });

console.log("Registering Ralio credential binding. Waiting for console approval if required...");

const binding = await register({
  ticket,
  privateKeyPath,
  requestedScopes: ["agents:execute", "transactions:read"],
});

await upsertLocalEnv({
  RALIO_CLIENT_ID: binding.clientId,
  RALIO_PRIVATE_KEY_PATH: privateKeyPath,
  ...(agentId ? { RALIO_AGENT_ID: agentId } : {}),
});

console.log("Ralio env written to .env.local:");
console.log(`RALIO_CLIENT_ID=${binding.clientId}`);
console.log(`RALIO_PRIVATE_KEY_PATH=${privateKeyPath}`);
if (agentId) {
  console.log(`RALIO_AGENT_ID=${agentId}`);
} else {
  console.log("RALIO_AGENT_ID not set; the Ralio SDK will resolve the bound agent.");
}
