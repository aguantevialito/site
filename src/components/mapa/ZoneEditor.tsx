"use client";

import { useMemo, useRef, useState } from "react";
import type { MapState, Pt } from "@/lib/stadium-map";
import type { MapView } from "./StadiumMap";

type EZone = {
  key: string;
  id: number | null;
  number: number;
  label: string;
  active: boolean;
  points: Pt[];
  count: number;
  dirty: boolean;
};

const pts = (p: Pt[]) => p.map(([x, y]) => `${x},${y}`).join(" ");
const r1 = (n: number) => Math.round(n * 10) / 10;

function fromState(s: MapState): EZone[] {
  return s.zones.map((z) => ({ key: `z${z.id}`, id: z.id, number: z.number, label: z.label, active: z.active, points: z.points, count: z.count, dirty: false }));
}

export default function ZoneEditor({ initial, map }: { initial: MapState; map: MapView }) {
  const W = map.w;
  const H = map.h;
  const API = `/api/admin/mapa?mapa=${map.key}`;
  const [zones, setZones] = useState<EZone[]>(() => fromState(initial));
  const [sel, setSel] = useState<string | null>(zones[0]?.key ?? null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const dragIdx = useRef<number | null>(null);

  const cur = zones.find((z) => z.key === sel) ?? null;
  const total = useMemo(() => zones.filter((z) => z.active).reduce((a, z) => a + z.count, 0), [zones]);
  const dirtyCount = zones.filter((z) => z.dirty).length;

  const patch = (key: string, f: (z: EZone) => Partial<EZone>) =>
    setZones((zs) => zs.map((z) => (z.key === key ? { ...z, ...f(z), dirty: true } : z)));

  function toSvg(e: { clientX: number; clientY: number }): Pt {
    const el = svg.current!;
    const m = el.getScreenCTM()!.inverse();
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    return [r1(Math.min(W, Math.max(0, p.x))), r1(Math.min(H, Math.max(0, p.y)))];
  }

  function onMove(e: React.PointerEvent) {
    if (!cur || dragIdx.current === null) return;
    const i = dragIdx.current;
    const p = toSvg(e);
    patch(cur.key, (z) => ({ points: z.points.map((q, j) => (j === i ? p : q)) }));
  }

  function addVertex(after: number) {
    if (!cur) return;
    patch(cur.key, (z) => {
      const a = z.points[after];
      const b = z.points[(after + 1) % z.points.length];
      const mid: Pt = [r1((a[0] + b[0]) / 2), r1((a[1] + b[1]) / 2)];
      const next = [...z.points];
      next.splice(after + 1, 0, mid);
      return { points: next };
    });
  }

  function removeVertex(i: number) {
    if (!cur || cur.points.length <= 3) return setMsg({ ok: false, text: "Un polígono necesita al menos 3 vértices." });
    patch(cur.key, (z) => ({ points: z.points.filter((_, j) => j !== i) }));
  }

  function newZone() {
    const max = Math.max(0, ...zones.map((z) => z.number));
    const key = `n${Date.now()}`;
    const cx = W / 2;
    const cy = H / 2;
    const points: Pt[] = [[cx - 60, cy - 20], [cx + 60, cy - 20], [cx + 60, cy + 20], [cx - 60, cy + 20]];
    setZones((zs) => [...zs, { key, id: null, number: max + 1, label: "", active: true, points, count: 0, dirty: true }]);
    setSel(key);
    setMsg({ ok: true, text: "Zona nueva: mueve sus vértices sobre la grada y guarda." });
  }

  async function send(z: EZone): Promise<string | null> {
    const body = { id: z.id, number: z.number, label: z.label, active: z.active, points: z.points };
    const r = await fetch(API, {
      method: z.id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return `Zona ${z.number}: ${j.error ?? "no se pudo guardar"}`;
    return null;
  }

  async function reload(keepNumber?: number) {
    const r = await fetch(API, { cache: "no-store" });
    if (!r.ok) return;
    const next = fromState((await r.json()) as MapState);
    setZones(next);
    setSel(next.find((z) => z.number === keepNumber)?.key ?? next[0]?.key ?? null);
  }

  async function save(list: EZone[]) {
    setBusy(true);
    setMsg(null);
    const errors: string[] = [];
    for (const z of list) {
      const e = await send(z);
      if (e) errors.push(e);
    }
    await reload(cur?.number);
    setBusy(false);
    setMsg(errors.length ? { ok: false, text: errors.join(" · ") } : { ok: true, text: "Cambios guardados." });
  }

  async function remove() {
    if (!cur) return;
    if (!cur.id) {
      setZones((zs) => zs.filter((z) => z.key !== cur.key));
      setSel(zones.find((z) => z.key !== cur.key)?.key ?? null);
      return;
    }
    if (!window.confirm(`¿Eliminar la zona ${cur.number}?`)) return;
    setBusy(true);
    const r = await fetch(`${API}&id=${cur.id}`, { method: "DELETE" });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: j.error ?? "No se pudo eliminar." });
    setMsg({ ok: true, text: "Zona eliminada." });
    await reload();
  }

  const handleR = 6;

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_20rem]">
      <div>
        <div className="overflow-hidden rounded-xl border border-neutral-300 bg-black">
          <div className="relative w-full" style={{ aspectRatio: `${W} / ${H}` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={map.src} alt={map.alt} className="absolute inset-0 size-full select-none" draggable={false} />
            <svg
              ref={svg}
              viewBox={`0 0 ${W} ${H}`}
              className="absolute inset-0 size-full touch-none"
              onPointerMove={onMove}
              onPointerUp={() => (dragIdx.current = null)}
              onPointerCancel={() => (dragIdx.current = null)}
            >
              {zones.map((z) => {
                const on = z.key === sel;
                return (
                  <polygon
                    key={z.key}
                    points={pts(z.points)}
                    onClick={() => setSel(z.key)}
                    className="cursor-pointer"
                    style={{
                      fill: on ? "#FFD600" : z.active ? "#ffffff" : "#ff4040",
                      fillOpacity: on ? 0.38 : 0.1,
                      stroke: on ? "#fff" : z.active ? "#FFD600" : "#ff6b6b",
                      strokeWidth: on ? 2 : 1,
                    }}
                  />
                );
              })}
              {zones.map((z) => (
                <text key={`t${z.key}`} x={z.points.reduce((a, p) => a + p[0], 0) / z.points.length} y={z.points.reduce((a, p) => a + p[1], 0) / z.points.length} textAnchor="middle" dominantBaseline="central" fontSize={10} fontWeight={800} fill="#fff" stroke="#000" strokeWidth={2.6} paintOrder="stroke" pointerEvents="none">
                  {z.number}
                </text>
              ))}
              {cur && (
                <g>
                  {cur.points.map((p, i) => {
                    const q = cur.points[(i + 1) % cur.points.length];
                    return (
                      <circle key={`m${i}`} cx={(p[0] + q[0]) / 2} cy={(p[1] + q[1]) / 2} r={handleR - 1.5} fill="#fff" fillOpacity={0.55} stroke="#111" strokeWidth={1} className="cursor-copy" onClick={() => addVertex(i)}>
                        <title>Clic para agregar un vértice aquí</title>
                      </circle>
                    );
                  })}
                  {cur.points.map((p, i) => (
                    <circle
                      key={`v${i}`}
                      cx={p[0]}
                      cy={p[1]}
                      r={handleR}
                      fill="#FFD600"
                      stroke="#111"
                      strokeWidth={1.5}
                      className="cursor-move"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        (e.target as Element).setPointerCapture(e.pointerId);
                        dragIdx.current = i;
                      }}
                      onDoubleClick={() => removeVertex(i)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        removeVertex(i);
                      }}
                    >
                      <title>Arrastra para mover · doble clic o clic derecho para quitar</title>
                    </circle>
                  ))}
                </g>
              )}
            </svg>
          </div>
        </div>
        <p className="mt-2 !text-left text-sm text-neutral-600">
          Selecciona una zona, arrastra los puntos amarillos para ajustarla a la grada, toca un punto blanco para agregar un
          vértice, y doble clic (o clic derecho) sobre un vértice para quitarlo. Las zonas en rojo están desactivadas.
        </p>
      </div>

      <aside className="space-y-4">
        {msg && (
          <div role="status" className={`rounded-lg border-l-4 p-3 text-sm ${msg.ok ? "border-gold-500 bg-gold-50" : "border-red-700 bg-red-50 text-red-900"}`}>
            {msg.text}
          </div>
        )}

        {cur ? (
          <div className="space-y-3 rounded-xl border border-neutral-300 p-4">
            <h2 className="font-display text-xl font-bold uppercase">Zona {cur.number}{cur.id ? "" : " (nueva)"}</h2>
            <label className="block text-sm font-semibold">
              Número
              <input type="number" min={1} max={9999} value={cur.number} onChange={(e) => patch(cur.key, () => ({ number: Number(e.target.value) }))} className="mt-1 w-full rounded border border-neutral-400 px-3 py-2" />
            </label>
            <label className="block text-sm font-semibold">
              Sector / etiqueta
              <input value={cur.label} maxLength={60} onChange={(e) => patch(cur.key, () => ({ label: e.target.value }))} className="mt-1 w-full rounded border border-neutral-400 px-3 py-2" />
            </label>
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={cur.active} onChange={(e) => patch(cur.key, () => ({ active: e.target.checked }))} className="size-4" />
              Activa (visible y seleccionable)
            </label>
            <div className="text-sm text-neutral-600">{cur.count} hinchas registrados · {cur.points.length} vértices</div>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy || !cur.dirty} onClick={() => save([cur])} className="btn btn-ink !px-4 !py-2.5 !text-sm disabled:opacity-50">Guardar zona</button>
              <button type="button" disabled={busy} onClick={remove} className="rounded-full border border-red-700 px-4 py-2 text-sm font-semibold text-red-800 disabled:opacity-50">Eliminar</button>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-neutral-300 p-4 text-sm">No hay zonas. Crea una nueva.</div>
        )}

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={newZone} className="btn btn-gold !px-4 !py-2.5 !text-sm">+ Nueva zona</button>
          <button type="button" disabled={busy || dirtyCount === 0} onClick={() => save(zones.filter((z) => z.dirty))} className="btn btn-ink !px-4 !py-2.5 !text-sm disabled:opacity-50">
            Guardar todo ({dirtyCount})
          </button>
        </div>

        <div className="rounded-xl border border-neutral-300 p-4 text-sm">
          <div className="font-semibold">Estadísticas: {total} hinchas en zonas activas</div>
          <div className="mt-2 flex flex-wrap gap-3">
            <a className="underline" href={`/api/admin/mapa/export?mapa=${map.key}&tipo=zonas`}>Exportar resumen por zona (CSV)</a>
            <a className="underline" href={`/api/admin/mapa/export?mapa=${map.key}&tipo=registros`}>Exportar registros (CSV)</a>
          </div>
        </div>

        <ul className="max-h-72 overflow-auto rounded-xl border border-neutral-300 text-sm" aria-label="Zonas">
          {[...zones].sort((a, b) => a.number - b.number).map((z) => (
            <li key={z.key}>
              <button type="button" onClick={() => setSel(z.key)} className={`flex w-full items-center justify-between gap-2 border-b border-neutral-200 px-3 py-2 text-left hover:bg-gold-50 ${z.key === sel ? "bg-gold-50 font-semibold" : ""}`}>
                <span>
                  {z.dirty && "● "}Zona {z.number} <span className="text-neutral-500">{z.label}</span>
                  {!z.active && <span className="ml-1 text-red-700">(inactiva)</span>}
                </span>
                <span className="tabular-nums text-neutral-600">{z.count}</span>
              </button>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
