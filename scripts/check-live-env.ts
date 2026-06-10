import { getIntegrationHealth } from "@/lib/server/config";

const health = getIntegrationHealth(process.env);

console.log(JSON.stringify(health, null, 2));

if (health.missing.length > 0) {
  process.exitCode = 1;
}
