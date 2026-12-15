"use client";

import { useEffect, useState } from "react";
import { PROSPECTS_FICTIFS } from "./ProspectsPage";

type Etape = "repondu" | "rdv" | "mandat" | "vente";
interface ProspectEtapes {
  steps: Record<Etape, boolean | null>;
}

interface Resume {
  total: number;
  tauxReponse: number;
  rdv: number;
  mandat: number;
  vente: number;
  depensePub: number;
}

const DEPENSE_FICTIVE = 134.2;

function resumer(prospects: ProspectEtapes[], depensePub: number): Resume {
  const total = prospects.length;
  const compte = (e: Etape) => prospects.filter((p) => p.steps[e] === true).length;
  const repondu = compte("repondu");
  return {
    total,
    tauxReponse: total > 0 ? Math.round((repondu / total) * 100) : 0,
    rdv: compte("rdv"),
    mandat: compte("mandat"),
    vente: compte("vente"),
    depensePub,
  };
}

/**
 * La jauge recommence à 0 tous les 240 € dépensés (un « cycle » = une tranche de budget publicitaire) :
 * 240 € dépensés affiche 300 (jauge pleine), 241 € repart de presque 0.
 */
function valeurJauge(depensePub: number): number {
  if (depensePub <= 0) return 0;
  const reste = depensePub % 240;
  return (reste === 0 ? 240 : reste) * (300 / 240);
}

function JaugeSvg({ valeur }: { valeur: number }) {
  const pct = Math.max(0, Math.min(300, valeur)) / 300;
  const rayon = 42;
  const circonference = Math.PI * rayon;
  return (
    <svg viewBox="0 0 100 58" className="h-[58px] w-[100px]">
      <path d="M8 50 A42 42 0 0 1 92 50" fill="none" stroke="var(--border)" strokeWidth="9" strokeLinecap="round" />
      <path
        d="M8 50 A42 42 0 0 1 92 50"
        fill="none"
        stroke="#12b36f"
        strokeWidth="9"
        strokeLinecap="round"
        strokeDasharray={circonference}
        strokeDashoffset={circonference * (1 - pct)}
        style={{ transition: "stroke-dashoffset 0.6s ease" }}
      />
      <text x="50" y="44" textAnchor="middle" fill="var(--foreground)" style={{ fontSize: 15, fontWeight: 700 }}>
        {Math.round(valeur)}
      </text>
    </svg>
  );
}

/** Récap KPI + jauge de dépense publicitaire, affiché sur l'accueil et « Mes prospects » d'un client relié au CRM. */
export default function KpiRecap({ apercu = false }: { apercu?: boolean }) {
  const [resume, setResume] = useState<Resume | null>(apercu ? resumer(PROSPECTS_FICTIFS, DEPENSE_FICTIVE) : null);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    if (apercu) return;
    let actif = true;
    fetch("/api/prospects", { cache: "no-store" })
      .then(async (r) => {
        const d = await r.json().catch(() => null);
        if (!actif) return;
        if (!r.ok) throw new Error();
        setResume(resumer(d.prospects ?? [], Number(d.depensePub) || 0));
      })
      .catch(() => actif && setErreur(true));
    return () => {
      actif = false;
    };
  }, [apercu]);

  if (erreur || !resume) return null; // pas de recap plutôt qu'un bloc en erreur : la page reste utilisable

  const resteCycle = resume.depensePub <= 0 ? 0 : resume.depensePub % 240 === 0 ? 240 : resume.depensePub % 240;

  return (
    <div className="animate-fade-in-up w-full rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--card-shadow)] sm:p-6">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
        <dl className="grid flex-1 grid-cols-2 gap-4 sm:grid-cols-5">
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-2)]">Prospects</dt>
            <dd className="mt-0.5 text-2xl font-bold text-[var(--foreground)]">{resume.total}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-2)]">Taux de réponse</dt>
            <dd className="mt-0.5 text-2xl font-bold text-[var(--foreground)]">{resume.tauxReponse}%</dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-2)]">RDV</dt>
            <dd className="mt-0.5 text-2xl font-bold text-[var(--foreground)]">{resume.rdv}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-2)]">Mandats</dt>
            <dd className="mt-0.5 text-2xl font-bold text-[var(--foreground)]">{resume.mandat}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-2)]">Ventes</dt>
            <dd className="mt-0.5 text-2xl font-bold text-[var(--foreground)]">{resume.vente}</dd>
          </div>
        </dl>

        <div className="flex shrink-0 flex-col items-center gap-1 sm:border-l sm:border-[var(--border)] sm:pl-6">
          <JaugeSvg valeur={valeurJauge(resume.depensePub)} />
          <p className="text-xs font-semibold text-[var(--muted)]">{resteCycle.toFixed(2).replace(".", ",")} € / 240 €</p>
        </div>
      </div>
    </div>
  );
}
