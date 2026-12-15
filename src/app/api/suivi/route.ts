import { NextResponse } from "next/server";
import { connecter, connecterParEmail, progresser, archivageActif } from "@/lib/suiviServeur";
import { crmConfigure, ErreurCrm, identifierClient } from "@/lib/crm";
import { estEmailInterne } from "@/lib/equipeInterne";
import { COOKIE_CLIENT, DUREE_SESSION_S, creerSession } from "@/lib/sessionClient";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Libellé rangé dans la colonne Nom du Sheet pour un email que le CRM ne connaît pas encore : l'ingénieur le repère. */
const A_AJOUTER = "À ajouter au CRM";

/* Le site est public : sans garde-fou, n'importe qui pourrait remplir le Sheet de faux comptes. Au plus
   10 comptes créés par heure et par adresse IP (en mémoire : un redémarrage remet à zéro, sans conséquence). */
const CREATIONS_MAX = 10;
const creations = new Map<string, number[]>();
function creationAutorisee(request: Request): boolean {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "inconnue";
  const maintenant = Date.now();
  const recentes = (creations.get(ip) ?? []).filter((t) => maintenant - t < 3_600_000);
  if (recentes.length >= CREATIONS_MAX) {
    creations.set(ip, recentes);
    return false;
  }
  creations.set(ip, [...recentes, maintenant]);
  return true;
}

/** Mode de connexion : par email, relié au CRM, dès que le secret partagé est configuré. */
export async function GET() {
  return NextResponse.json({ crm: crmConfigure() });
}

function lireIdentite(corps: Record<string, unknown>): { prenom: string; email: string } | null {
  const prenom = typeof corps.prenom === "string" ? corps.prenom.trim() : "";
  const email = typeof corps.email === "string" ? corps.email.trim().toLowerCase() : "";
  if (!prenom || prenom.length > 60 || !EMAIL.test(email) || email.length > 200) return null;
  return { prenom, email };
}

export async function POST(request: Request) {
  let corps: Record<string, unknown>;
  try {
    corps = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide." }, { status: 400 });
  }

  try {
    // Étape 1 de la connexion par email : quel client du CRM a cet email ? (« Êtes-vous bien … ? »)
    if (corps.action === "identifier") {
      const id = lireIdentite(corps);
      if (!id) return NextResponse.json({ error: "Prénom et email valides requis." }, { status: 400 });
      if (estEmailInterne(id.email)) return NextResponse.json({ interne: true });
      const client = await identifierClient(id.prenom, id.email, false);
      return NextResponse.json(client ? { trouve: true, libelle: client.label } : { trouve: false });
    }

    // Étape 2 : la personne a confirmé. On ré-identifie côté serveur (le navigateur ne choisit jamais
    // le client) et on pose le cookie de session qui ouvre « Mes prospects ».
    if (corps.action === "connexion-email") {
      const id = lireIdentite(corps);
      if (!id) return NextResponse.json({ error: "Prénom et email valides requis." }, { status: 400 });
      if (estEmailInterne(id.email)) {
        const utilisateur = await connecterParEmail(id.email, id.prenom, "Équipe Squale");
        const reponse = NextResponse.json({ utilisateur, archivage: archivageActif() });
        reponse.cookies.delete(COOKIE_CLIENT);
        return reponse;
      }
      const client = await identifierClient(id.prenom, id.email, true);
      if (!client) {
        // Pas encore dans le CRM : on lui crée quand même son compte (une ligne dans le Sheet de suivi, clé =
        // l'email). Quand l'ingénieur l'ajoutera au CRM avec cet email, le lien se fait tout seul : même clé,
        // même historique de lecture. Pas de « Mes prospects » d'ici là.
        if (!creationAutorisee(request)) {
          return NextResponse.json({ error: "Trop de tentatives. Réessayez plus tard ou contactez votre ingénieur Squale." }, { status: 429 });
        }
        const utilisateur = await connecterParEmail(id.email, id.prenom, A_AJOUTER);
        const reponse = NextResponse.json({ utilisateur: { ...utilisateur, crm: false }, archivage: archivageActif() });
        reponse.cookies.delete(COOKIE_CLIENT);
        return reponse;
      }
      const utilisateur = await connecterParEmail(id.email, id.prenom, client.label);
      const reponse = NextResponse.json({ utilisateur: { ...utilisateur, crm: true }, archivage: archivageActif() });
      reponse.cookies.set(COOKIE_CLIENT, creerSession(client.clientKey, id.email), {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: DUREE_SESSION_S,
      });
      return reponse;
    }

    if (corps.action === "deconnexion") {
      const reponse = NextResponse.json({ ok: true });
      reponse.cookies.delete(COOKIE_CLIENT);
      return reponse;
    }

    // Ancienne connexion par prénom et nom : seulement tant que le CRM n'est pas relié.
    if (corps.action === "connexion") {
      if (crmConfigure()) {
        return NextResponse.json({ error: "Connectez-vous avec votre prénom et votre email." }, { status: 400 });
      }
      const prenom = typeof corps.prenom === "string" ? corps.prenom.trim() : "";
      const nom = typeof corps.nom === "string" ? corps.nom.trim() : "";
      if (!prenom || !nom || prenom.length > 60 || nom.length > 60) {
        return NextResponse.json({ error: "Prénom et nom requis." }, { status: 400 });
      }
      const { utilisateur, rapproche } = await connecter(prenom, nom);
      return NextResponse.json({ utilisateur, rapproche, archivage: archivageActif() });
    }

    if (corps.action === "progression") {
      const cle = typeof corps.cle === "string" ? corps.cle : "";
      const page = typeof corps.page === "string" ? corps.page : "";
      const pourcentage = Number(corps.pourcentage);
      if (!cle || !page || !Number.isFinite(pourcentage)) {
        return NextResponse.json({ error: "Paramètres invalides." }, { status: 400 });
      }
      const utilisateur = await progresser(cle, page, pourcentage);
      if (!utilisateur) return NextResponse.json({ error: "Utilisateur inconnu." }, { status: 404 });
      return NextResponse.json({ utilisateur });
    }

    return NextResponse.json({ error: "Action inconnue." }, { status: 400 });
  } catch (error) {
    console.error("[/api/suivi]", error);
    if (error instanceof ErreurCrm) {
      return NextResponse.json({ error: "Connexion au suivi client impossible pour le moment. Réessayez dans un instant." }, { status: 502 });
    }
    return NextResponse.json({ error: "Le suivi est momentanément indisponible." }, { status: 502 });
  }
}
