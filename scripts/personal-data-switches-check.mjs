import assert from "node:assert/strict";
import { register } from "node:module";

// Controle des interrupteurs de partage avec l'IA (DEC-017 (c), DEC-018).
// Sans base, sans reseau : seul le module pur lib/personal/data-switches.ts
// est exerce. Le store (client de session) et la route ne sont pas appeles.

register("./lib/alias-loader.mjs", import.meta.url);

const {
  PERSONAL_DATA_CATEGORIES,
  PERSONAL_DATA_SWITCH_DEFAULTS,
  PersonalDataCategoryDisabledError,
  assertPersonalDataCategoriesAllowed,
  categoryForPersonalTable,
  isMissingTableError,
  isPersonalDataCategory,
  mergePersonalDataSwitches,
  parsePersonalDataSwitchUpdate,
  refusedPersonalDataCategories,
} = await import("../lib/personal/data-switches.ts");

const ALL = ["habits", "tasks", "notes", "calendar", "sport", "health"];

// --- Six categories, dans cet ordre, toutes desactivees par defaut ---

assert.deepEqual(
  PERSONAL_DATA_CATEGORIES.map((category) => category.id),
  ALL,
  "exactly the six agreed categories, in order",
);
for (const category of ALL) {
  assert.equal(PERSONAL_DATA_SWITCH_DEFAULTS[category], false, `${category} must be disabled by default`);
}
assert.equal(PERSONAL_DATA_SWITCH_DEFAULTS.health, false, "health must be disabled by default");

const defaults = mergePersonalDataSwitches([]);
assert.equal(defaults.length, 6);
assert.ok(defaults.every((entry) => entry.enabled === false && entry.isDefault === true));
console.log("Defaults passed: six categories, all disabled, health included.");

// --- Fusion avec les choix enregistres ---

const merged = mergePersonalDataSwitches([
  { category: "tasks", enabled: true },
  { category: "health", enabled: false },
  { category: "journal", enabled: true },
  { category: "goals", enabled: true },
  { category: "notes", enabled: "yes" },
]);
const byCategory = Object.fromEntries(merged.map((entry) => [entry.category, entry]));
assert.deepEqual(byCategory.tasks, { category: "tasks", enabled: true, isDefault: false });
assert.deepEqual(byCategory.health, { category: "health", enabled: false, isDefault: false });
assert.deepEqual(byCategory.notes, { category: "notes", enabled: false, isDefault: true }, "a non-boolean value is ignored");
assert.equal(merged.length, 6, "unknown stored categories (journal, goals) are ignored, never added");
console.log("Merge passed: stored choices override defaults, unknown rows are ignored.");

// --- Correspondance table -> categorie ; Journal et Objectifs sans categorie ---

assert.equal(categoryForPersonalTable("personal_habits"), "habits");
assert.equal(categoryForPersonalTable("personal_habit_completions"), "habits");
assert.equal(categoryForPersonalTable("personal_tasks"), "tasks");
assert.equal(categoryForPersonalTable("personal_notes"), "notes");
assert.equal(categoryForPersonalTable("personal_calendar_events"), "calendar");
assert.equal(categoryForPersonalTable("personal_garmin_daily_stats"), "health");
for (const table of [
  "personal_journal_entries",
  "personal_journal_categories",
  "personal_journal_entry_categories",
  "personal_goals",
  "toString",
  "__proto__",
]) {
  assert.equal(categoryForPersonalTable(table), null, `${table} has no category`);
}
console.log("Table mapping passed: Journal and Objectifs have no category.");

// --- Refus : categorie inconnue, desactivee, ou sans categorie ---

const tasksOnly = mergePersonalDataSwitches([{ category: "tasks", enabled: true }]);

assert.deepEqual(refusedPersonalDataCategories(tasksOnly, ["tasks"]), []);
assert.deepEqual(refusedPersonalDataCategories(tasksOnly, ["tasks", "health"]), ["health"]);
assert.deepEqual(refusedPersonalDataCategories(tasksOnly, ["journal"]), ["journal"]);
assert.deepEqual(refusedPersonalDataCategories(tasksOnly, ["goals", "unknown"]), ["goals", "unknown"]);
assert.deepEqual(refusedPersonalDataCategories(defaults, ALL), ALL, "defaults refuse everything");

assert.doesNotThrow(() => assertPersonalDataCategoriesAllowed(tasksOnly, ["tasks"]));
assert.doesNotThrow(() => assertPersonalDataCategoriesAllowed(defaults, []), "an empty request does not throw");
assert.throws(
  () => assertPersonalDataCategoriesAllowed(tasksOnly, ["tasks", "health"]),
  (error) =>
    error instanceof PersonalDataCategoryDisabledError &&
    error.refusedCategories.length === 1 &&
    error.refusedCategories[0] === "health",
  "a disabled category must be refused with a typed error",
);
assert.throws(
  () => assertPersonalDataCategoriesAllowed(tasksOnly, ["journal"]),
  PersonalDataCategoryDisabledError,
  "a category-less source must be refused",
);
console.log("Refusal passed: unknown, disabled and category-less sources are refused.");

// --- Validation stricte du corps de PUT ---

assert.deepEqual(parsePersonalDataSwitchUpdate({ category: "notes", enabled: true }), {
  ok: true,
  category: "notes",
  enabled: true,
});
for (const invalid of [
  null,
  "notes",
  [],
  {},
  { category: "journal", enabled: true },
  { category: "notes" },
  { category: "notes", enabled: "true" },
  { category: "notes", enabled: 1 },
  { category: "notes", enabled: true, userId: "someone-else" },
]) {
  assert.equal(parsePersonalDataSwitchUpdate(invalid).ok, false, `must reject ${JSON.stringify(invalid)}`);
}
assert.equal(isPersonalDataCategory("health"), true);
assert.equal(isPersonalDataCategory("goals"), false);
console.log("Validation passed: only { category, enabled } with a known category and a boolean.");

// --- Absence de table reconnue au code, jamais au texte ---

assert.equal(isMissingTableError({ code: "PGRST205" }), true);
assert.equal(isMissingTableError({ code: "42P01" }), true);
assert.equal(isMissingTableError({ code: "PGRST116" }), false);
assert.equal(isMissingTableError({ message: "Could not find the table" }), false, "the message alone is not enough");
assert.equal(isMissingTableError(null), false);
console.log("Missing-table detection passed: PGRST205 and 42P01 only.");

console.log("Personal data switches checks passed.");
