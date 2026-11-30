import { NextResponse, type NextRequest } from "next/server";
import { runSettlement } from "@/lib/engine";

/**
 * Called every 10–15 minutes by a scheduler (cron-job.org, Supabase cron or
 * Vercel Cron on a paid plan) with `Authorization: Bearer <CRON_SECRET>`.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const result = await runSettlement();
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    console.error("settlement failed", e);
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : "Failed" }, { status: 500 });
  }
}
