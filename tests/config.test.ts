import { describe, expect, it } from "vitest";

import { getIntegrationHealth } from "@/lib/server/config";

describe("integration config", () => {
  it("treats .env.example placeholder values as missing", () => {
    const health = getIntegrationHealth({
      ANCHOR_API_KEY: "anchor_live_or_test_key",
      RALIO_CLIENT_ID: "cb_from_ralio_console_credential_binding",
      RALIO_PRIVATE_KEY_PATH: "/absolute/path/to/ralio-key.pem",
    });

    expect(health.anchorConfigured).toBe(false);
    expect(health.ralioConfigured).toBe(false);
    expect(health.missing).toEqual([
      "ANCHOR_API_KEY",
      "RALIO_CLIENT_ID",
      "RALIO_PRIVATE_KEY_PATH",
    ]);
  });
});
