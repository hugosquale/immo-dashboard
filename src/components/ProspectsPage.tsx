"use client";

import { useEffect, useMemo, useState } from "react";
import KpiRecap from "./KpiRecap";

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
  note: string;
}

const ETAPES: { cle: Etape; label: string }[] = [
  { cle: "repondu", label: "A répondu" },
  { cle: "rdv", label: "Rendez-vous fixé" },
  { cle: "mandat", label: "Mandat signé" },
  { cle: "vente", label: "Vente réalisée" },
];

/** Aperçu pour l'équipe interne : des prospects inventés (noms, numéros et emails fictifs), rien n'est enregistré. */
export const PROSPECTS_FICTIFS: Prospect[] = [
  {
    leadKey: "demo-1", date: "05/12/2026 10:42:18", nom: "Camille Exemple", telephone: "06 00 00 00 01", email: "camille.exemple@example.com",
    typeBien: "Maison", superficie: "120 m²", ville: "Ville-Exemple", localisation: "Quartier des Tilleuls", distanceKm: 6.4,
    projetVente: "Dans les 3 mois", disponibilite: "En soirée", typeLead: "Vendeur", source: "Facebook", motif: "", livraison: "",
    steps: { repondu: true, rdv: true, mandat: null, vente: null },
    note: "Rendez-vous prévu jeudi à 14h chez eux. Ils hésitent encore entre deux agences, à relancer lundi pour savoir s'ils ont décidé.",
  },
  {
    leadKey: "demo-2", date: "03/12/2026 16:05:51", nom: "Dominique Modèle", telephone: "06 00 00 00 02", email: "dominique.modele@example.com",
    typeBien: "Appartement", superficie: "68 m²", ville: "Exempleville", localisation: "Centre-ville", distanceKm: 12.1,
    projetVente: "Dès que possible", disponibilite: "Toute la journée", typeLead: "Vendeur", source: "Facebook", motif: "", livraison: "",
    steps: { repondu: true, rdv: true, mandat: true, vente: null },
    note: "Mandat signé en exclusivité.",
  },
  {
    leadKey: "demo-3", date: "28/11/2026 09:12:07", nom: "Alex Fictif", telephone: "06 00 00 00 03", email: "alex.fictif@example.com",
    typeBien: "Terrain", superficie: "850 m²", ville: "Démoville", localisation: "Lotissement du Lac", distanceKm: 18.9,
    projetVente: "Dans l'année", disponibilite: "Le week-end", typeLead: "Vendeur", source: "Facebook", motif: "", livraison: "",
    steps: { repondu: false, rdv: null, mandat: null, vente: null },
    note: "",
  },
  {
    leadKey: "demo-4", date: "19/11/2026 14:30:44", nom: "Sam Test", telephone: "06 00 00 00 04", email: "",
    typeBien: "Maison", superficie: "95 m²", ville: "Testcity", localisation: "", distanceKm: null,
    projetVente: "", disponibilite: "", typeLead: "Vendeur", source: "Facebook", motif: "", livraison: "",
    steps: { repondu: null, rdv: null, mandat: null, vente: null },
    note: "",
  },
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

/** Note libre du client sur ce prospect : enregistrée quand il quitte le champ. */
function NoteChamp({ valeur, onEnregistrer }: { valeur: string; onEnregistrer: (note: string) => Promise<boolean> }) {
  const [texte, setTexte] = useState(valeur);
  const [etat, setEtat] = useState<"" | "envoi" | "ok" | "erreur">("");
  async function enregistrer() {
    if (texte.trim() === valeur.trim()) return;
    setEtat("envoi");
    setEtat((await onEnregistrer(texte)) ? "ok" : "erreur");
  }
  return (
    <div className="mt-1 flex flex-col gap-1.5 border-t border-[var(--border)] pt-3">
      <label className="flex items-center justify-between text-sm font-semibold text-[var(--foreground)]">
        Note
        <span className="text-xs font-normal text-[var(--muted)]">
          {etat === "envoi" ? "Enregistrement…" : etat === "ok" ? "Enregistré ✓" : etat === "erreur" ? "Non enregistré, réessayez" : ""}
        </span>
      </label>
      <textarea
        value={texte}
        onChange={(e) => {
          setTexte(e.target.value);
          setEtat("");
        }}
        onBlur={enregistrer}
        maxLength={2000}
        rows={3}
        placeholder="Écrivez ce que vous voulez sur ce prospect…"
        className="w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--accent-blue)]"
      />
    </div>
  );
}

function CarteProspect({ p, onEtape, onNote }: { p: Prospect; onEtape: (etape: Etape, v: boolean | null) => void; onNote: (note: string) => Promise<boolean> }) {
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
          <NoteChamp valeur={p.note} onEnregistrer={onNote} />
        </div>
      </div>
    </li>
  );
}

/** « Mes prospects » : les prospects livrés par Squale à l'agence du client, avec leur suivi. */
export default function ProspectsPage({ onSessionExpiree, apercu = false }: { onSessionExpiree: () => void; /** Équipe interne : prospects fictifs, rien n'est lu ni enregistré. */ apercu?: boolean }) {
  const [prospects, setProspects] = useState<Prospect[] | null>(apercu ? PROSPECTS_FICTIFS : null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [alerte, setAlerte] = useState<string | null>(null);
  const [recherche, setRecherche] = useState("");
  const [expiree, setExpiree] = useState(false);

  useEffect(() => {
    if (apercu) return;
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
  }, [apercu]);

  function changerEtape(leadKey: string, etape: Etape, valeur: boolean | null) {
    const avant = prospects?.find((p) => p.leadKey === leadKey)?.steps[etape] ?? null;
    const appliquer = (v: boolean | null) =>
      setProspects((liste) => liste?.map((p) => (p.leadKey === leadKey ? { ...p, steps: { ...p.steps, [etape]: v } } : p)) ?? null);
    appliquer(valeur);
    setAlerte(null);
    if (apercu) return; // aperçu : les clics ne changent que l'écran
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

  /** Enregistre la note d'un prospect ; renvoie false si l'enregistrement a échoué. */
  async function changerNote(leadKey: string, note: string): Promise<boolean> {
    setAlerte(null);
    if (apercu) {
      setProspects((liste) => liste?.map((p) => (p.leadKey === leadKey ? { ...p, note } : p)) ?? null);
      return true;
    }
    try {
      const r = await fetch("/api/prospects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadKey, note }),
      });
      if (r.status === 401) setExpiree(true);
      if (!r.ok) throw new Error();
      setProspects((liste) => liste?.map((p) => (p.leadKey === leadKey ? { ...p, note } : p)) ?? null);
      return true;
    } catch {
      return false;
    }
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

      <div className="mb-6">
        <KpiRecap apercu={apercu} />
      </div>

      {apercu && (
        <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Aperçu réservé à l&apos;équipe Squale : ces prospects sont fictifs et rien n&apos;est enregistré. Un client connecté avec son email voit ses vrais prospects.
        </p>
      )}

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
            <CarteProspect key={p.leadKey} p={p} onEtape={(etape, v) => changerEtape(p.leadKey, etape, v)} onNote={(note) => changerNote(p.leadKey, note)} />
          ))}
        </ul>
      )}
    </div>
  );
}
