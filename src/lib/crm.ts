/* Lien avec le CRM Squale (application séparée) : identification d'un
   client par son email et liste de ses prospects. Appels de serveur à
   serveur uniquement, avec un secret partagé — le navigateur ne parle
   jamais au CRM.

   - CRM_API_SECRET : même valeur que ASSISTANT_API_SECRET côté CRM. Absent,
     l'assistant garde l'ancienne connexion par prénom et nom.
   - CRM_API_URL (facultatif) : adresse du CRM, par défaut celle de prod. */

const URL_PAR_DEFAUT = "https://squale-crm-production.up.railway.app";

function secret(): string {
  return process.env.CRM_API_SECRET?.trim() ?? "";
}

export function crmConfigure(): boolean {
  return secret().length >= 16;
}

/** Secret de signature du cookie de session client, dérivé du secret partagé. */
export function secretSession(): string {
  return `${secret()}|session-assistant`;
}

export class ErreurCrm extends Error {
  constructor(
    message: string,
    public statut: number
  ) {
    super(message);
  }
}

export async function appelCrm<T>(chemin: string, init: { method?: "GET" | "POST"; corps?: unknown } = {}): Promise<T> {
  if (!crmConfigure()) throw new ErreurCrm("Lien avec le CRM non configuré.", 503);
  const base = (process.env.CRM_API_URL?.trim() || URL_PAR_DEFAUT).replace(/\/+$/, "");
  const reponse = await fetch(`${base}${chemin}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${secret()}`,
      ...(init.corps !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: init.corps !== undefined ? JSON.stringify(init.corps) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  const data = (await reponse.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!reponse.ok || !data) throw new ErreurCrm(data?.error ?? `CRM indisponible (${reponse.status}).`, reponse.status);
  return data;
}

export interface ClientCrm {
  clientKey: string;
  nomClient: string;
  agence: string;
  label: string;
}

/**
 * Le client du suivi dont c'est l'email, ou — à défaut — un client unique très probablement le même
 * (nom/agence proches) : dans ce second cas, le CRM répond quand même avec un `label`, pour que
 * l'appelant pose la question « Êtes-vous bien … ? » avant toute connexion, comme pour un email exact.
 *
 * `confirmer` doit valoir `true` uniquement sur l'appel qui suit un « Oui, c'est moi » de la personne :
 * c'est seulement alors que le CRM mémorise ce rapprochement sur la fiche du client (pour qu'il/elle
 * se reconnecte directement la prochaine fois). Sur le premier appel, qui sert seulement à poser la
 * question, `confirmer` doit valoir `false`.
 */
export async function identifierClient(prenom: string, email: string, confirmer: boolean): Promise<ClientCrm | null> {
  const r = await appelCrm<{ found: boolean; client?: ClientCrm }>("/api/assistant/identifier", {
    method: "POST",
    corps: { prenom, email, confirmer },
  });
  return r.found && r.client ? r.client : null;
}

export type Etape = "repondu" | "rdv" | "mandat" | "vente";
export const ETAPES: Etape[] = ["repondu", "rdv", "mandat", "vente"];

export interface ProspectCrm {
  leadKey: string;
  date: string;
  nom: string;
  telephone: string;
  email: string;
  statut: string;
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
  /** Note libre du client sur ce prospect. */
  note: string;
}
