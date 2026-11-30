"use client";

import { useEffect, useRef, useState } from "react";
import { PRESETS, type OddsBook } from "@/lib/presets";
import { selectionLabel } from "@/lib/format";
import type { Fixture } from "@/lib/types";

type Cell = { key: string; label: string } | null;
type Group = { title: string; cols: number; rows: { head?: string; cells: Cell[] }[] };

function groups(home: string, away: string): Group[] {
  const c = (key: string, label: string): Cell => ({ key, label });
  return [
    { title: "Matokeo (1X2)", cols: 3, rows: [{ cells: [c("1x2:home", `1 · ${home}`), c("1x2:draw", "X · Sare"), c("1x2:away", `2 · ${away}`)] }] },
    { title: "Double chance", cols: 3, rows: [{ cells: [c("dc:1X", "1X"), c("dc:X2", "X2"), c("dc:12", "12")] }] },
    {
      title: "Magoli ya mechi", cols: 4, rows: [
        { head: "Zaidi ya", cells: [0.5, 1.5, 2.5, 3.5].map((l) => c(`ou:over:${l}`, String(l))) },
        { head: "Chini ya", cells: [null, ...[1.5, 2.5, 3.5].map((l) => c(`ou:under:${l}`, String(l)))] },
      ],
    },
    { title: "Timu zote kufunga (GG)", cols: 2, rows: [{ cells: [c("btts:yes", "Ndiyo"), c("btts:no", "Hapana")] }] },
    { title: "Draw no bet", cols: 2, rows: [{ cells: [c("dnb:home", home), c("dnb:away", away)] }] },
    {
      title: "Magoli ya timu (zaidi ya)", cols: 2, rows: [
        { head: home, cells: [0.5, 1.5].map((l) => c(`team_ou:home:${l}`, String(l))) },
        { head: away, cells: [0.5, 1.5].map((l) => c(`team_ou:away:${l}`, String(l))) },
      ],
    },
  ];
}

/** Hint at the 1X2 shape for the 1X/X2/12 tiles so they read at a glance. */
const dcHint: Record<string, string> = { "dc:1X": "nyumbani au sare", "dc:X2": "ugenini au sare", "dc:12": "hakuna sare" };

export function MarketPicker({ fixture, value, book, onChange, id }: {
  fixture: Fixture; value: string; book: OddsBook | null | "loading" | "error"; onChange: (key: string) => void; id: string;
}) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const odds = book && typeof book === "object" ? book.odds : null;
  const current = PRESETS.find((p) => p.key === value)!;

  function close() {
    setClosing(true);
    setTimeout(() => { setOpen(false); setClosing(false); trigger.current?.focus(); }, 180);
  }
  function choose(key: string) { onChange(key); close(); }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/immutability -- lock page scroll while the sheet is open
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open]);

  return (
    <>
      <button ref={trigger} id={id} type="button" onClick={() => setOpen(true)} aria-haspopup="dialog"
        className="press flex h-11 max-w-full items-center gap-2 rounded-full border-[1.5px] border-[#C9D2CC] bg-card pl-4 pr-3 text-sm font-semibold">
        <span className="truncate">{selectionLabel(current.sel, fixture.home, fixture.away)}</span>
        <svg width="14" height="14" viewBox="0 0 20 20" aria-hidden className="shrink-0 text-muted"><path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label="Chagua soko">
          <div onClick={close} className={`absolute inset-0 bg-black/40 ${closing ? "mp-fade-out" : "mp-fade-in"}`} />
          <div className={`relative flex max-h-[88vh] w-full max-w-lg flex-col rounded-t-[28px] bg-card shadow-2xl sm:rounded-[28px] ${closing ? "mp-sheet-out" : "mp-sheet-in"}`}>
            <header className="flex items-start justify-between gap-3 border-b border-line px-5 pb-3 pt-5">
              <div>
                <h3 className="font-display text-lg leading-tight">Chagua soko</h3>
                <p className="text-xs text-muted">{fixture.home} vs {fixture.away}{odds ? ` · odds za ${(book as OddsBook).bookmaker}` : ""}</p>
              </div>
              <button type="button" onClick={close} aria-label="Funga" className="press grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ground text-ink-2">✕</button>
            </header>

            <div className="flex flex-col gap-5 overflow-y-auto px-5 py-4">
              {groups(fixture.home, fixture.away).map((g) => (
                <section key={g.title}>
                  <h4 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted">{g.title}</h4>
                  <div className="flex flex-col gap-2">
                    {g.rows.map((r, ri) => (
                      <div key={ri} className="flex items-center gap-2">
                        {r.head && <span className="w-20 shrink-0 truncate text-xs font-semibold text-ink-2">{r.head}</span>}
                        <div className="grid flex-1 gap-2" style={{ gridTemplateColumns: `repeat(${g.cols}, minmax(0, 1fr))` }}>
                          {r.cells.map((cell, ci) => cell ? (
                            <Tile key={cell.key} label={cell.label} hint={dcHint[cell.key]} price={odds?.[cell.key]}
                              loading={book === "loading"} selected={cell.key === value} onClick={() => choose(cell.key)} />
                          ) : <span key={ci} />)}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Tile({ label, hint, price, loading, selected, onClick }: {
  label: string; hint?: string; price?: number; loading: boolean; selected: boolean; onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} aria-pressed={selected}
      className={`press flex min-h-14 flex-col items-center justify-center rounded-2xl px-2 py-2 text-center transition-colors ${
        selected ? "bg-ink text-white" : "bg-ground text-ink hover:bg-field-2"}`}>
      <span className="line-clamp-2 text-[13px] font-semibold leading-tight">{label}</span>
      {hint && <span className={`text-[10px] ${selected ? "text-white/60" : "text-muted"}`}>{hint}</span>}
      <span className={`mt-0.5 text-xs font-bold tabular-nums ${selected ? "text-gem" : price ? "text-won" : "text-muted"}`}>
        {loading ? "…" : price ? price.toFixed(2) : "—"}
      </span>
    </button>
  );
}
