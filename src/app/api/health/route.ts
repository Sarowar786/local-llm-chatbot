import { NextResponse } from "next/server";
import { checkLlamaHealth } from "@/lib/llama";

export const dynamic = "force-dynamic";

export async function GET() {
  const status = await checkLlamaHealth();
  return NextResponse.json(status, { status: 200 });
}
