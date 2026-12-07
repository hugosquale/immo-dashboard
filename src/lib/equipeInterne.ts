import { cleIdentite } from "./identite";

/**
 * Membres de l'équipe interne : accès à l'outil comme n'importe qui, mais
 * aucune trace de leur usage n'est conservée (ni Google Sheets, ni mémoire,
 * ni journal, ni panneau d'administration) — ce ne sont pas des clients
 * soumis à la garantie de lecture des recommandations.
 *
 * Pour ajouter quelqu'un : une ligne cleIdentite("Prénom", "Nom"). La
 * correspondance est exacte (accents/casse normalisés comme partout
 * ailleurs), mais sans tolérance aux fautes de frappe — à la différence du
 * rapprochement utilisé pour les clients, cette liste reste volontairement
 * stricte.
 */
const EQUIPE_INTERNE = new Set<string>([
  cleIdentite("Marwan", "Salih"),
  cleIdentite("Tristan", "Cordier"),
  cleIdentite("Hugo", "Venant"),
]);

/** Domaines des adresses de l'équipe (connexion par email, quand le CRM est relié). */
const DOMAINES_INTERNES = ["squaleimmobilier.com", "squale.ai"];

export function estEmailInterne(email: string): boolean {
  const domaine = email.trim().toLowerCase().split("@")[1] ?? "";
  return DOMAINES_INTERNES.includes(domaine);
}

/** Clé d'identité d'une connexion par email (voir connecterParEmail). */
export function cleEmail(email: string): string {
  return `mail:${email.trim().toLowerCase()}`;
}

export function estEquipeInterne(cle: string): boolean {
  if (cle.startsWith("mail:")) return estEmailInterne(cle.slice(5));
  return EQUIPE_INTERNE.has(cle);
}
