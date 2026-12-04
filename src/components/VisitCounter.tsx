"use client";

import { useEffect, useState } from "react";

/** Cuenta una visita por sesion del navegador y muestra el total. */
export default function VisitCounter() {
  const [visits, setVisits] = useState<number | null>(null);

  useEffect(() => {
    let counted = false;
    try {
      counted = sessionStorage.getItem("visit-counted") === "1";
    } catch {}
    fetch("/api/visit", { method: counted ? "GET" : "POST" })
      .then((r) => r.json())
      .then((d: { visits: number | null }) => {
        if (typeof d.visits === "number") setVisits(d.visits);
        if (!counted) {
          try {
            sessionStorage.setItem("visit-counted", "1");
          } catch {}
        }
      })
      .catch(() => undefined);
  }, []);

  if (visits === null) return null;
  return (
    <p className="text-xs text-white/50">
      Visitas: <span className="font-semibold text-gold-500">{visits.toLocaleString("es-CL")}</span>
    </p>
  );
}