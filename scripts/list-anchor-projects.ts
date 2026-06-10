import { requireValue } from "./env-file";

const apiKey = requireValue(
  "ANCHOR_API_KEY",
  process.env.ANCHOR_API_KEY ?? process.argv[2],
);

const response = await fetch("https://api.anchorbrowser.io/v1/projects", {
  headers: {
    "anchor-api-key": apiKey,
  },
});

if (!response.ok) {
  throw new Error(`Anchor projects request failed: ${response.status} ${await response.text()}`);
}

console.log(JSON.stringify(await response.json(), null, 2));
