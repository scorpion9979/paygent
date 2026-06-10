import { NextResponse } from "next/server";

import { getIntegrationHealth } from "@/lib/server/config";

export const runtime = "nodejs";

export function GET() {
  return NextResponse.json(getIntegrationHealth(process.env));
}
