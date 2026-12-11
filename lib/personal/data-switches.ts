// Interrupteurs de partage avec l'IA, par categorie de donnees du pole
// Personnel (DEC-017 (c), DEC-018). Module sans I/O, partage client et serveur.
//
// Sens, et rien d'autre : une categorie desactivee reste visible et utilisable
// dans l'application, mais aucune donnee de cette categorie ne part vers un
// modele. Aucune suppression, aucune coupure de synchronisation, aucun
// masquage. Ce n'est pas la couche de configuration de DEC-009.

export type PersonalDataCategory =
  | "habits"
  | "tasks"
  | "notes"
  | "calendar"
  | "sport"
  | "health";

// Meme liste que la contrainte personal_data_switches_category_known de la
// migration 20261211100000. Les deux doivent rester alignees.
export const PERSONAL_DATA_CATEGORIES: ReadonlyArray<{
  id: PersonalDataCategory;
  label: string;
  description: string;
}> = [
  { id: "habits", label: "Habitudes", description: "Habitudes et réalisations cochées." },
  { id: "tasks", label: "Tâches", description: "Tâches, échéances et statuts." },
  { id: "notes", label: "Notes", description: "Contenu des notes." },
  { id: "calendar", label: "Calendrier", description: "Événements Google Calendar synchronisés." },
  { id: "sport", label: "Sport", description: "Activités sportives (aucune donnée aujourd'hui)." },
  {
    id: "health",
    label: "Santé",
    description: "Sommeil, variabilité cardiaque, stress, Body Battery (aucune donnée aujourd'hui).",
  },
];

// Defaut cote serveur, applique a toute categorie sans choix enregistre : les
// six sont desactivees, sante comprise (choix du porteur du projet, DEC-018).
// Rien ne part vers un modele sans un geste explicite.
export const PERSONAL_DATA_SWITCH_DEFAULTS: Readonly<Record<PersonalDataCategory, boolean>> = {
  habits: false,
  tasks: false,
  notes: false,
  calendar: false,
  sport: false,
  health: false,
};

// Correspondance table -> categorie. Toute table absente de cette liste n'a
// pas de categorie et est TOUJOURS refusee : c'est le cas, delibere, de
// personal_journal_entries, personal_journal_categories,
// personal_journal_entry_categories et personal_goals (Journal et Objectifs,
// sans categorie jusqu'a decision). La table Garmin est classee entiere en
// sante : la categorie la plus sensible l'emporte.
export const PERSONAL_DATA_TABLE_CATEGORIES: Readonly<Record<string, PersonalDataCategory>> = {
  personal_habits: "habits",
  personal_habit_completions: "habits",
  personal_tasks: "tasks",
  personal_notes: "notes",
  personal_calendar_events: "calendar",
  personal_garmin_daily_stats: "health",
};

export function isPersonalDataCategory(value: unknown): value is PersonalDataCategory {
  return (
    typeof value === "string" &&
    PERSONAL_DATA_CATEGORIES.some((category) => category.id === value)
  );
}

export function categoryForPersonalTable(tableName: string): PersonalDataCategory | null {
  return Object.prototype.hasOwnProperty.call(PERSONAL_DATA_TABLE_CATEGORIES, tableName)
    ? PERSONAL_DATA_TABLE_CATEGORIES[tableName]
    : null;
}

export type PersonalDataSwitchState = {
  category: PersonalDataCategory;
  enabled: boolean;
  // true quand aucun choix n'est enregistre et que la valeur est le defaut.
  isDefault: boolean;
};

// Fusionne les choix enregistres avec les defauts, dans l'ordre de
// PERSONAL_DATA_CATEGORIES. Une ligne dont la categorie est inconnue est
// ignoree, jamais interpretee.
export function mergePersonalDataSwitches(
  stored: ReadonlyArray<{ category: string; enabled: boolean }>,
): PersonalDataSwitchState[] {
  const chosen = new Map<PersonalDataCategory, boolean>();

  for (const row of stored) {
    if (isPersonalDataCategory(row.category) && typeof row.enabled === "boolean") {
      chosen.set(row.category, row.enabled);
    }
  }

  return PERSONAL_DATA_CATEGORIES.map(({ id }) => ({
    category: id,
    enabled: chosen.get(id) ?? PERSONAL_DATA_SWITCH_DEFAULTS[id],
    isDefault: !chosen.has(id),
  }));
}

// Renvoie les categories demandees qui ne sont PAS autorisees : inconnues, ou
// desactivees. Une liste vide signifie que tout est autorise.
export function refusedPersonalDataCategories(
  switches: ReadonlyArray<PersonalDataSwitchState>,
  requested: ReadonlyArray<string>,
): string[] {
  const enabled = new Set(
    switches.filter((entry) => entry.enabled).map((entry) => entry.category),
  );

  return requested.filter(
    (category) => !isPersonalDataCategory(category) || !enabled.has(category),
  );
}

// Erreur levee par le point d'application unique quand une categorie demandee
// n'est pas autorisee. Le futur service IA (DEC-015) ne doit rien envoyer a un
// modele quand il la recoit.
export class PersonalDataCategoryDisabledError extends Error {
  readonly refusedCategories: string[];

  constructor(refusedCategories: string[]) {
    super(
      `Partage avec l'IA refuse pour : ${refusedCategories.join(", ")}. ` +
        "Categorie desactivee, inconnue ou sans categorie.",
    );
    this.name = "PersonalDataCategoryDisabledError";
    this.refusedCategories = refusedCategories;
  }
}

// Coeur du garde, sans I/O : leve si une seule categorie demandee est refusee.
// Une demande vide n'autorise rien de plus et ne leve pas.
export function assertPersonalDataCategoriesAllowed(
  switches: ReadonlyArray<PersonalDataSwitchState>,
  requested: ReadonlyArray<string>,
) {
  const refused = refusedPersonalDataCategories(switches, requested);

  if (refused.length > 0) {
    throw new PersonalDataCategoryDisabledError(refused);
  }
}

// Table personal_data_switches absente (migration pas encore executee) :
// reconnue au code d'erreur, jamais au texte. PGRST205 vient de PostgREST
// (« Could not find the table ... in the schema cache »), 42P01 de Postgres.
export function isMissingTableError(error: { code?: string } | null | undefined) {
  return error?.code === "PGRST205" || error?.code === "42P01";
}

export type PersonalDataSwitchUpdateParseResult =
  | { ok: true; category: PersonalDataCategory; enabled: boolean }
  | { ok: false; error: string };

// Validation stricte du corps de PUT : exactement { category, enabled }, sans
// autre cle, categorie connue, booleen strict.
export function parsePersonalDataSwitchUpdate(payload: unknown): PersonalDataSwitchUpdateParseResult {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { ok: false, error: "Corps JSON attendu : { category, enabled }." };
  }

  const record = payload as Record<string, unknown>;
  const extraKeys = Object.keys(record).filter((key) => key !== "category" && key !== "enabled");

  if (extraKeys.length > 0) {
    return { ok: false, error: `Champ inattendu : ${extraKeys.join(", ")}.` };
  }

  if (!isPersonalDataCategory(record.category)) {
    return { ok: false, error: "category doit etre l'une des six categories connues." };
  }

  if (typeof record.enabled !== "boolean") {
    return { ok: false, error: "enabled doit etre true ou false." };
  }

  return { ok: true, category: record.category, enabled: record.enabled };
}
