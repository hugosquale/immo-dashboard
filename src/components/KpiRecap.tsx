"use client";

import { useEffect, useState } from "react";

interface StatsCrm {
  jaugeDepense: number;
  clics: number;
  resultats: number;
}

interface Resume {
  prospects: number;
  clics: number;
  resultats: number;
  jaugeDepense: number;
}

const DEMO: Resume = { prospects: 4, clics: 58, resultats: 9, jaugeDepense: 168 };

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

/** Récap KPI (funnel Meta Ads → prospects qualifiés) + jauge de dépense publicitaire, sur l'accueil et « Mes prospects » d'un client relié au CRM. */
export default function KpiRecap({ apercu = false }: { apercu?: boolean }) {
  const [resume, setResume] = useState<Resume | null>(apercu ? DEMO : null);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    if (apercu) return;
    let actif = true;
    fetch("/api/prospects", { cache: "no-store" })
      .then(async (r) => {
        const d = await r.json().catch(() => null);
        if (!actif) return;
        if (!r.ok) throw new Error();
        const stats: StatsCrm = d.stats ?? { jaugeDepense: 0, clics: 0, resultats: 0 };
        setResume({
          prospects: Array.isArray(d.prospects) ? d.prospects.length : 0,
          clics: stats.clics,
          resultats: stats.resultats,
          jaugeDepense: stats.jaugeDepense,
        });
      })
      .catch(() => actif && setErreur(true));
    return () => {
      actif = false;
    };
  }, [apercu]);

  if (erreur || !resume) return null; // pas de recap plutôt qu'un bloc en erreur : la page reste utilisable

  return (
    <div className="animate-fade-in-up w-full rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--card-shadow)] sm:p-6">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
        <dl className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-2)]">Vendeur qualifié dans votre secteur</dt>
            <dd className="mt-0.5 text-2xl font-bold text-[var(--foreground)]">{resume.clics}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-2)]">Vendeur filtré par nos 6 qualifications</dt>
            <dd className="mt-0.5 text-2xl font-bold text-[var(--foreground)]">{resume.resultats}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-2)]">Vendeur filtré souhaitant être rappelé</dt>
            <dd className="mt-0.5 flex items-baseline gap-1.5 text-2xl font-bold text-[var(--foreground)]">
              {resume.prospects}
              {resume.prospects > 0 && resume.clics === 0 && resume.resultats === 0 && (
                <span className="rounded-full bg-[var(--accent-green-soft)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--accent-green)]">
                  Bonus
                </span>
              )}
            </dd>
          </div>
        </dl>

        <div className="flex shrink-0 flex-col items-center gap-1 sm:border-l sm:border-[var(--border)] sm:pl-6">
          <JaugeSvg valeur={resume.jaugeDepense} />
        </div>
      </div>
    </div>
  );
}
