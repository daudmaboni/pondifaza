import { NextResponse, type NextRequest } from "next/server";
import { currentUser } from "@/lib/auth";
import { fixturesByDate } from "@/lib/football";

// Admin-only fixture search for "Post mkeka". Returns only matches that have
// not started yet, because a pick must be posted before kickoff.
export async function GET(req: NextRequest) {
  const user = await currentUser();
  if (!user?.isAdmin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const date = req.nextUrl.searchParams.get("date") ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NextResponse.json({ error: "Bad date" }, { status: 400 });
  try {
    const now = Date.now();
    const list = (await fixturesByDate(date)).filter((f) => new Date(f.kickoffAt).getTime() > now && f.status === "NS");
    return NextResponse.json({ fixtures: list });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Failed" }, { status: 502 });
  }
}
