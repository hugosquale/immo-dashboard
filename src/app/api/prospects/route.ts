import { NextResponse, type NextRequest } from "next/server";
import { appelCrm, ErreurCrm, ETAPES, type Etape, type ProspectCrm } from "@/lib/crm";
import { COOKIE_CLIENT, lireSession } from "@/lib/sessionClient";

/* « Mes prospects » : la liste vient du CRM, pour le client du cookie de
   session (jamais d'un paramètre envoyé par le navigateur). */

function session(request: NextRequest) {
  return lireSession(request.cookies.get(COOKIE_CLIENT)?.value);
}

function erreur(e: unknown) {
  console.error("[/api/prospects]", e);
  const statut = e instanceof ErreurCrm && e.statut === 404 ? 404 : 502;
  return NextResponse.json(
    { error: statut === 404 ? "Compte introuvable. Contactez votre ingénieur." : "Vos prospects sont momentanément indisponibles. Réessayez dans un instant." },
    { status: statut }
  );
}

export async function GET(request: NextRequest) {
  const s = session(request);
  if (!s) return NextResponse.json({ error: "Session expirée : reconnectez-vous." }, { status: 401 });
  try {
    const data = await appelCrm<{
      agency: string | null;
      prospects: ProspectCrm[];
      stats: { jaugeDepense: number; clics: number; resultats: number };
    }>(`/api/assistant/prospects?clientKey=${encodeURIComponent(s.k)}`);
    return NextResponse.json(
      { agence: data.agency, prospects: data.prospects, stats: data.stats },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    return erreur(e);
  }
}

export async function POST(request: NextRequest) {
  const s = session(request);
  if (!s) return NextResponse.json({ error: "Session expirée : reconnectez-vous." }, { status: 401 });
  const corps = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const leadKey = typeof corps?.leadKey === "string" ? corps.leadKey : "";
  const step = corps?.step as Etape;
  const value = corps?.value;
  // Soit la note libre du prospect, soit une étape (oui / non).
  const note = typeof corps?.note === "string" && corps?.step === undefined ? corps.note : null;
  if (!leadKey) return NextResponse.json({ error: "Paramètres invalides." }, { status: 400 });
  if (note !== null) {
    if (note.length > 4000) return NextResponse.json({ error: "Note trop longue." }, { status: 400 });
  } else if (!ETAPES.includes(step) || !(value === true || value === false || value === null)) {
    return NextResponse.json({ error: "Paramètres invalides." }, { status: 400 });
  }
  try {
    await appelCrm("/api/assistant/prospects", {
      method: "POST",
      corps: note !== null ? { clientKey: s.k, leadKey, note } : { clientKey: s.k, leadKey, step, value },
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return erreur(e);
  }
}
