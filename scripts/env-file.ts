import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { mkdir } from "node:fs/promises";

const ENV_FILE = resolve(process.cwd(), ".env.local");

export async function readLocalEnv(): Promise<Map<string, string>> {
  const values = new Map<string, string>();

  try {
    const file = await readFile(ENV_FILE, "utf8");

    for (const line of file.split("\n")) {
      const trimmed = line.trim();

      if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) {
        continue;
      }

      const [key, ...rest] = trimmed.split("=");
      values.set(key, rest.join("="));
    }
  } catch {
    return values;
  }

  return values;
}

export async function upsertLocalEnv(updates: Record<string, string>) {
  const values = await readLocalEnv();

  for (const [key, value] of Object.entries(updates)) {
    values.set(key, value);
  }

  const lines = [
    "# Paygent live integration config",
    "# This file is ignored by git.",
    ...Array.from(values.entries()).map(([key, value]) => `${key}=${value}`),
    "",
  ];

  await mkdir(dirname(ENV_FILE), { recursive: true });
  await writeFile(ENV_FILE, lines.join("\n"));
}

export function requireValue(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`${name} is required.`);
  }

  return value;
}
