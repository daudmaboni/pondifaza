"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { publishSlip } from "@/app/actions/admin";
import type { Fixture } from "@/lib/types";
import { PRESETS, type OddsBook } from "@/lib/presets";
import { selectionLabel } from "@/lib/format";
import { inputCls } from "../ui";

/** book: odds from the API ("loading" while fetching, null = none). auto: odds box still holds the API price. */
type Draft = { fixture: Fixture; preset: string; odds: string; book: OddsBook | null | "loading" | "error"; auto: boolean };

const priceFor = (book: Draft["book"], preset: string) =>
  book && typeof book === "object" && book.odds[preset] ? book.odds[preset].toFixed(2) : "";

export function SlipBuilder({ dates }: { dates: { value: string; label: string }[] }) {
  const [date, setDate] = useState(dates[0].value);
  const [tier, setTier] = useState<"free" | "vip">("free");
  const [query, setQuery] = useState("");
  const [fixtures, setFixtures] = useState<Fixture[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [picks, setPicks] = useState<Draft[]>([]);
  const [removed, setRemoved] = useState<{ draft: Draft; index: number } | null>(null);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let alive = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset the list while the new date loads
    setFixtures(null);
    setLoadError(null);
    fetch(`/api/admin/fixtures?date=${date}`)
      .then(async (r) => (r.ok ? r.json() : Promise.reject(new Error((await r.json()).error))))
      .then((d) => alive && setFixtures(d.fixtures))
      .catch((e) => alive && setLoadError(e.message));
    return () => { alive = false; };
  }, [date]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const chosen = new Set(picks.map((p) => p.fixture.id));
    return (fixtures ?? [])
      .filter((f) => !chosen.has(f.id))
      .filter((f) => !q || `${f.home} ${f.away} ${f.league} ${f.country}`.toLowerCase().includes(q))
      .slice(0, 40);
  }, [fixtures, query, picks]);

  const total = picks.reduce((a, p) => a * (Number(p.odds) || 1), 1);
  const valid = picks.length > 0 && picks.every((p) => Number(p.odds) > 1 && Number(p.odds) < 100);

  function update(id: number, fn: (d: Draft) => Draft) {
    setPicks((all) => all.map((d) => (d.fixture.id === id ? fn(d) : d)));
  }

  function add(f: Fixture) {
    setPicks((all) => [...all, { fixture: f, preset: "1x2:home", odds: "", book: "loading", auto: true }]);
    fetch(`/api/admin/odds?fixture=${f.id}`)
      .then(async (r) => (r.ok ? r.json() : Promise.reject(new Error((await r.json()).error))))
      .then((d: { book: OddsBook | null }) =>
        update(f.id, (x) => ({ ...x, book: d.book, odds: x.auto ? priceFor(d.book, x.preset) : x.odds })))
      .catch(() => update(f.id, (x) => ({ ...x, book: "error" })));
  }

  function remove(i: number) {
    setRemoved({ draft: picks[i], index: i });
    setPicks(picks.filter((_, j) => j !== i));
    if (undoTimer.current) clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setRemoved(null), 6000);
  }
  function undo() {
    if (!removed) return;
    const next = [...picks];
    next.splice(removed.index, 0, removed.draft);
    setPicks(next);
    setRemoved(null);
  }

  function publish() {
    setResult(null);
    start(async () => {
      const payload = {
        date, tier,
        picks: picks.map((p) => ({
          fixtureId: p.fixture.id, league: `${p.fixture.country} · ${p.fixture.league}`,
          home: p.fixture.home, away: p.fixture.away, kickoffAt: p.fixture.kickoffAt,
          selection: PRESETS.find((x) => x.key === p.preset)!.sel, odds: Math.round(Number(p.odds) * 100) / 100,
        })),
      };
      const r = await publishSlip(JSON.stringify(payload));
      if (r.ok) { setPicks([]); setResult({ ok: true, text: "Mkeka umewekwa ✓ Unaonekana kwenye site sasa." }); }
      else setResult({ ok: false, text: r.error });
    });
  }

  const time = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Dar_es_Salaam" });

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-wrap gap-2">
        <Seg value={date} onChange={setDate} options={dates} />
        <Seg value={tier} onChange={(v) => setTier(v as "free" | "vip")} options={[{ value: "free", label: "Bure" }, { value: "vip", label: "VIP" }]} />
      </section>

      <section className={`rounded-[24px] p-5 ${tier === "vip" ? "forest" : "card"}`}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-xl">Mkeka {tier === "vip" ? "wa VIP" : "wa bure"}</h2>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${tier === "vip" ? "bg-gem-soft text-gem" : "bg-ground text-ink-2"}`}>{picks.length} mechi</span>
        </div>
        {picks.length === 0 && <p className={`text-sm ${tier === "vip" ? "text-vsub" : "text-muted"}`}>Chagua mechi kutoka orodha hapa chini.</p>}
        <ul className="flex flex-col gap-2">
          {picks.map((p, i) => (
            <li key={p.fixture.id} className="flex flex-wrap items-center gap-2 rounded-2xl bg-ground p-3 text-ink">
              <span className="min-w-[160px] flex-1 text-sm">
                <strong>{p.fixture.home} vs {p.fixture.away}</strong>
                <span className="block text-xs text-muted">{p.fixture.league} · {time(p.fixture.kickoffAt)}</span>
                <OddsHint d={p} />
              </span>
              <label className="sr-only" htmlFor={`m${i}`}>Soko</label>
              <select id={`m${i}`} value={p.preset} onChange={(e) => {
                const preset = e.target.value;
                update(p.fixture.id, (x) => {
                  // Keep a number the admin typed; otherwise show the API price for the new market.
                  const api = priceFor(x.book, preset);
                  return x.auto || !x.odds ? { ...x, preset, odds: api, auto: true } : { ...x, preset };
                });
              }}
                className="h-11 rounded-full border-[1.5px] border-[#C9D2CC] bg-card px-3 text-sm font-semibold outline-pitch">
                {PRESETS.map((o) => <option key={o.key} value={o.key}>{selectionLabel(o.sel, p.fixture.home, p.fixture.away)}</option>)}
              </select>
              <label className="sr-only" htmlFor={`o${i}`}>Odds</label>
              <input id={`o${i}`} inputMode="decimal" placeholder={p.book === "loading" ? "…" : "Odds"} value={p.odds}
                onChange={(e) => { const odds = e.target.value.replace(",", "."); update(p.fixture.id, (x) => ({ ...x, odds, auto: false })); }}
                className={`h-11 w-20 rounded-full border-[1.5px] bg-card px-2 text-center font-semibold tabular-nums outline-pitch ${p.odds && !(Number(p.odds) > 1) ? "border-danger" : "border-[#C9D2CC]"}`} />
              <button onClick={() => remove(i)} className="press h-11 rounded-full px-3 text-sm font-semibold text-danger">Ondoa</button>
            </li>
          ))}
        </ul>
        {picks.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className={`text-sm ${tier === "vip" ? "text-vsub" : "text-ink-2"}`}>Odds jumla <strong className={`font-display text-[28px] tabular-nums ${tier === "vip" ? "text-gem" : "text-ink"}`}>{total.toFixed(2)}</strong></p>
            <button disabled={!valid || pending} onClick={publish} className={`press h-12 rounded-full px-6 font-semibold ${tier === "vip" ? "btn-gold" : "bg-accent text-white"}`}>
              {pending ? "Inaweka…" : `Weka mkeka wa ${tier === "vip" ? "VIP" : "bure"}`}
            </button>
          </div>
        )}
        {result && <p aria-live="polite" className={`mt-3 rounded-xl px-3 py-2 text-sm font-semibold ${result.ok ? "bg-won-soft text-won" : "bg-lost-soft text-lost"}`}>{result.text}</p>}
        <p className={`mt-3 text-xs ${tier === "vip" ? "text-vsub" : "text-muted"}`}>Ukishaweka, pick haiwezi kubadilishwa mechi ikianza. Tumia line za nusu tu (1.5, 2.5).</p>
      </section>

      <section className="card p-5">
        <label htmlFor="q" className="mb-2 block font-display text-xl">Tafuta mechi</label>
        <input id="q" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Timu, ligi au nchi…"
          className={`${inputCls} mb-3`} />
        {loadError && <p className="text-sm font-semibold text-lost">Imeshindikana kupata mechi: {loadError}</p>}
        {!fixtures && !loadError && <div className="flex flex-col gap-2">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-14" />)}</div>}
        {fixtures && shown.length === 0 && (
          <div className="text-sm text-ink-2">
            Hakuna mechi {query ? <>ya &ldquo;<strong>{query}</strong>&rdquo;</> : ""} ambayo bado haijaanza.{" "}
            {query && <button onClick={() => setQuery("")} className="font-semibold text-pitch underline">Futa utafutaji</button>}
            {dates.length > 1 && date === dates[0].value && <> · <button onClick={() => setDate(dates[1].value)} className="font-semibold text-pitch underline">Angalia kesho</button></>}
          </div>
        )}
        <ul className="flex flex-col divide-y divide-line">
          {shown.map((f) => (
            <li key={f.id}>
              <button onClick={() => add(f)}
                className="press flex w-full items-center gap-3 py-2.5 text-left">
                <span className="w-12 text-sm font-semibold tabular-nums text-ink">{time(f.kickoffAt)}</span>
                <span className="flex-1 text-sm"><strong>{f.home} vs {f.away}</strong><span className="block text-xs text-muted">{f.country} · {f.league}</span></span>
                <span className="rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-white">+ Ongeza</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {removed && (
        <div role="status" className="reveal fixed inset-x-3 bottom-4 z-40 mx-auto flex max-w-md items-center justify-between rounded-full bg-ink px-5 py-3 text-sm text-white shadow-lg">
          <span>Umeondoa {removed.draft.fixture.home} vs {removed.draft.fixture.away}</span>
          <button onClick={undo} className="press tap font-semibold text-gem">Rudisha</button>
        </div>
      )}
    </div>
  );
}

function OddsHint({ d }: { d: Draft }) {
  if (d.book === "loading") return <span className="block text-xs text-muted">Inatafuta odds…</span>;
  if (d.book === "error") return <span className="block text-xs font-semibold text-lost">Odds hazikupatikana — andika mwenyewe</span>;
  if (!d.book) return <span className="block text-xs font-semibold text-ink-2">Hakuna odds za mechi hii — andika mwenyewe</span>;
  if (!d.auto) return <span className="block text-xs text-muted">Odds umeandika mwenyewe{priceFor(d.book, d.preset) ? ` · ${d.book.bookmaker}: ${priceFor(d.book, d.preset)}` : ""}</span>;
  if (!d.odds) return <span className="block text-xs font-semibold text-ink-2">{d.book.bookmaker} haina soko hili — andika mwenyewe</span>;
  return <span className="block text-xs text-won">Odds za {d.book.bookmaker} ✓</span>;
}

function Seg({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <div className="glass-track flex rounded-full p-1">
      {options.map((o) => (
        <button key={o.value} onClick={() => onChange(o.value)} aria-pressed={o.value === value}
          className={`press min-h-10 rounded-full px-4 text-sm font-semibold transition-colors ${o.value === value ? "glass-lens text-ink" : "text-muted hover:text-ink"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
