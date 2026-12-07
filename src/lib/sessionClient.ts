/* Session d'un client identifié par le CRM : un cookie httpOnly signé
   (HMAC), posé par le serveur après confirmation (« Êtes-vous bien … ? »).
   Le navigateur ne peut donc pas choisir la clé client dont il lit les
   prospects : elle vient toujours de l'email confirmé. */

import crypto from "node:crypto";
import { secretSession } from "./crm";

export const COOKIE_CLIENT = "squale-client";
export const DUREE_SESSION_S = 365 * 24 * 3600;

export interface SessionClient {
  /** Clé client du CRM. */
  k: string;
  /** Email saisi. */
  e: string;
  /** Expiration (ms). */
  x: number;
}

function signer(charge: string): string {
  return crypto.createHmac("sha256", secretSession()).update(charge).digest("base64url");
}

export function creerSession(clientKey: string, email: string): string {
  const charge = Buffer.from(
    JSON.stringify({ k: clientKey, e: email, x: Date.now() + DUREE_SESSION_S * 1000 } satisfies SessionClient)
  ).toString("base64url");
  return `${charge}.${signer(charge)}`;
}

export function lireSession(valeur: string | undefined): SessionClient | null {
  if (!valeur) return null;
  const [charge, signature] = valeur.split(".");
  if (!charge || !signature) return null;
  const attendu = Buffer.from(signer(charge));
  const recu = Buffer.from(signature);
  if (attendu.length !== recu.length || !crypto.timingSafeEqual(attendu, recu)) return null;
  try {
    const s = JSON.parse(Buffer.from(charge, "base64url").toString("utf-8")) as SessionClient;
    return s.k && s.x > Date.now() ? s : null;
  } catch {
    return null;
  }
}
