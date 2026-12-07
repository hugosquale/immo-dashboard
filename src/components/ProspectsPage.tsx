"use client";

import { useEffect, useMemo, useState } from "react";

type Etape = "repondu" | "rdv" | "mandat" | "vente";

interface Prospect {
  leadKey: string;
  date: string;
  nom: string;
  telephone: string;
  email: string;
  typeBien: string;
  superficie: string;
  ville: string;
  localisation: string;
  distanceKm: number | null;
  projetVente: string;
  disponibilite: string;
  typeLead: string;
  source: string;
  motif: string;
  livraison: string;
  steps: Record<Etape, boolean | null>;
}

const ETAPES: { cle: Etape; label: string }[] = [
  { cle: "repondu", label: "A répondu" },
  { cle: "rdv", label: "Rendez-vous fixé" },
  { cle: "mandat", label: "Mandat signé" },
  { cle: "vente", label: "Vente réalisée" },
];

/** « 21/08/2026 13:40:02 » → « 21/08/2026 ». */
const jour = (date: string) => date.split(" ")[0];

const normaliser = (v: string) =>
  v
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

/** Oui / Non : un clic sur le choix actif l'efface (pas encore renseigné). */
function OuiNon({ valeur, onChange }: { valeur: boolean | null; onChange: (v: boolean | null) => void }) {
  const bouton = (v: boolean, label: string, actif: string) => (
    <button
      type="button"
      onClick={() => onChange(valeur === v ? null : v)}
      aria-pressed={valeur === v}
      className={`min-w-[3.25rem] rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
        valeur === v ? actif : "border-[var(--border)] text-[var(--muted)] hover:border-[var(--accent-blue)] hover:text-[var(--foreground)]"
      }`}
    >
      {label}
    </button>
  );
  return (
    <div className="flex gap-1.5">
      {bouton(true, "Oui", "border-emerald-500 bg-emerald-500 text-white")}
      {bouton(false, "Non", "border-rose-500 bg-rose-500 text-white")}
    </div>
  );
}

function Detail({ label, valeur }: { label: string; valeur: string }) {
  if (!valeur) return null;
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-2)]">{label}</dt>
      <dd className="mt-0.5 break-words text-sm text-[var(--foreground)]">{valeur}</dd>
    </div>
  );
}

function CarteProspect({ p, onEtape }: { p: Prospect; onEtape: (etape: Etape, v: boolean | null) => void }) {
  return (
    <li className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--card-shadow)]">
      <div className="flex flex-col gap-5 lg:flex-row lg:gap-8">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-lg font-bold tracking-tight text-[var(--foreground)]">{p.nom || "Prospect"}</h3>
            <span className="text-xs text-[var(--muted)]">Envoyé le {jour(p.date)}</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-2 text-sm">
            {p.telephone && (
              <a href={`tel:${p.telephone.replace(/\s/g, "")}`} className="rounded-lg bg-[var(--accent-blue-soft)] px-3 py-1.5 font-semibold text-[var(--accent-blue)]">
                📞 {p.telephone}
              </a>
            )}
            {p.email && (
              <a href={`mailto:${p.email}`} className="break-all rounded-lg bg-[var(--surface-2)] px-3 py-1.5 text-[var(--muted)] hover:text-[var(--foreground)]">
                ✉️ {p.email}
              </a>
            )}
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-x-5 gap-y-3 sm:grid-cols-3">
            <Detail label="Ville" valeur={p.ville} />
            <Detail label="Localisation" valeur={p.localisation} />
            <Detail label="Distance" valeur={p.distanceKm !== null ? `${p.distanceKm} km` : ""} />
            <Detail label="Type de bien" valeur={p.typeBien} />
            <Detail label="Superficie" valeur={p.superficie} />
            <Detail label="Projet de vente" valeur={p.projetVente} />
            <Detail label="Disponibilité" valeur={p.disponibilite} />
            <Detail label="Motif" valeur={p.motif} />
            <Detail label="Type de lead" valeur={p.typeLead} />
            <Detail label="Livraison" valeur={p.livraison} />
            <Detail label="Source" valeur={p.source} />
          </dl>
        </div>

        <div className="flex shrink-0 flex-col gap-2.5 border-t border-[var(--border)] pt-4 lg:w-72 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          {ETAPES.map((e) => (
            <div key={e.cle} className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold text-[var(--foreground)]">{e.label}</span>
              <OuiNon valeur={p.steps[e.cle]} onChange={(v) => onEtape(e.cle, v)} />
            </div>
          ))}
        </div>
      </div>
    </li>
  );
}

