import { requireValue, upsertLocalEnv } from "./env-file";

const existingApiKey = requireValue(
  "ANCHOR_API_KEY",
  process.env.ANCHOR_API_KEY ?? process.argv[2],
);
const projectId = requireValue(
  "ANCHOR_PROJECT_ID",
  process.env.ANCHOR_PROJECT_ID ?? process.argv[3],
);
const keyName = process.env.ANCHOR_KEY_NAME ?? process.argv[4] ?? "paygent-live-review";

const response = await fetch(
  `https://api.anchorbrowser.io/v1/projects/${projectId}/api-keys`,
  {
    method: "POST",
    headers: {
      "anchor-api-key": existingApiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      name: keyName,
      is_default: false,
    }),
  },
);

if (!response.ok) {
  throw new Error(`Anchor API key creation failed: ${response.status} ${await response.text()}`);
}

const payload = (await response.json()) as { apikey?: string; id?: string; name?: string };
const apiKey = requireValue("Anchor response apikey", payload.apikey);

await upsertLocalEnv({
  ANCHOR_API_KEY: apiKey,
});

console.log("Anchor API key written to .env.local.");
console.log(`Key id: ${payload.id ?? "unknown"}`);
console.log(`Name: ${payload.name ?? keyName}`);
console.log("The full key is only returned once by Anchor and is now in .env.local.");
