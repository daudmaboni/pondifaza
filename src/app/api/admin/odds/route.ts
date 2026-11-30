import { NextResponse, type NextRequest } from "next/server";
import { currentUser } from "@/lib/auth";
import { oddsForFixture } from "@/lib/odds";

// Admin-only: pre-match odds for one fixture, used to autofill "Post mkeka".
// Returns { book: null } when no bookmaker prices this match.
export async function GET(req: NextRequest) {
  const user = await currentUser();
  if (!user?.isAdmin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = Number(req.nextUrl.searchParams.get("fixture"));
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "Bad fixture" }, { status: 400 });
  try {
    return NextResponse.json({ book: await oddsForFixture(id) });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Failed" }, { status: 502 });
  }
}
