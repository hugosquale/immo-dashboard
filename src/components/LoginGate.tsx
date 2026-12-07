"use client";

import { useState } from "react";
import { useSuivi } from "./SuiviProvider";

const CHAMP =
  "w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3.5 text-[15px] text-[var(--foreground)] outline-none transition placeholder:text-[var(--muted-2)] focus:border-[var(--accent-blue)] focus:ring-2 focus:ring-[var(--accent-blue-soft)]";

const MESSAGE_INGENIEUR = "Nous n'avons pas pu vous identifier. Contactez votre ingénieur Squale pour accéder à votre espace.";

function Cadre({ children, onSubmit }: { children: React.ReactNode; onSubmit?: (e: React.FormEvent) => void }) {
  return (
    <div className="tech-grid relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-12">
      <div className="glow-card animate-fade-in-up relative w-full max-w-md">
        <form onSubmit={onSubmit ?? ((e) => e.preventDefault())} className="gradient-panel rounded-[23px] p-7 sm:p-9">
          {children}
        </form>
      </div>
    </div>
  );
}

function Titre({ avant, accent }: { avant: string; accent: string }) {
  return (
    <h1 className="text-center text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-[28px]">
      {avant}{" "}
      <span className="bg-gradient-to-r from-[#3d9dff] to-[#0055b4] bg-clip-text text-transparent">{accent}</span>
    </h1>
  );
}

function Champ(props: React.InputHTMLAttributes<HTMLInputElement> & { label: string; id: string }) {
  const { label, id, ...rest } = props;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-[var(--muted)]">
        {label}
      </label>
      <input id={id} {...rest} className={CHAMP} />
    </div>
  );
}

/** Connexion reliée au CRM : prénom + email, puis « Êtes-vous bien … ? ». */
function ConnexionEmail() {
  const { identifier, connecterEmail } = useSuivi();
  const [prenom, setPrenom] = useState("");
  const [email, setEmail] = useState("");
  const [libelle, setLibelle] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const valide = prenom.trim().length > 0 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  async function executer(action: () => Promise<void>) {
    setErreur(null);
    setEnvoi(true);
    try {
      await action();
    } catch (err) {
      setErreur(err instanceof Error ? err.message : "Connexion impossible.");
    } finally {
      setEnvoi(false);
    }
  }

  function soumettre(e: React.FormEvent) {
    e.preventDefault();
    if (!valide || envoi) return;
    void executer(async () => {
      const r = await identifier(prenom.trim(), email.trim());
      if (r.interne) return connecterEmail(prenom.trim(), email.trim());
      if (r.trouve && r.libelle) setLibelle(r.libelle);
      // Pas encore dans le CRM : le compte est créé quand même, le lien se fera quand l'ingénieur l'ajoutera.
      else return connecterEmail(prenom.trim(), email.trim());
    });
  }

  function refuser() {
    // « Ce n'est pas moi » : retour au tout début, avec le message
    setLibelle(null);
    setPrenom("");
    setEmail("");
    setErreur(MESSAGE_INGENIEUR);
  }

  if (libelle) {
    return (
      <Cadre>
        <Titre avant="Êtes-vous bien" accent={`${libelle} ?`} />
        <div className="mt-8 flex flex-col gap-3">
          <button
            type="button"
            disabled={envoi}
            onClick={() => void executer(() => connecterEmail(prenom.trim(), email.trim()))}
            className="btn-primary rounded-xl px-6 py-4 text-base font-bold"
          >
            {envoi ? "Connexion…" : "Oui, c'est moi"}
          </button>
          <button
            type="button"
            disabled={envoi}
            onClick={refuser}
            className="rounded-xl border border-[var(--border)] px-6 py-3.5 text-sm font-semibold text-[var(--muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]"
          >
            Non, ce n&apos;est pas moi
          </button>
          {erreur && <p className="text-center text-xs text-[var(--danger)]">{erreur}</p>}
        </div>
      </Cadre>
    );
  }

  return (
    <Cadre onSubmit={soumettre}>
      <Titre avant="Pour vous connecter, entrez votre" accent="prénom et email" />
      <p className="mt-3 text-center text-sm leading-relaxed text-[var(--muted)]">
        L&apos;email que vous avez donné à Squale : il ouvre votre espace client.
      </p>
      <div className="mt-7 flex flex-col gap-4">
        <Champ
          id="prenom"
          label="Prénom"
          autoComplete="given-name"
          autoFocus
          placeholder="Ex : Michel"
          value={prenom}
          onChange={(e) => setPrenom(e.target.value)}
        />
        <Champ
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="Ex : michel.dupont@gmail.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button type="submit" disabled={!valide || envoi} className="btn-primary mt-2 rounded-xl px-6 py-4 text-base font-bold">
          {envoi ? "Vérification…" : "Accéder à Squale Assistant"}
        </button>
        {erreur && <p className="text-center text-xs leading-relaxed text-[var(--danger)]">{erreur}</p>}
      </div>
    </Cadre>
  );
}

/** Ancienne connexion par prénom + nom, tant que le CRM n'est pas relié. */
function ConnexionNom() {
  const { connecter } = useSuivi();
  const [prenom, setPrenom] = useState("");
  const [nom, setNom] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const valide = prenom.trim().length > 0 && nom.trim().length > 0;

  async function soumettre(e: React.FormEvent) {
    e.preventDefault();
    if (!valide || envoi) return;
    setErreur(null);
    setEnvoi(true);
    try {
      await connecter(prenom, nom);
    } catch (err) {
      setErreur(err instanceof Error ? err.message : "Connexion impossible.");
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <Cadre onSubmit={soumettre}>
      <Titre avant="Pour vous connecter, entrez votre" accent="nom et prénom" />
      <p className="mt-3 text-center text-sm leading-relaxed text-[var(--muted)]">
        Votre lecture des recommandations est enregistrée sous votre nom.
      </p>
      <div className="mt-7 flex flex-col gap-4">
        <Champ
          id="prenom"
          label="Prénom"
          autoComplete="given-name"
          autoFocus
          placeholder="Ex : Michel"
          value={prenom}
          onChange={(e) => setPrenom(e.target.value)}
        />
        <Champ id="nom" label="Nom" autoComplete="family-name" placeholder="Ex : Dupont" value={nom} onChange={(e) => setNom(e.target.value)} />
        <button type="submit" disabled={!valide || envoi} className="btn-primary mt-2 rounded-xl px-6 py-4 text-base font-bold">
          {envoi ? "Connexion…" : "Accéder à Squale Assistant"}
        </button>
        {erreur && <p className="text-center text-xs text-[var(--danger)]">{erreur}</p>}
      </div>
    </Cadre>
  );
}

export default function LoginGate() {
  const { modeCrm } = useSuivi();
  return modeCrm ? <ConnexionEmail /> : <ConnexionNom />;
}
