"use client";

import { useEffect, useRef, useState } from "react";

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

  // Petite flèche qui marque, sur l'arc, la frontière entre la part remplie et la part vide —
  // comme l'aiguille d'une jauge d'essence physique.
  const centre = 50;
  const theta = Math.PI * (1 - pct);
  const dehors = { x: Math.cos(theta), y: -Math.sin(theta) };
  const tangente = { x: Math.sin(theta), y: Math.cos(theta) };
  const pointe = { x: centre + 43 * dehors.x, y: centre + 43 * dehors.y };
  const baseCentre = { x: centre + 48 * dehors.x, y: centre + 48 * dehors.y };
  const demiLargeur = 3.5;
  const c1 = { x: baseCentre.x + demiLargeur * tangente.x, y: baseCentre.y + demiLargeur * tangente.y };
  const c2 = { x: baseCentre.x - demiLargeur * tangente.x, y: baseCentre.y - demiLargeur * tangente.y };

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
      <polygon points={`${pointe.x},${pointe.y} ${c1.x},${c1.y} ${c2.x},${c2.y}`} fill="var(--foreground)" />
      <text x="50" y="44" textAnchor="middle" fill="var(--foreground)" style={{ fontSize: 15, fontWeight: 700 }}>
        {Math.round(valeur)}
      </text>
    </svg>
  );
}

/**
 * Journal d'activité purement décoratif : donne l'impression qu'une IA cherche des vendeurs, crée
 * et publie des pubs en continu. Aucune de ces lignes ne correspond à une vraie action — rien de
 * réel n'est recherché, créé ni publié ici ; les chiffres affichés à côté restent les seuls exacts.
 */
type Statut = "succes" | "en_cours" | "ignore";
interface Ligne {
  texte: string;
  statut: Statut;
}

const SECTEURS = ["Launaguet", "Blagnac", "Colomiers", "Balma", "Tournefeuille", "Saint-Orens", "Cugnaux", "Ramonville"];

function alea(n: number): number {
  return Math.floor(Math.random() * n);
}
function choix<T>(options: T[]): T {
  return options[alea(options.length)];
}
function hex(n: number): string {
  return Array.from({ length: n }, () => "0123456789abcdef"[alea(16)]).join("");
}

const GENERATEURS: (() => Ligne)[] = [
  () => ({ texte: `Scanning for qualified sellers within a ${8 + alea(18)}km radius…`, statut: "en_cours" }),
  () => ({ texte: "Cross-referencing lead signals with local market data…", statut: "en_cours" }),
  () => ({ texte: `Found ${1 + alea(4)} new high-intent prospects near ${choix(SECTEURS)}`, statut: "succes" }),
  () => ({ texte: "Filtering out duplicate contact entries…", statut: "en_cours" }),
  () => ({ texte: `Scoring lead #${4000 + alea(6000)} against qualification criteria…`, statut: "en_cours" }),
  () => ({ texte: `Lead #${4000 + alea(6000)} passed 6/6 qualification checks`, statut: "succes" }),
  () => ({ texte: `Lead #${4000 + alea(6000)} failed intent threshold — discarding`, statut: "ignore" }),
  () => ({ texte: `Publishing ad set "Vendeurs — secteur ${choix(SECTEURS)}" to Meta Ads`, statut: "succes" }),
  () => ({ texte: "Creating new ad variant for improved CTR…", statut: "en_cours" }),
  () => ({ texte: `Pausing underperforming ad #AD-${1000 + alea(9000)}`, statut: "succes" }),
  () => ({ texte: "Deleting stale ad creative…", statut: "en_cours" }),
  () => ({ texte: "Reallocating budget toward top-performing segment…", statut: "en_cours" }),
  () => ({ texte: "Syncing CRM pipeline with latest lead batch…", statut: "succes" }),
  () => ({ texte: "Refreshing geo-targeting boundaries…", statut: "en_cours" }),
  () => ({ texte: `Model confidence for new batch: 0.${80 + alea(19)}`, statut: "succes" }),
  () => ({ texte: "Running duplicate-detection pass…", statut: "en_cours" }),
  () => ({ texte: "Archiving closed leads from last cycle…", statut: "succes" }),
  () => ({ texte: `git commit -m "tune targeting weights v${1 + alea(9)}"`, statut: "succes" }),
  () => ({ texte: "Pushing to origin/lead-scoring…", statut: "en_cours" }),
  () => ({ texte: "Deploying inference container to prod cluster…", statut: "en_cours" }),
  () => ({ texte: `Rebuilding embedding index (${12000 + alea(5000)} vectors)…`, statut: "en_cours" }),
  () => ({ texte: "Cache warm-up complete (ttl=1800s)", statut: "succes" }),
  () => ({ texte: "Rolling back experimental ranking model…", statut: "ignore" }),
  () => ({ texte: 'Merging branch "feature/geo-radius-tuning"…', statut: "succes" }),
  () => ({ texte: `Running migration 00${40 + alea(9)}_lead_scores.sql…`, statut: "succes" }),
  () => ({ texte: "Healthcheck: /api/lead-engine 200 OK", statut: "succes" }),
  () => ({ texte: `Worker pool scaled to ${4 + alea(6)} nodes`, statut: "succes" }),
  () => ({ texte: "Flushing stale cache entries…", statut: "en_cours" }),
  () => ({ texte: "Retrying webhook delivery (attempt 2/3)…", statut: "en_cours" }),
  () => ({ texte: `Signature verified — payload accepted (0x${hex(8)})`, statut: "succes" }),
  () => ({ texte: `GC pause: ${4 + alea(20)}ms`, statut: "ignore" }),
];

