"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MapConfig, MapState, Pt, ZoneDTO } from "@/lib/stadium-map";

const GOLD = "#FFD600";

export type MapView = Pick<MapConfig, "key" | "src" | "w" | "h" | "heading" | "alt">;

const DEFAULT_VIEW: MapView = {
  key: "estadio",
  src: "/mapa/estadio.jpg",
  w: 1000,
  h: 536,
  heading: "Estadio Ester Roa Rebolledo",
  alt: "Fotografía panorámica del estadio con las graderías",
};

async function call(api: string, method: "GET" | "POST" | "DELETE", body?: unknown): Promise<MapState> {
  const r = await fetch(api, {
    method,
    cache: "no-store",
    credentials: "same-origin",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "No pudimos completar la acción. Intenta de nuevo.");
  return j as MapState;
}

const pts = (p: Pt[]) => p.map(([x, y]) => `${x},${y}`).join(" ");
const centroid = (p: Pt[]): Pt => [p.reduce((a, q) => a + q[0], 0) / p.length, p.reduce((a, q) => a + q[1], 0) / p.length];
const n2 = (n: number) => String(n).padStart(2, "0");
const fmt = (n: number) => n.toLocaleString("es-CL");
const hinchas = (n: number) => (n === 1 ? "1 hincha se ubica aquí" : `${fmt(n)} hinchas se ubican aquí`);

/** map: foto y textos del mapa. Sin map se usa el mapa original del estadio. */
export default function StadiumMap({ initial, map = DEFAULT_VIEW }: { initial: MapState; map?: MapView }) {
  const W = map.w;
  const H = map.h;
  const API = `/api/mapa-hinchada?mapa=${map.key}`;
  const [state, setState] = useState<MapState>(initial);
  const [heat, setHeat] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const [tip, setTip] = useState<{ x: number; y: number } | null>(null);
  const [pending, setPending] = useState<ZoneDTO | null>(null);
  const [alias, setAlias] = useState(initial.mine?.alias ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [zoom, setZoom] = useState(1);
  const vp = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; sl: number; st: number; moved: boolean } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const say = useCallback((t: string) => {
    setToast(t);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 5200);
  }, []);

  // Datos casi en tiempo real: se refrescan cada 30 s mientras la pestaña esta visible.
  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible") call(API, "GET").then(setState).catch(() => {});
    };
    const id = setInterval(tick, 30_000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [API]);

  useEffect(() => {
    if (!pending) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPending(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [pending]);

  const max = useMemo(() => Math.max(1, ...state.zones.map((z) => z.count)), [state.zones]);
  const mineId = state.mine?.zoneId ?? null;

  function open(z: ZoneDTO) {
    if (drag.current?.moved) return;
    setError("");
    setAlias(state.mine?.alias ?? "");
    setPending(z);
    setTip(null);
  }

  async function confirm() {
    if (!pending || busy) return;
    setBusy(true);
    setError("");
    try {
      const next = await call(API, "POST", { zoneId: pending.id, alias });
      setState(next);
      setPending(null);
      say("💛🖤 ¡Tu lugar en la galería ya está marcado! Porque el Vial se lleva en el corazón.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error inesperado.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (busy || !window.confirm("¿Eliminar tu marca del mapa?")) return;
    setBusy(true);
    try {
      setState(await call(API, "DELETE"));
      say("Tu marca fue eliminada del mapa.");
    } catch (e) {
      say(e instanceof Error ? e.message : "No se pudo eliminar.");
    } finally {
      setBusy(false);
    }
  }

  function applyZoom(z: number) {
    const v = vp.current;
    const nz = Math.max(1, Math.min(4, Math.round(z * 100) / 100));
    if (!v) return setZoom(nz);
    const cx = (v.scrollLeft + v.clientWidth / 2) / v.scrollWidth;
    const cy = (v.scrollTop + v.clientHeight / 2) / v.scrollHeight;
    setZoom(nz);
    requestAnimationFrame(() => {
      v.scrollLeft = cx * v.scrollWidth - v.clientWidth / 2;
      v.scrollTop = cy * v.scrollHeight - v.clientHeight / 2;
    });
  }

  // Arrastrar con el mouse para desplazar el mapa ampliado (en tactil el navegador ya desplaza).
  function onPointerDown(e: React.PointerEvent) {
    if (e.pointerType !== "mouse" || zoom === 1 || !vp.current) return;
    drag.current = { x: e.clientX, y: e.clientY, sl: vp.current.scrollLeft, st: vp.current.scrollTop, moved: false };
  }
  function onPointerMove(e: React.PointerEvent) {
    const d = drag.current;
    if (!d || !vp.current) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) d.moved = true;
    if (d.moved) {
      vp.current.scrollLeft = d.sl - dx;
      vp.current.scrollTop = d.st - dy;
    }
  }
  function onPointerUp() {
    const d = drag.current;
    if (d?.moved) setTimeout(() => (drag.current = null), 0);
    else drag.current = null;
  }

  const hz = state.zones.find((z) => z.id === hover) ?? null;

  function style(z: ZoneDTO): React.CSSProperties {
    const isMine = z.id === mineId;
    const isHover = z.id === hover;
    if (isMine) return { fill: GOLD, fillOpacity: 0.62, stroke: "#fff", strokeWidth: 3 };
    if (heat) {
      const t = z.count / max;
      const hue = 50 - 46 * t;
      return {
        fill: `hsl(${hue} 100% 50%)`,
        fillOpacity: z.count ? 0.28 + 0.55 * t : 0.06,
        stroke: isHover ? "#fff" : `hsl(${hue} 100% 60%)`,
        strokeWidth: isHover ? 2.5 : 1.2,
      };
    }
    if (isHover) return { fill: GOLD, fillOpacity: 0.5, stroke: "#fff", strokeWidth: 2.4 };
    return { fill: GOLD, fillOpacity: 0.06, stroke: "#fff", strokeOpacity: 0.55, strokeWidth: 1 };
  }

  const mineZone = state.zones.find((z) => z.id === mineId);

  return (
    <div className="not-prose -mx-1 text-white sm:mx-0">
      {/* Acciones */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              say("Toca una zona de las graderías para marcar tu lugar.");
              vp.current?.scrollIntoView({ behavior: "smooth", block: "center" });
            }}
            className="min-h-12 rounded-full bg-[#FFD600] px-6 font-display text-base font-bold uppercase tracking-wide text-[#111] shadow-[0_8px_24px_-8px_rgb(255_214_0/0.6)] transition hover:-translate-y-0.5 hover:brightness-105"
          >
            📍 ¡Aquí voy yo!
          </button>
          <button
            type="button"
            aria-pressed={heat}
            onClick={() => setHeat((h) => !h)}
            className={`min-h-12 rounded-full border-2 px-5 font-display text-base font-semibold uppercase tracking-wide transition hover:-translate-y-0.5 ${
              heat ? "border-[#FFD600] bg-[#FFD600]/15 text-[#FFD600]" : "border-white/30 bg-[#242424] text-white hover:border-[#FFD600]"
            }`}
          >
            🔥 {heat ? "Volver al mapa normal" : "Ver dónde se pone la hinchada"}
          </button>
        </div>
        <div className="flex items-center gap-1.5" role="group" aria-label="Zoom del mapa">
          <button type="button" aria-label="Alejar" onClick={() => applyZoom(zoom - 0.5)} disabled={zoom <= 1} className="size-12 rounded-full bg-[#242424] text-2xl font-bold ring-1 ring-white/20 disabled:opacity-40">−</button>
          <button type="button" aria-label="Restablecer zoom" onClick={() => { setZoom(1); vp.current?.scrollTo({ left: 0, top: 0, behavior: "smooth" }); }} className="h-12 min-w-16 rounded-full bg-[#242424] px-3 text-sm font-semibold ring-1 ring-white/20">
            {Math.round(zoom * 100)}%
          </button>
          <button type="button" aria-label="Acercar" onClick={() => applyZoom(zoom + 0.5)} disabled={zoom >= 4} className="size-12 rounded-full bg-[#242424] text-2xl font-bold ring-1 ring-white/20 disabled:opacity-40">+</button>
        </div>
      </div>

      {/* Mapa */}
      <section aria-label="Mapa de las graderías del estadio" className="mt-4 overflow-hidden rounded-2xl border border-[#FFD600]/30 bg-[#111] shadow-2xl">
        <div className="flex items-center justify-between gap-3 bg-[#111] px-4 py-3 text-xs text-white/70 sm:text-sm">
          <span>
            <strong className="text-white">{map.heading}</strong> · Selecciona una zona de las graderías
          </span>
          <span className="shrink-0 font-display tracking-widest text-[#FFD600]">{heat ? "🔥 MAPA DE CALOR" : "MAPA INTERACTIVO"}</span>
        </div>

        <div
          ref={vp}
          className={`max-h-[75vh] overflow-auto bg-black ${zoom > 1 ? "cursor-grab active:cursor-grabbing" : ""}`}
          style={{ touchAction: "pan-x pan-y" }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div className="relative" style={{ width: `${zoom * 100}%`, aspectRatio: `${W} / ${H}` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={map.src} alt={map.alt} width={W} height={H} className="absolute inset-0 size-full select-none" draggable={false} />
            <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full" role="group" aria-label="Zonas de las graderías">
              {state.zones.map((z) => (
                <polygon
                  key={z.id}
                  points={pts(z.points)}
                  role="button"
                  tabIndex={0}
                  aria-label={`Zona ${z.number}, ${hinchas(z.count)}${z.id === mineId ? ", es tu lugar" : ""}`}
                  aria-pressed={z.id === mineId}
                  className={`cursor-pointer outline-none transition-[fill-opacity,stroke-width,fill] duration-200 ${z.id === mineId ? "motion-safe:animate-pulse" : ""}`}
                  style={style(z)}
                  onClick={() => open(z)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      open(z);
                    }
                  }}
                  onPointerEnter={(e) => e.pointerType !== "touch" && setHover(z.id)}
                  onPointerMove={(e) => e.pointerType !== "touch" && setTip({ x: e.clientX, y: e.clientY })}
                  onPointerLeave={() => {
                    setHover(null);
                    setTip(null);
                  }}
                  onFocus={() => setHover(z.id)}
                  onBlur={() => setHover(null)}
                />
              ))}
              {state.zones.map((z) => {
                const [cx, cy] = centroid(z.points);
                return (
                  <text key={`n${z.id}`} x={cx} y={cy} textAnchor="middle" dominantBaseline="central" pointerEvents="none" fontSize={z.id === mineId ? 13 : 10} fontWeight={800} fill="#fff" stroke="#000" strokeWidth={2.6} paintOrder="stroke" style={{ fontFamily: "system-ui, sans-serif" }}>
                    {z.id === mineId ? `📍${z.number}` : z.number}
                  </text>
                );
              })}
            </svg>
          </div>
        </div>

        {heat && (
          <div className="flex flex-wrap items-center gap-3 border-t border-white/10 px-4 py-3 text-xs text-white/75">
            <span>Menos hinchas</span>
            <span className="h-2.5 w-40 rounded-full" style={{ background: "linear-gradient(90deg, hsl(50 100% 50% / .3), hsl(28 100% 50% / .6), hsl(4 100% 50% / .85))" }} />
            <span>Más hinchas</span>
            <span className="text-white/50">· color según los registros reales de cada zona</span>
          </div>
        )}
        <div className="border-t border-white/10 px-4 py-3 text-sm text-white/65">
          👆 Toca o haz clic en una zona. Usa + y − para ampliar y arrastra para recorrer el mapa.
        </div>
      </section>

      {/* Tooltip (escritorio) */}
      {hz && tip && (
        <div
          className="pointer-events-none fixed z-50 rounded-xl border border-[#FFD600] bg-[#111]/95 px-3.5 py-2.5 text-sm shadow-2xl"
          style={{ left: Math.min(tip.x + 14, (typeof window !== "undefined" ? window.innerWidth : 1200) - 250), top: Math.max(8, tip.y - 78) }}
        >
          <div className="font-bold">📍 Zona {hz.number} | ¡Aquí voy yo!</div>
          <div className="mt-0.5 text-white/85">🟡 {hinchas(hz.count)}</div>
        </div>
      )}

      {/* Estadisticas */}
      <section aria-label="Estadísticas" className="mt-6">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="💛 Hinchas han marcado su lugar" value={fmt(state.total)} />
          <Stat label="🔥 Zona más popular" value={state.popular ? `Zona ${n2(state.popular.number)}` : "—"} sub={state.popular ? `${fmt(state.popular.count)} hinchas` : "Sé el primero"} />
          <Stat label="📍 Tu lugar" value={state.mine ? `Zona ${n2(state.mine.number)}` : "Sin marcar"} sub={state.mine ? `${state.mine.pct}% del mapa` : undefined} />
          <Stat label="🖤 Hinchas en tu zona" value={state.mine ? fmt(state.mine.count) : "—"} sub={state.mine ? (state.mine.count > 1 ? `${fmt(state.mine.count - 1)} comparten tu zona` : "Eres el primero aquí") : undefined} />
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl bg-[#111] p-5 ring-1 ring-white/10">
            <h2 className="font-display text-xl font-bold uppercase tracking-wide text-[#FFD600]">🏆 Las cinco zonas más aurinegras</h2>
            {state.top.length === 0 ? (
              <div className="mt-4 text-white/65">Todavía no hay registros. ¡Marca tu lugar y abre el mapa!</div>
            ) : (
              <ol className="mt-4 space-y-3">
                {state.top.map((t, i) => (
                  <li key={t.id} className="flex items-center gap-3 text-sm">
                    <span className="w-5 font-bold text-white/60">{i + 1}.</span>
                    <span className="w-20 shrink-0 font-semibold">Zona {n2(t.number)}</span>
                    <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/10">
                      <span className="block h-full rounded-full bg-[#FFD600] transition-all duration-700" style={{ width: `${Math.max(4, (t.count / state.top[0].count) * 100)}%` }} />
                    </span>
                    <span className="w-24 shrink-0 text-right tabular-nums text-white/80">{fmt(t.count)} · {t.pct}%</span>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="rounded-2xl bg-[#111] p-5 ring-1 ring-white/10">
            <h2 className="font-display text-xl font-bold uppercase tracking-wide text-[#FFD600]">📊 Participación por sector</h2>
            {state.total === 0 ? (
              <div className="mt-4 text-white/65">Aún sin datos por sector.</div>
            ) : (
              <ul className="mt-4 space-y-3">
                {state.sectors.map((s) => (
                  <li key={s.label} className="text-sm">
                    <div className="flex justify-between gap-3">
                      <span className="font-semibold">{s.label}</span>
                      <span className="tabular-nums text-white/80">{s.pct}% · {fmt(s.count)}</span>
                    </div>
                    <span className="mt-1 block h-2 overflow-hidden rounded-full bg-white/10">
                      <span className="block h-full rounded-full bg-[#FFD600]/85 transition-all duration-700" style={{ width: `${s.pct}%` }} />
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <ZoneRoster zones={state.zones} mineId={mineId} onPick={open} />

        <div className="mt-4 rounded-2xl bg-[#242424] p-5 ring-1 ring-[#FFD600]/30">
          <h2 className="font-display text-xl font-bold uppercase tracking-wide text-[#FFD600]">💛 Tu rincón en la galería</h2>
          {state.mine && mineZone ? (
            <div className="mt-2 text-white/85">
              Tu marca está en la <strong>Zona {n2(state.mine.number)}</strong>
              {state.mine.alias ? <> como <strong>{state.mine.alias}</strong></> : null}. Puedes cambiarla tocando otra zona.
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" onClick={() => open(mineZone)} className="min-h-11 rounded-full border border-white/30 px-4 text-sm font-semibold hover:border-[#FFD600]">✏️ Cambiar apodo</button>
                <button type="button" onClick={remove} disabled={busy} className="min-h-11 rounded-full border border-white/30 px-4 text-sm font-semibold hover:border-red-400 disabled:opacity-50">Eliminar mi marca</button>
              </div>
            </div>
          ) : (
            <div className="mt-2 text-white/85">Todavía no has marcado tu lugar. Elige una zona para sumarte a este mapa colectivo.</div>
          )}
          <div className="mt-4 text-sm leading-relaxed text-white/60">
            Para recordar tu selección y evitar duplicados, este navegador guarda un identificador anónimo (una cookie). No
            garantiza que seas una persona única: si cambias de dispositivo o borras cookies podrías registrarte otra vez.{" "}
            {state.identity === "user" ? (
              "Tu marca está asociada a tu cuenta, así que la recuperas desde cualquier dispositivo."
            ) : (
              <>
                <Link href="/ingresar" className="font-semibold text-[#FFD600] underline">Inicia sesión</Link> si quieres asociarla a tu cuenta y conservarla entre dispositivos. El apodo es opcional, no pedimos datos personales.
              </>
            )}
          </div>
        </div>
      </section>

      <div className="mt-8 text-center font-display text-xl font-bold uppercase tracking-wide text-[#b8860b] sm:text-2xl">
        Distintos lugares, una misma pasión. ¡Aguante el Vial!
      </div>

      {/* Confirmacion */}
      {pending && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-3 sm:items-center" onClick={(e) => e.target === e.currentTarget && setPending(null)}>
          <div role="dialog" aria-modal="true" aria-labelledby="mapa-q" className="w-full max-w-md rounded-2xl border border-[#FFD600]/50 bg-[#1c1c1c] p-6 shadow-2xl">
            <div className="font-display text-sm uppercase tracking-[0.2em] text-[#FFD600]">Marca tu lugar</div>
            <h2 id="mapa-q" className="mt-1 text-2xl font-bold leading-snug">¿Este es tu lugar habitual para alentar al Vial?</h2>
            <div className="mt-3 rounded-xl bg-black/40 p-3 text-lg">
              📍 <strong>Zona {pending.number}</strong>
              <span className="block text-sm text-white/70">🟡 {hinchas(pending.count)}{pending.id === mineId ? " · ya es tu lugar" : ""}</span>
              {state.mine && pending.id !== mineId && <span className="block text-sm text-white/60">Se reemplazará tu marca actual (Zona {state.mine.number}).</span>}
            </div>
            {pending.aliases.length > 0 && (
              <div className="mt-3 text-sm text-white/70">
                <span className="font-semibold text-white/85">Alientan aquí:</span> {pending.aliases.slice(0, 6).join(", ")}
                {pending.named > 6 ? ` y ${fmt(pending.named - 6)} más` : ""}
              </div>
            )}
            <label htmlFor="mapa-alias" className="mt-4 block text-sm font-semibold">Tu apodo (opcional)</label>
            <span className="block text-xs text-white/55">Se mostrará a otros hinchas en la lista de la zona. Déjalo vacío si prefieres no aparecer.</span>
            <input id="mapa-alias" value={alias} maxLength={30} onChange={(e) => setAlias(e.target.value)} placeholder="Ej.: Aurinegro de corazón" autoFocus className="mt-1 w-full rounded-lg border border-white/25 bg-black/50 px-3 py-3 text-base text-white placeholder:text-white/40" />
            {error && <div role="alert" className="mt-3 rounded-lg bg-red-950 p-3 text-sm text-red-200">{error}</div>}
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setPending(null)} className="min-h-12 rounded-full border border-white/30 px-5 font-semibold hover:border-white">Cancelar</button>
              <button type="button" onClick={confirm} disabled={busy} className="min-h-12 rounded-full bg-[#FFD600] px-6 font-bold text-[#111] hover:brightness-105 disabled:opacity-60">
                {busy ? "Guardando…" : "📍 Confirmar mi lugar"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div role="status" aria-live="polite" className={`fixed bottom-5 left-1/2 z-[60] w-[min(92vw,30rem)] -translate-x-1/2 rounded-xl bg-[#FFD600] px-5 py-4 text-center font-bold text-[#111] shadow-2xl transition-all duration-300 ${toast ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"}`}>
        {toast}
      </div>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl bg-[#111] p-4 ring-1 ring-white/10 sm:p-5">
      <div className="text-xs text-white/65 sm:text-sm">{label}</div>
      <div className="mt-1 font-display text-2xl font-bold text-[#FFD600] sm:text-3xl">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-white/60 sm:text-sm">{sub}</div>}
    </div>
  );
}

/** Lista de zonas con hinchas registrados y sus apodos. Cada zona se despliega para ver los nombres. */
function ZoneRoster({ zones, mineId, onPick }: { zones: ZoneDTO[]; mineId: number | null; onPick: (z: ZoneDTO) => void }) {
  const [q, setQ] = useState("");
  const withFans = zones.filter((z) => z.count > 0).sort((a, b) => a.number - b.number);
  const term = q.trim().toLowerCase();
  const shown = term
    ? withFans.filter((z) => String(z.number) === term || z.label.toLowerCase().includes(term) || z.aliases.some((a) => a.toLowerCase().includes(term)))
    : withFans;

  return (
    <section aria-labelledby="mapa-lista" className="mt-4 rounded-2xl bg-[#111] p-5 ring-1 ring-white/10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="mapa-lista" className="font-display text-xl font-bold uppercase tracking-wide text-[#FFD600]">📋 Hinchas por zona</h2>
        {withFans.length > 0 && (
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar apodo o número de zona"
            aria-label="Buscar en la lista de hinchas por zona"
            className="min-h-11 w-full rounded-full border border-white/25 bg-black/50 px-4 text-sm text-white placeholder:text-white/40 sm:w-72"
          />
        )}
      </div>
      {withFans.length === 0 ? (
        <div className="mt-4 text-white/65">Todavía nadie marcó su lugar en este mapa.</div>
      ) : shown.length === 0 ? (
        <div className="mt-4 text-white/65">No hay coincidencias para “{q}”.</div>
      ) : (
        <ul className="mt-4 grid gap-2 md:grid-cols-2">
          {shown.map((z) => {
            const anon = z.count - z.named;
            const hiddenNamed = z.named - z.aliases.length;
            return (
              <li key={z.id}>
                <details open={!!term} className="group rounded-xl bg-white/5 ring-1 ring-white/10 open:ring-[#FFD600]/40">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2">
                    <span>
                      <strong>Zona {String(z.number).padStart(2, "0")}</strong>
                      {z.id === mineId && <span className="ml-1 text-[#FFD600]">📍 tu lugar</span>}
                      {z.label && <span className="block text-xs text-white/55">{z.label}</span>}
                    </span>
                    <span className="flex shrink-0 items-center gap-2 text-sm tabular-nums text-white/80">
                      {fmt(z.count)} {z.count === 1 ? "hincha" : "hinchas"}
                      <span aria-hidden="true" className="transition-transform group-open:rotate-180">▾</span>
                    </span>
                  </summary>
                  <div className="border-t border-white/10 px-4 py-3 text-sm">
                    {z.aliases.length > 0 ? (
                      <ul className="flex flex-wrap gap-1.5">
                        {z.aliases.map((a, i) => (
                          <li key={`${a}-${i}`} className="rounded-full bg-[#FFD600]/15 px-2.5 py-1 text-[#FFE566]">{a}</li>
                        ))}
                      </ul>
                    ) : (
                      <div className="text-white/60">Nadie dejó apodo en esta zona.</div>
                    )}
                    {hiddenNamed > 0 && <div className="mt-2 text-white/55">+ {fmt(hiddenNamed)} apodos más</div>}
                    {anon > 0 && (
                      <div className="mt-2 text-white/55">
                        {z.aliases.length > 0 ? "y " : ""}
                        {fmt(anon)} {anon === 1 ? "hincha" : "hinchas"} sin apodo
                      </div>
                    )}
                    <button type="button" onClick={() => onPick(z)} className="mt-3 min-h-10 rounded-full border border-white/30 px-4 text-sm font-semibold hover:border-[#FFD600]">
                      📍 ¡Aquí voy yo!
                    </button>
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
