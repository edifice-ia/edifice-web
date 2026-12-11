import { NextResponse } from "next/server";
import { parsePersonalDataSwitchUpdate } from "@/lib/personal/data-switches";
import {
  PersonalDataSwitchesStorageMissingError,
  readPersonalDataSwitches,
  setPersonalDataSwitch,
} from "@/lib/server/personal/data-switches-store";
import { authorizeCockpitApiAccess } from "@/src/lib/auth/api-guards";

export const runtime = "nodejs";

// Interrupteurs de partage avec l'IA (DEC-017 (c), DEC-018).
//
// Garde DEC-007 sur les deux handlers, via authorizeCockpitApiAccess(). L'acces
// aux lignes est en plus tenu par RLS, le store utilisant le client de
// session. Les reponses 500 ne renvoient jamais le message brut de la base :
// il est journalise cote serveur seulement.

export async function GET() {
  const { user, response } = await authorizeCockpitApiAccess();

  if (!user) {
    return response;
  }

  try {
    const result = await readPersonalDataSwitches(user.id);

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error("[Personal Data Switches] lecture echouee", {
      message: error instanceof Error ? error.message : "Erreur inconnue.",
    });
    return NextResponse.json(
      { error: "Lecture des réglages de partage indisponible." },
      { status: 500 },
    );
  }
}

export async function PUT(request: Request) {
  const { user, response } = await authorizeCockpitApiAccess();

  if (!user) {
    return response;
  }

  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Requete invalide: JSON attendu." }, { status: 400 });
  }

  const parsed = parsePersonalDataSwitchUpdate(payload);

  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const result = await setPersonalDataSwitch({
      userId: user.id,
      category: parsed.category,
      enabled: parsed.enabled,
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    if (error instanceof PersonalDataSwitchesStorageMissingError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }

    console.error("[Personal Data Switches] ecriture echouee", {
      category: parsed.category,
      message: error instanceof Error ? error.message : "Erreur inconnue.",
    });
    return NextResponse.json(
      { error: "Enregistrement du réglage de partage indisponible." },
      { status: 500 },
    );
  }
}