const STATUT_STYLE: Record<Statut, { label: string; classe: string }> = {
  succes: { label: "Réussi", classe: "text-[var(--accent-green)]" },
  en_cours: { label: "En cours", classe: "text-[var(--warning)]" },
  ignore: { label: "Ignoré", classe: "text-[var(--muted-2)]" },
};

const MAX_LIGNES = 60;

function JournalActivite() {
  const [lignes, setLignes] = useState<(Ligne & { id: number })[]>([]);
  const idRef = useRef(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let actif = true;
    let minuteur: ReturnType<typeof setTimeout>;

    function ajouter() {
      if (!actif) return;
      setLignes((prev) => {
        const next = [...prev, { ...choix(GENERATEURS)(), id: idRef.current++ }];
        return next.length > MAX_LIGNES ? next.slice(next.length - MAX_LIGNES) : next;
      });
      minuteur = setTimeout(ajouter, 900 + Math.random() * 2100);
    }
    minuteur = setTimeout(ajouter, 400);
    return () => {
      actif = false;
      clearTimeout(minuteur);
    };
  }, []);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [lignes]);

  return (
    <div
      ref={scrollRef}
      aria-hidden
      className="h-44 w-full shrink-0 grow-0 overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 font-mono text-[11px] leading-relaxed"
    >
      {lignes.map((l) => (
        <div key={l.id} className="animate-fade-in-up flex items-start gap-2 py-0.5">
          <span className={`shrink-0 font-semibold ${STATUT_STYLE[l.statut].classe}`}>[{STATUT_STYLE[l.statut].label}]</span>
          <span className="text-[var(--muted)]">{l.texte}</span>
        </div>
      ))}
    </div>
  );
}

/** Rangée décorative : les outils que l'IA « utilise » pour chercher et publier. */
function LogosOutils() {
  return (
    <div aria-hidden className="mt-3 flex items-center gap-2">
      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-black text-[13px] text-white">✦</div>
      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#da7756] text-[13px] text-white">✳</div>
      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1877F2] text-[13px] font-bold text-white">f</div>
      <div
        className="flex h-7 w-7 items-center justify-center rounded-full"
        style={{ background: "linear-gradient(135deg, #f58529, #dd2a7b, #8134af, #515bd4)" }}
      >
        <span className="h-3 w-3 rounded-full border-2 border-white" />
      </div>
      <div className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border)] bg-white text-[13px] font-bold text-[#4285F4]">
        G
      </div>
      <div className="flex items-center gap-0.5 px-1">
        <span className="h-1 w-1 rounded-full bg-[var(--muted-2)]" />
        <span className="h-1 w-1 rounded-full bg-[var(--muted-2)]" />
        <span className="h-1 w-1 rounded-full bg-[var(--muted-2)]" />
      </div>
    </div>
  );
}

/** Compteur décoratif qui bouge comme le journal d'activité — purement visuel, sans lien avec un usage réel. */
function CompteurTokens() {
  const [tokens, setTokens] = useState(() => 2000 + Math.floor(Math.random() * 8000));

  useEffect(() => {
    let actif = true;
    let minuteur: ReturnType<typeof setTimeout>;
    function tick() {
      if (!actif) return;
      setTokens(2000 + Math.floor(Math.random() * 8000));
      minuteur = setTimeout(tick, 900 + Math.random() * 2100);
    }
    minuteur = setTimeout(tick, 900 + Math.random() * 2100);
    return () => {
      actif = false;
      clearTimeout(minuteur);
    };
  }, []);

  return (
    <p aria-hidden className="mt-2 text-center font-mono text-[11px] text-[var(--muted-2)]">
      {tokens.toLocaleString("fr-FR")} tokens utilisés
    </p>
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

  if (erreur) return null; // pas de recap plutôt qu'un bloc en erreur : la page reste utilisable

  const charge = resume !== null;
  const chiffre = (valeur: number) =>
    charge ? valeur : <span className="inline-block h-7 w-10 animate-shimmer rounded-lg align-middle" />;

  return (
    <div className="animate-fade-in-up w-full rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--card-shadow)] sm:p-6">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-stretch">
        <div className="min-w-0 flex-1">
          <JournalActivite />
          <LogosOutils />
        </div>

        <dl className="flex flex-col justify-center gap-4 lg:w-64 lg:shrink-0 lg:border-l lg:border-[var(--border)] lg:pl-6">
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-2)]">Vendeur qualifié dans votre secteur</dt>
            <dd className="mt-0.5 text-2xl font-bold text-[var(--foreground)]">{chiffre(resume?.clics ?? 0)}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-2)]">Vendeur filtré par nos 6 qualifications</dt>
            <dd className="mt-0.5 text-2xl font-bold text-[var(--foreground)]">{chiffre(resume?.resultats ?? 0)}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-2)]">Vendeur filtré souhaitant être rappelé</dt>
            <dd className="mt-0.5 flex items-baseline gap-1.5 text-2xl font-bold text-[var(--foreground)]">
              {chiffre(resume?.prospects ?? 0)}
              {charge && resume.prospects > 0 && resume.clics === 0 && resume.resultats === 0 && (
                <span className="rounded-full bg-[var(--accent-green-soft)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--accent-green)]">
                  Bonus
                </span>
              )}
            </dd>
          </div>
        </dl>

        <div className="flex shrink-0 flex-col items-center justify-center gap-1 lg:border-l lg:border-[var(--border)] lg:pl-6">
          <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-2)]">Energie IA</p>
          {charge ? <JaugeSvg valeur={resume.jaugeDepense} /> : <div className="h-[58px] w-[100px] animate-shimmer rounded-full" />}
        </div>
      </div>

      <CompteurTokens />
    </div>
  );
}
