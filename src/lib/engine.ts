import "server-only";
import { getStore } from "./store";
import { fixturesByIds } from "./football";
import { decideFixture, settleSelection } from "./settle";

/**
 * The results engine. Run every 10–15 minutes (cron) or from the admin panel.
 * It only asks the API about matches that kicked off at least 100 minutes ago,
 * because a football match can't be finished earlier. Safe to run twice:
 * settled picks are skipped, so nothing is counted double.
 */
export async function runSettlement(now = new Date()) {
  const store = getStore();
  const cutoff = new Date(now.getTime() - 100 * 60_000).toISOString();
  const pending = await store.listPendingPicks(cutoff);
  if (pending.length === 0) return { checked: 0, settled: 0, flagged: 0 };

  const byFixture = new Map<number, typeof pending>();
  for (const p of pending) byFixture.set(p.fixtureId, [...(byFixture.get(p.fixtureId) ?? []), p]);

  const fixtures = await fixturesByIds([...byFixture.keys()]);
  const touchedSlips = new Set<string>();
  let settled = 0;
  let flagged = 0;

  for (const f of fixtures) {
    for (const p of byFixture.get(f.id) ?? []) {
      const d = decideFixture(f.status, f.homeGoals, f.awayGoals, p.kickoffAt, now);
      if (d.kind === "settle") {
        const state = settleSelection(p.selection, d.home, d.away);
        await store.setPickResult(p.id, { state, homeGoals: d.home, awayGoals: d.away });
        await store.audit({ actorId: null, action: "pick.settled", entity: "pick", entityId: p.id, after: { state, score: `${d.home}-${d.away}`, status: f.status } });
        touchedSlips.add(p.slipId);
        settled++;
      } else if (d.kind === "review" && p.reviewReason !== d.reason) {
        await store.flagPick(p.id, d.reason);
        flagged++;
      }
    }
  }

  for (const id of touchedSlips) await store.recomputeSlip(id);
  return { checked: byFixture.size, settled, flagged };
}
