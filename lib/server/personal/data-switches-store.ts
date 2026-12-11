import {
  assertPersonalDataCategoriesAllowed,
  isMissingTableError,
  mergePersonalDataSwitches,
  type PersonalDataCategory,
  type PersonalDataSwitchState,
} from "@/lib/personal/data-switches";
import { createClient } from "@/src/lib/supabase/server";

// Interrupteurs de partage avec l'IA (DEC-017 (c), DEC-018).
//
// Client de SESSION, jamais la cle service-role : RLS est le garde REEL. Les
// trois policies de 20261211100000 filtrent sur auth.uid() ; authenticated n'a
// que SELECT, INSERT et UPDATE, sans DELETE.
//
// Limite connue, reportee a l'etape du brief IA : un traitement sans session
// (cron) ne peut pas lire ces interrupteurs par ce client. Il faudra alors une
// lecture serveur dediee, a decider a ce moment-la.

const SWITCH_COLUMNS = "category, enabled";

type PersonalDataSwitchRow = {
  category: string;
  enabled: boolean;
};

export type PersonalDataSwitchesRead = {
  switches: PersonalDataSwitchState[];
  // false quand la table n'existe pas encore en base : toutes les categories
  // valent alors leur defaut, c'est-a-dire desactivees.
  storageAvailable: boolean;
};

// Table absente a l'ecriture : erreur typee, pour que la route reponde un
// message clair au lieu d'une erreur brute de PostgREST.
export class PersonalDataSwitchesStorageMissingError extends Error {
  constructor() {
    super("Reglage indisponible : la table personal_data_switches n'existe pas encore en base.");
    this.name = "PersonalDataSwitchesStorageMissingError";
  }
}

async function getSwitchesClient() {
  const supabase = await createClient();

  if (!supabase) {
    throw new Error("Configuration Supabase absente.");
  }

  return supabase;
}

export async function readPersonalDataSwitches(userId: string): Promise<PersonalDataSwitchesRead> {
  const supabase = await getSwitchesClient();
  const { data, error } = await supabase
    .from("personal_data_switches")
    .select(SWITCH_COLUMNS)
    .eq("user_id", userId);

  if (error) {
    if (isMissingTableError(error)) {
      return { switches: mergePersonalDataSwitches([]), storageAvailable: false };
    }

    throw new Error(error.message);
  }

  return {
    switches: mergePersonalDataSwitches((data ?? []) as PersonalDataSwitchRow[]),
    storageAvailable: true,
  };
}

export async function setPersonalDataSwitch({
  userId,
  category,
  enabled,
}: {
  userId: string;
  category: PersonalDataCategory;
  enabled: boolean;
}): Promise<PersonalDataSwitchesRead> {
  const supabase = await getSwitchesClient();
  const { error } = await supabase
    .from("personal_data_switches")
    .upsert({ user_id: userId, category, enabled }, { onConflict: "user_id,category" });

  if (error) {
    if (isMissingTableError(error)) {
      throw new PersonalDataSwitchesStorageMissingError();
    }

    throw new Error(error.message);
  }

  return readPersonalDataSwitches(userId);
}

// POINT D'APPLICATION UNIQUE. Tout envoi de donnees Personnel vers un modele
// doit passer par cette fonction avant l'envoi, avec la liste des categories
// concernees (categoryForPersonalTable donne la categorie d'une table). Elle
// leve PersonalDataCategoryDisabledError si une seule categorie est
// desactivee, inconnue ou absente (Journal, Objectifs). Table absente : toutes
// les categories valent leur defaut, desactive, donc tout est refuse.
//
// Aucun appelant aujourd'hui : aucune fonction IA n'est branchee (DEC-017).
export async function requirePersonalDataCategories(
  userId: string,
  categories: ReadonlyArray<string>,
): Promise<void> {
  const { switches } = await readPersonalDataSwitches(userId);
  assertPersonalDataCategoriesAllowed(switches, categories);
}