/** « Mes prospects » : les prospects livrés par Squale à l'agence du client, avec leur suivi. */
export default function ProspectsPage({ onSessionExpiree }: { onSessionExpiree: () => void }) {
  const [prospects, setProspects] = useState<Prospect[] | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [alerte, setAlerte] = useState<string | null>(null);
  const [recherche, setRecherche] = useState("");
  const [expiree, setExpiree] = useState(false);

  useEffect(() => {
    let actif = true;
    fetch("/api/prospects", { cache: "no-store" })
      .then(async (r) => {
        const d = await r.json().catch(() => null);
        if (!actif) return;
        if (r.status === 401) setExpiree(true);
        if (!r.ok) throw new Error(d?.error ?? "Vos prospects sont momentanément indisponibles.");
        setProspects(d.prospects as Prospect[]);
      })
      .catch((e) => actif && setErreur(e instanceof Error ? e.message : "Vos prospects sont momentanément indisponibles."));
    return () => {
      actif = false;
    };
  }, []);

  function changerEtape(leadKey: string, etape: Etape, valeur: boolean | null) {
    const avant = prospects?.find((p) => p.leadKey === leadKey)?.steps[etape] ?? null;
    const appliquer = (v: boolean | null) =>
      setProspects((liste) => liste?.map((p) => (p.leadKey === leadKey ? { ...p, steps: { ...p.steps, [etape]: v } } : p)) ?? null);
    appliquer(valeur);
    setAlerte(null);
    fetch("/api/prospects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ leadKey, step: etape, value: valeur }),
    })
      .then(async (r) => {
        if (r.status === 401) setExpiree(true);
        if (!r.ok) throw new Error((await r.json().catch(() => null))?.error ?? "Enregistrement impossible.");
      })
      .catch((e) => {
        appliquer(avant);
        setAlerte(e instanceof Error ? e.message : "Enregistrement impossible.");
      });
  }

  const visibles = useMemo(() => {
    const q = normaliser(recherche.trim());
    if (!prospects || !q) return prospects ?? [];
    return prospects.filter((p) => normaliser(`${p.nom} ${p.ville} ${p.telephone} ${p.email} ${p.localisation}`).includes(q));
  }, [prospects, recherche]);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-8">
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-blue)]">Mon espace</p>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">Mes prospects</h1>
          {prospects && (
            <p className="mt-1 text-sm text-[var(--muted)]">
              {prospects.length} prospect{prospects.length > 1 ? "s" : ""} envoyé{prospects.length > 1 ? "s" : ""} par Squale
            </p>
          )}
        </div>
        {prospects && prospects.length > 0 && (
          <input
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            placeholder="Rechercher un nom, une ville, un numéro…"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2.5 text-sm text-[var(--foreground)] outline-none focus:border-[var(--accent-blue)] sm:w-72"
          />
        )}
      </header>

      {alerte && <p className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{alerte}</p>}

      {expiree ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
          <p className="text-sm text-[var(--muted)]">Votre session a expiré. Reconnectez-vous pour retrouver vos prospects.</p>
          <button type="button" onClick={onSessionExpiree} className="btn-primary mt-4 rounded-xl px-6 py-3 text-sm font-bold">
            Me reconnecter
          </button>
        </div>
      ) : erreur ? (
        <p className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--muted)]">{erreur}</p>
      ) : !prospects ? (
        <div className="flex items-center justify-center gap-3 py-16 text-sm text-[var(--muted)]">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--border)] border-t-[var(--accent-blue)]" />
          Chargement de vos prospects…
        </div>
      ) : prospects.length === 0 ? (
        <p className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--muted)]">
          Aucun prospect pour le moment. Ils apparaîtront ici dès que Squale vous en enverra.
        </p>
      ) : visibles.length === 0 ? (
        <p className="py-10 text-center text-sm text-[var(--muted)]">Aucun prospect ne correspond à « {recherche} ».</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {visibles.map((p) => (
            <CarteProspect key={p.leadKey} p={p} onEtape={(etape, v) => changerEtape(p.leadKey, etape, v)} />
          ))}
        </ul>
      )}
    </div>
  );
}
