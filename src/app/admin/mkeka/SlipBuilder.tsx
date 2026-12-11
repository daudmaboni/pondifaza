"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { publishSlip } from "@/app/actions/admin";
import type { Fixture } from "@/lib/types";
import { PRESETS, type OddsBook } from "@/lib/presets";
import { inputCls } from "../ui";
import { MarketPicker } from "./MarketPicker";
import { useLang } from "@/components/LangProvider";
import { adminDict, type AdminDict } from "@/lib/i18n-admin";

/** book: odds from the API ("loading" while fetching, null = none). auto: odds box still holds the API price. */
type Draft = { fixture: Fixture; preset: string; odds: string; book: OddsBook | null | "loading" | "error"; auto: boolean };

const priceFor = (book: Draft["book"], preset: string) =>
  book && typeof book === "object" && book.odds[preset] ? book.odds[preset].toFixed(2) : "";

export function SlipBuilder({ dates }: { dates: { value: string; label: string }[] }) {
  const [date, setDate] = useState(dates[0].value);
  const [tier, setTier] = useState<"free" | "vip">("free");
  const [notifyVip, setNotifyVip] = useState(true);
  const [query, setQuery] = useState("");
  const [fixtures, setFixtures] = useState<Fixture[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [picks, setPicks] = useState<Draft[]>([]);
  const [removed, setRemoved] = useState<{ draft: Draft; index: number } | null>(null);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const a = adminDict[useLang()].post;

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
    let preset = "1x2:home";
    try { const last = localStorage.getItem("pf:lastMarket"); if (last && PRESETS.some((x) => x.key === last)) preset = last; } catch {}
    setPicks((all) => [...all, { fixture: f, preset, odds: "", book: "loading", auto: true }]);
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
      const r = await publishSlip(JSON.stringify(payload), tier === "vip" && notifyVip);
      if (r.ok) {
        setPicks([]);
        let text = a.published;
        if (r.smsFailed && !r.smsSent) text += ` ${a.smsFailed}`;
        else if (r.smsSent !== undefined) text += ` ${r.smsSent ? a.smsSent(r.smsSent) : a.smsNone}`;
        setResult({ ok: true, text });
      }
      else setResult({ ok: false, text: r.error });
    });
  }

  const time = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Dar_es_Salaam" });

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-wrap gap-2">
        <Seg value={date} onChange={setDate} options={dates} />
        <Seg value={tier} onChange={(v) => setTier(v as "free" | "vip")} options={[{ value: "free", label: a.free }, { value: "vip", label: "VIP" }]} />
      </section>

      <section className={`rounded-[24px] p-5 ${tier === "vip" ? "forest" : "card"}`}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-xl">{a.slipTitle(tier === "vip")}</h2>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${tier === "vip" ? "bg-gem-soft text-gem" : "bg-ground text-ink-2"}`}>{a.matches(picks.length)}</span>
        </div>
        {picks.length === 0 && <p className={`text-sm ${tier === "vip" ? "text-vsub" : "text-muted"}`}>{a.chooseBelow}</p>}
        <ul className="flex flex-col gap-2">
          {picks.map((p, i) => (
            <li key={p.fixture.id} className="flex flex-wrap items-center gap-2 rounded-2xl bg-ground p-3 text-ink">
              <span className="min-w-[160px] flex-1 text-sm">
                <strong>{p.fixture.home} vs {p.fixture.away}</strong>
                <span className="block text-xs text-muted">{p.fixture.league} · {time(p.fixture.kickoffAt)}</span>
                <OddsHint d={p} a={a} />
              </span>
              <label className="sr-only" htmlFor={`m${i}`}>{a.market}</label>
              <MarketPicker id={`m${i}`} fixture={p.fixture} value={p.preset} book={p.book} onChange={(preset) => {
                try { localStorage.setItem("pf:lastMarket", preset); } catch {}
                update(p.fixture.id, (x) => {
                  // Keep a number the admin typed; otherwise show the API price for the new market.
                  const api = priceFor(x.book, preset);
                  return x.auto || !x.odds ? { ...x, preset, odds: api, auto: true } : { ...x, preset };
                });
              }} />
              <label className="sr-only" htmlFor={`o${i}`}>Odds</label>
              <input id={`o${i}`} inputMode="decimal" placeholder={p.book === "loading" ? "…" : "Odds"} value={p.odds}
                onChange={(e) => { const odds = e.target.value.replace(",", "."); update(p.fixture.id, (x) => ({ ...x, odds, auto: false })); }}
                className={`h-11 w-20 rounded-full border-[1.5px] bg-card px-2 text-center font-semibold tabular-nums outline-pitch ${p.odds && !(Number(p.odds) > 1) ? "border-danger" : "border-line-strong"}`} />
              <button onClick={() => remove(i)} className="press h-11 rounded-full px-3 text-sm font-semibold text-danger">{a.remove}</button>
            </li>
          ))}
        </ul>
        {picks.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className={`text-sm ${tier === "vip" ? "text-vsub" : "text-ink-2"}`}>{a.totalOdds} <strong className={`font-display text-[28px] tabular-nums ${tier === "vip" ? "text-gem" : "text-ink"}`}>{total.toFixed(2)}</strong></p>
            <button disabled={!valid || pending} onClick={publish} className={`press h-12 rounded-full px-6 font-semibold ${tier === "vip" ? "btn-gold" : "bg-accent text-on-accent"}`}>
              {pending ? a.publishing : a.publish(tier === "vip")}
            </button>
          </div>
        )}
        {tier === "vip" && picks.length > 0 && (
          <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-2xl bg-black/15 px-4 py-3">
            <input type="checkbox" checked={notifyVip} onChange={(e) => setNotifyVip(e.target.checked)} className="mt-0.5 size-5 accent-gem" />
            <span>
              <span className="block text-sm font-semibold">{a.notifyVip}</span>
              <span className="block text-xs text-vsub">{a.notifyVipHint}</span>
            </span>
          </label>
        )}
        {result && <p aria-live="polite" className={`mt-3 rounded-xl px-3 py-2 text-sm font-semibold ${result.ok ? "bg-won-soft text-won" : "bg-lost-soft text-lost"}`}>{result.text}</p>}
        <p className={`mt-3 text-xs ${tier === "vip" ? "text-vsub" : "text-muted"}`}>{a.rules}</p>
      </section>

      <section className="card p-5">
        <label htmlFor="q" className="mb-2 block font-display text-xl">{a.search}</label>
        <input id="q" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={a.searchPlaceholder}
          className={`${inputCls} mb-3`} />
        {loadError && <p className="text-sm font-semibold text-lost">{a.loadFailed(loadError)}</p>}
        {!fixtures && !loadError && <div className="flex flex-col gap-2">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-14" />)}</div>}
        {fixtures && shown.length === 0 && (
          <div className="text-sm text-ink-2">
            {a.noneA}{query ? a.noneQuery(query) : ""}{a.noneB}{" "}
            {query && <button onClick={() => setQuery("")} className="font-semibold text-pitch underline">{a.clearSearch}</button>}
            {dates.length > 1 && date === dates[0].value && <> · <button onClick={() => setDate(dates[1].value)} className="font-semibold text-pitch underline">{a.seeTomorrow}</button></>}
          </div>
        )}
        <ul className="flex flex-col divide-y divide-line">
          {shown.map((f) => (
            <li key={f.id}>
              <button onClick={() => add(f)}
                className="press flex w-full items-center gap-3 py-2.5 text-left">
                <span className="w-12 text-sm font-semibold tabular-nums text-ink">{time(f.kickoffAt)}</span>
                <span className="flex-1 text-sm"><strong>{f.home} vs {f.away}</strong><span className="block text-xs text-muted">{f.country} · {f.league}</span></span>
                <span className="rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-on-accent">{a.add}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {removed && (
        <div role="status" className="reveal fixed inset-x-3 bottom-4 z-40 mx-auto flex max-w-md items-center justify-between rounded-full bg-field-deep px-5 py-3 text-sm text-white shadow-lg">
          <span>{a.removed(`${removed.draft.fixture.home} vs ${removed.draft.fixture.away}`)}</span>
          <button onClick={undo} className="press tap font-semibold text-gem">{a.undo}</button>
        </div>
      )}
    </div>
  );
}

function OddsHint({ d, a }: { d: Draft; a: AdminDict["post"] }) {
  if (d.book === "loading") return <span className="block text-xs text-muted">{a.oddsLoading}</span>;
  if (d.book === "error") return <span className="block text-xs font-semibold text-lost">{a.oddsError}</span>;
  if (!d.book) return <span className="block text-xs font-semibold text-ink-2">{a.oddsNone}</span>;
  if (!d.auto) return <span className="block text-xs text-muted">{a.oddsTyped}{priceFor(d.book, d.preset) ? ` · ${d.book.bookmaker}: ${priceFor(d.book, d.preset)}` : ""}</span>;
  if (!d.odds) return <span className="block text-xs font-semibold text-ink-2">{a.oddsNoMarket(d.book.bookmaker)}</span>;
  return <span className="block text-xs text-won">{a.oddsFrom(d.book.bookmaker)}</span>;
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
