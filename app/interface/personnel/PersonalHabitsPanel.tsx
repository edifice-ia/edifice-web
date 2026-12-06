"use client";

import { useCallback, useEffect, useState } from "react";
import {
  HABIT_NAME_MAX_LENGTH,
  HABIT_WEEKLY_TARGET_MAX,
  HABIT_WEEKLY_TARGET_MIN,
  parseHabitNameValue,
  type ArchivedPersonalHabit,
  type HabitFrequencyType,
  type PersonalHabit,
  type PersonalHabitWithStats,
} from "@/lib/personal/habits";
import { PersonalEmptyState, PersonalModuleCard } from "./PersonalPrimitives";

// Derive des bornes partagees plutot que code en dur : le selecteur ne peut pas
// proposer une valeur que la validation refuserait.
const WEEKLY_TARGETS = Array.from(
  { length: HABIT_WEEKLY_TARGET_MAX - HABIT_WEEKLY_TARGET_MIN + 1 },
  (_, index) => HABIT_WEEKLY_TARGET_MIN + index,
);

// Prend PersonalHabit et non PersonalHabitWithStats : la frequence se lit
// aussi bien sur une habitude archivee, qui n'a pas de statistiques.
function frequencyLabel(habit: PersonalHabit) {
  return habit.frequencyType === "daily"
    ? "Tous les jours"
    : `${habit.frequencyTarget}× par semaine`;
}

function formatArchivedAt(value: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

// La serie se lit dans deux unites selon la frequence : une habitude
// hebdomadaire se mesure en semaines, puisque c'est l'unite sur laquelle
// l'engagement a ete pris. L'etiquette doit donc porter l'unite, sinon "3" est
// ambigu.
function streakLabel(habit: PersonalHabitWithStats) {
  if (habit.streak === 0) {
    return "Aucune série en cours";
  }

  if (habit.streakUnit === "days") {
    return habit.streak === 1 ? "1 jour d'affilée" : `${habit.streak} jours d'affilée`;
  }

  return habit.streak === 1 ? "1 semaine d'affilée" : `${habit.streak} semaines d'affilée`;
}

function constancyLabel(habit: PersonalHabitWithStats) {
  // null tant qu'aucune semaine complete ne s'est ecoulee : afficher 0 % pour
  // une habitude creee avant-hier serait faux.
  if (habit.constancyRate === null) {
    return "Pas encore mesurable";
  }

  return `${Math.round(habit.constancyRate * 100)} % sur 4 semaines`;
}

function FrequencyPicker({
  disabled = false,
  frequencyTarget,
  frequencyType,
  onChange,
}: {
  disabled?: boolean;
  frequencyTarget: number;
  frequencyType: HabitFrequencyType;
  onChange: (next: { frequencyType: HabitFrequencyType; frequencyTarget: number }) => void;
}) {
  const pill = (active: boolean) =>
    `rounded-md border px-3 py-1.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
      active
        ? "border-(--personnel-accent)/60 bg-(--personnel-accent)/15 text-(--personnel-accent)"
        : "border-(--personnel-border) bg-(--personnel-card) text-(--personnel-text-secondary) hover:border-(--personnel-accent)/40 hover:text-(--personnel-text)"
    }`;

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-(--personnel-text-secondary)">Fréquence</span>
        <button
          aria-pressed={frequencyType === "daily"}
          className={pill(frequencyType === "daily")}
          disabled={disabled}
          onClick={() => onChange({ frequencyType: "daily", frequencyTarget })}
          type="button"
        >
          Tous les jours
        </button>
        <button
          aria-pressed={frequencyType === "weekly"}
          className={pill(frequencyType === "weekly")}
          disabled={disabled}
          onClick={() => onChange({ frequencyType: "weekly", frequencyTarget })}
          type="button"
        >
          X fois par semaine
        </button>
      </div>

      {frequencyType === "weekly" ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-(--personnel-text-secondary)">Objectif</span>
          {WEEKLY_TARGETS.map((target) => (
            <button
              aria-label={`${target} fois par semaine`}
              aria-pressed={frequencyTarget === target}
              className={`h-8 w-8 rounded-md border text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                frequencyTarget === target
                  ? "border-(--personnel-accent)/60 bg-(--personnel-accent)/15 text-(--personnel-accent)"
                  : "border-(--personnel-border) bg-(--personnel-card) text-(--personnel-text-secondary) hover:border-(--personnel-accent)/40 hover:text-(--personnel-text)"
              }`}
              disabled={disabled}
              key={target}
              onClick={() => onChange({ frequencyType: "weekly", frequencyTarget: target })}
              type="button"
            >
              {target}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

// Troisieme module a saisie manuelle du pole, et le premier a deux tables. La
// serie et le taux de constance ne sont jamais calcules ici : ils viennent du
// serveur, qui les derive de l'historique des realisations. Toute mutation
// declenche donc un rechargement de la liste plutot qu'une mise a jour locale
// approximative.
//
// Hors perimetre, differe et non oublie : le graphique par habitude.
export function PersonalHabitsPanel() {
  const [habits, setHabits] = useState<PersonalHabitWithStats[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [draftName, setDraftName] = useState("");
  const [draftType, setDraftType] = useState<HabitFrequencyType>("daily");
  const [draftTarget, setDraftTarget] = useState(3);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [editingType, setEditingType] = useState<HabitFrequencyType>("daily");
  const [editingTarget, setEditingTarget] = useState(3);

  const [confirmingArchiveId, setConfirmingArchiveId] = useState<string | null>(null);

  // Les archives forment une liste separee, jamais melangee a la liste active :
  // deux etats, deux appels, deux listes.
  const [archivedCount, setArchivedCount] = useState(0);
  const [showArchived, setShowArchived] = useState(false);
  const [archivedHabits, setArchivedHabits] = useState<ArchivedPersonalHabit[]>([]);
  // Un seul element en confirmation a la fois. Nom distinct de
  // confirmingArchiveId, qui porte la confirmation d'archivage : l'une est
  // reversible, l'autre non.
  const [confirmingPermanentId, setConfirmingPermanentId] = useState<string | null>(null);
  const [isLoadingArchived, setIsLoadingArchived] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch("/api/personal/habits", { cache: "no-store" });
    const payload = (await response.json()) as {
      habits?: PersonalHabitWithStats[];
      archivedCount?: number;
      error?: string;
    };

    if (!response.ok || !payload.habits) {
      throw new Error(payload.error ?? "Lecture des habitudes indisponible.");
    }

    return { habits: payload.habits, archivedCount: payload.archivedCount ?? 0 };
  }, []);

  // Les archives ne portent ni serie ni taux de constance : le type
  // ArchivedPersonalHabit ne comporte pas ces champs, et le serveur ne les
  // calcule pas sur ce chemin.
  const fetchArchived = useCallback(async () => {
    const response = await fetch("/api/personal/habits?archived=true", {
      cache: "no-store",
    });
    const payload = (await response.json()) as {
      habits?: ArchivedPersonalHabit[];
      error?: string;
    };

    if (!response.ok || !payload.habits) {
      throw new Error(payload.error ?? "Lecture des archives indisponible.");
    }

    return payload.habits;
  }, []);

  useEffect(() => {
    let isMounted = true;

    load()
      .then((next) => {
        if (isMounted) {
          setHabits(next.habits);
          setArchivedCount(next.archivedCount);
          setError(null);
        }
      })
      .catch((caughtError) => {
        if (isMounted) {
          setError(
            caughtError instanceof Error
              ? caughtError.message
              : "Lecture des habitudes indisponible.",
          );
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [load]);

  // Rechargee apres chaque mutation. Le compteur d'archives vient de la meme
  // reponse, donc archiver une habitude le met a jour sans compte local a
  // maintenir. Si les archives sont ouvertes, elles sont rafraichies aussi,
  // sans quoi la liste affichee serait perimee.
  async function refresh() {
    const next = await load();
    setHabits(next.habits);
    setArchivedCount(next.archivedCount);

    if (showArchived) {
      setArchivedHabits(await fetchArchived());
    }

    setError(null);
  }

  async function openArchives() {
    setShowArchived(true);
    setIsLoadingArchived(true);

    try {
      setArchivedHabits(await fetchArchived());
      setError(null);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Lecture des archives indisponible.",
      );
    } finally {
      setIsLoadingArchived(false);
    }
  }

  // SUPPRESSION PHYSIQUE ET IRREVERSIBLE, realisations comprises. Le serveur
  // supprime les realisations AVANT l'habitude, explicitement, plutot que de
  // s'en remettre a la cascade de la cle etrangere composite — voir DEC-013.
  //
  // Le rechargement complet qui suit remet aussi le compteur d'archives a jour,
  // le panneau rechargeant deja apres chaque mutation.
  async function permanentlyDeleteHabit(habitId: string) {
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/personal/habits/${habitId}/permanent`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error ?? "Suppression definitive indisponible.");
      }

      setConfirmingPermanentId(null);
      setArchivedHabits((current) => current.filter((habit) => habit.id !== habitId));
      await refresh();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Suppression definitive indisponible.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  // Restaurer remet l'habitude dans la liste active, avec son historique de
  // realisations intact — l'archivage ne l'avait jamais touche. Serie et taux de
  // constance sont donc recalcules par le rechargement.
  async function restoreHabit(habitId: string) {
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/personal/habits/${habitId}/restore`, {
        method: "POST",
      });

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error ?? "Restauration de l'habitude indisponible.");
      }

      setArchivedHabits((current) => current.filter((habit) => habit.id !== habitId));
      await refresh();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Restauration de l'habitude indisponible.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const draftCheck = parseHabitNameValue(draftName);
  const draftTouched = draftName.trim().length > 0;

  async function createHabit() {
    const checked = parseHabitNameValue(draftName);

    if (!checked.ok) {
      setError(checked.error);
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/personal/habits", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: checked.name,
          frequencyType: draftType,
          frequencyTarget: draftType === "weekly" ? draftTarget : null,
        }),
      });

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error ?? "Creation de l'habitude indisponible.");
      }

      setDraftName("");
      setDraftType("daily");
      setDraftTarget(3);
      await refresh();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Creation de l'habitude indisponible.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function toggleToday(habit: PersonalHabitWithStats) {
    setPendingId(habit.id);

    try {
      const response = await fetch(`/api/personal/habits/${habit.id}/completions`, {
        method: habit.completedToday ? "DELETE" : "POST",
      });

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error ?? "Mise a jour de la realisation indisponible.");
      }

      await refresh();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Mise a jour de la realisation indisponible.",
      );
    } finally {
      setPendingId(null);
    }
  }

  async function saveEdit(habitId: string) {
    const checked = parseHabitNameValue(editingName);

    if (!checked.ok) {
      setError(checked.error);
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/personal/habits/${habitId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: checked.name,
          frequencyType: editingType,
          frequencyTarget: editingType === "weekly" ? editingTarget : null,
        }),
      });

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error ?? "Mise a jour de l'habitude indisponible.");
      }

      setEditingId(null);
      await refresh();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Mise a jour de l'habitude indisponible.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function confirmArchive(habitId: string) {
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/personal/habits/${habitId}`, { method: "DELETE" });

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error ?? "Archivage de l'habitude indisponible.");
      }

      setConfirmingArchiveId(null);
      await refresh();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Archivage de l'habitude indisponible.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="grid gap-4">
      <PersonalModuleCard title="Nouvelle habitude">
        <div className="grid gap-3">
          <input
            className="w-full rounded-md border border-(--personnel-border) bg-(--personnel-page) p-3 text-sm text-(--personnel-text) outline-none transition placeholder:text-(--personnel-text-muted) focus:border-(--personnel-accent)/60"
            maxLength={HABIT_NAME_MAX_LENGTH}
            onChange={(event) => setDraftName(event.target.value)}
            placeholder="Lire 20 minutes, courir, méditer..."
            type="text"
            value={draftName}
          />
          <FrequencyPicker
            disabled={isSubmitting}
            frequencyTarget={draftTarget}
            frequencyType={draftType}
            onChange={({ frequencyType, frequencyTarget }) => {
              setDraftType(frequencyType);
              setDraftTarget(frequencyTarget);
            }}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-(--personnel-text-secondary)">
              {draftTouched && !draftCheck.ok ? (
                <span className="text-(--personnel-alert)">{draftCheck.error}</span>
              ) : (
                `${draftName.trim().length} / ${HABIT_NAME_MAX_LENGTH} caracteres`
              )}
            </p>
            <button
              className="rounded-md border border-(--personnel-accent)/60 bg-(--personnel-accent)/15 px-4 py-2 text-sm font-semibold text-(--personnel-accent) transition hover:bg-(--personnel-accent)/25 disabled:cursor-not-allowed disabled:opacity-40"
              disabled={!draftCheck.ok || isSubmitting}
              onClick={createHabit}
              type="button"
            >
              {isSubmitting ? "Enregistrement..." : "Ajouter"}
            </button>
          </div>
        </div>
      </PersonalModuleCard>

      {error ? (
        <div className="rounded-md border border-(--personnel-error)/40 bg-(--personnel-error)/10 p-4">
          <p className="text-sm text-(--personnel-error-text)">{error}</p>
        </div>
      ) : null}

      <PersonalModuleCard title="Habitudes suivies">
        {isLoading ? (
          <p className="text-sm text-(--personnel-text-secondary)">Chargement...</p>
        ) : habits.length === 0 ? (
          <PersonalEmptyState source="Aucune habitude pour le moment. La première que tu ajoutes apparaîtra ici." />
        ) : (
          <ul className="grid gap-3">
            {habits.map((habit) => (
              <li
                className="rounded-md border border-(--personnel-border) bg-(--personnel-page) p-4"
                key={habit.id}
              >
                {editingId === habit.id ? (
                  <div className="grid gap-3">
                    <input
                      className="w-full rounded-md border border-(--personnel-border) bg-(--personnel-card) p-3 text-sm text-(--personnel-text) outline-none transition focus:border-(--personnel-accent)/60"
                      maxLength={HABIT_NAME_MAX_LENGTH}
                      onChange={(event) => setEditingName(event.target.value)}
                      type="text"
                      value={editingName}
                    />
                    <FrequencyPicker
                      disabled={isSubmitting}
                      frequencyTarget={editingTarget}
                      frequencyType={editingType}
                      onChange={({ frequencyType, frequencyTarget }) => {
                        setEditingType(frequencyType);
                        setEditingTarget(frequencyTarget);
                      }}
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        className="rounded-md border border-(--personnel-accent)/60 bg-(--personnel-accent)/15 px-3 py-1.5 text-sm font-semibold text-(--personnel-accent) transition hover:bg-(--personnel-accent)/25 disabled:cursor-not-allowed disabled:opacity-40"
                        disabled={isSubmitting || !parseHabitNameValue(editingName).ok}
                        onClick={() => saveEdit(habit.id)}
                        type="button"
                      >
                        Enregistrer
                      </button>
                      <button
                        className="rounded-md border border-(--personnel-border) bg-(--personnel-card) px-3 py-1.5 text-sm font-semibold text-(--personnel-text-secondary) transition hover:text-(--personnel-text)"
                        onClick={() => setEditingId(null)}
                        type="button"
                      >
                        Annuler
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid gap-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-(--personnel-text)">{habit.name}</p>
                        <p className="mt-1 text-xs text-(--personnel-text-muted)">
                          {frequencyLabel(habit)}
                          {habit.frequencyType === "weekly"
                            ? ` · ${habit.currentPeriodCount}/${habit.currentPeriodTarget} cette semaine`
                            : ""}
                        </p>
                      </div>
                      <button
                        className={`rounded-md border px-3 py-1.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                          habit.completedToday
                            ? "border-(--personnel-accent)/60 bg-(--personnel-accent)/12 text-(--personnel-accent) hover:bg-(--personnel-accent)/25"
                            : "border-(--personnel-border) bg-(--personnel-card) text-(--personnel-text-secondary) hover:border-(--personnel-accent)/40 hover:text-(--personnel-text)"
                        }`}
                        disabled={pendingId === habit.id || isSubmitting}
                        onClick={() => toggleToday(habit)}
                        type="button"
                      >
                        {habit.completedToday ? "Fait aujourd'hui" : "Marquer aujourd'hui"}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-(--personnel-text-muted)">
                        {streakLabel(habit)} · {constancyLabel(habit)}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        {confirmingArchiveId === habit.id ? (
                          <>
                            <span className="text-sm text-(--personnel-alert)">Archiver ?</span>
                            <button
                              className="rounded-md border border-(--personnel-error)/50 bg-(--personnel-error)/15 px-3 py-1.5 text-sm font-semibold text-(--personnel-error-text) transition hover:bg-(--personnel-error)/25 disabled:cursor-not-allowed disabled:opacity-40"
                              disabled={isSubmitting}
                              onClick={() => confirmArchive(habit.id)}
                              type="button"
                            >
                              Archiver
                            </button>
                            <button
                              className="rounded-md border border-(--personnel-border) bg-(--personnel-card) px-3 py-1.5 text-sm font-semibold text-(--personnel-text-secondary) transition hover:text-(--personnel-text)"
                              onClick={() => setConfirmingArchiveId(null)}
                              type="button"
                            >
                              Annuler
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              className="rounded-md border border-(--personnel-border) bg-(--personnel-card) px-3 py-1.5 text-sm font-semibold text-(--personnel-text-secondary) transition hover:border-(--personnel-accent)/40 hover:text-(--personnel-text)"
                              onClick={() => {
                                setEditingId(habit.id);
                                setEditingName(habit.name);
                                setEditingType(habit.frequencyType);
                                setEditingTarget(habit.frequencyTarget ?? 3);
                                setConfirmingArchiveId(null);
                              }}
                              type="button"
                            >
                              Modifier
                            </button>
                            <button
                              className="rounded-md border border-(--personnel-border) bg-(--personnel-card) px-3 py-1.5 text-sm font-semibold text-(--personnel-text-secondary) transition hover:border-(--personnel-error)/50 hover:text-(--personnel-error-text)"
                              onClick={() => {
                                setConfirmingArchiveId(habit.id);
                                setEditingId(null);
                              }}
                              type="button"
                            >
                              Archiver
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </PersonalModuleCard>

      {/* Carte separee : aucune habitude archivee ne doit pouvoir passer pour
          active. Ni serie ni taux de constance ici — ces valeurs n'ont pas de
          sens pour une habitude qu'on ne suit plus, et le type
          ArchivedPersonalHabit ne les porte pas. Le compte de realisations
          affiche ici est un volume brut, pas une statistique : il ne se perime
          pas, et il sert la confirmation de suppression definitive.

          Deux actions y sont possibles : Restaurer, et Supprimer
          definitivement. La seconde n'existe QUE dans cette carte, et le
          serveur le revalide. */}
      {archivedCount > 0 || showArchived ? (
        <div className="grid gap-3">
          <button
            className="justify-self-start rounded-md border border-(--personnel-border) bg-(--personnel-card) px-3 py-1.5 text-sm font-semibold text-(--personnel-text-secondary) transition hover:border-(--personnel-accent)/40 hover:text-(--personnel-text)"
            onClick={() => (showArchived ? setShowArchived(false) : openArchives())}
            type="button"
          >
            {showArchived ? "Masquer les archives" : `Voir les archives (${archivedCount})`}
          </button>

          {showArchived ? (
            <PersonalModuleCard title="Archives">
              {isLoadingArchived ? (
                <p className="text-sm text-(--personnel-text-secondary)">Chargement...</p>
              ) : archivedHabits.length === 0 ? (
                <PersonalEmptyState source="Aucune habitude archivée." />
              ) : (
                <ul className="grid gap-3">
                  {archivedHabits.map((habit) => (
                    <li
                      className="rounded-md border border-dashed border-(--personnel-border) bg-(--personnel-page) p-4"
                      key={habit.id}
                    >
                      <div className="grid gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-(--personnel-text-secondary)">{habit.name}</p>
                            <p className="mt-1 text-xs text-(--personnel-text-muted)">
                              {frequencyLabel(habit)} · archivée le{" "}
                              {formatArchivedAt(habit.archivedAt)} ·{" "}
                              {habit.completionCount} réalisation
                              {habit.completionCount > 1 ? "s" : ""} conservée
                              {habit.completionCount > 1 ? "s" : ""}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              className="rounded-md border border-(--personnel-accent)/60 bg-(--personnel-accent)/15 px-3 py-1.5 text-sm font-semibold text-(--personnel-accent) transition hover:bg-(--personnel-accent)/25 disabled:cursor-not-allowed disabled:opacity-40"
                              disabled={isSubmitting}
                              onClick={() => restoreHabit(habit.id)}
                              type="button"
                            >
                              Restaurer
                            </button>
                            <button
                              className="rounded-md border border-(--personnel-error)/50 bg-(--personnel-error)/10 px-3 py-1.5 text-sm font-semibold text-(--personnel-error-text) transition hover:bg-(--personnel-error)/20 disabled:cursor-not-allowed disabled:opacity-40"
                              disabled={isSubmitting}
                              onClick={() => setConfirmingPermanentId(habit.id)}
                              type="button"
                            >
                              Supprimer définitivement
                            </button>
                          </div>
                        </div>

                        {/* Seul module a table dependante : la confirmation
                            chiffre les realisations qui partent avec
                            l'habitude. Les taire ferait annoncer "supprimer
                            cette habitude" pour un geste qui detruit aussi des
                            centaines de lignes. Ce compte est un volume brut,
                            pas une serie ni un taux de constance — le type
                            ArchivedPersonalHabit continue de ne porter aucune
                            statistique. */}
                        {confirmingPermanentId === habit.id ? (
                          <div className="grid gap-3 rounded-md border border-(--personnel-error)/40 bg-(--personnel-error)/10 p-3">
                            <div>
                              <p className="text-sm font-semibold text-(--personnel-error-text)">
                                Supprimer définitivement cette habitude ?
                              </p>
                              <p className="mt-1 text-sm italic leading-6 text-(--personnel-error-text)">
                                « {habit.name} »
                              </p>
                            </div>
                            <p className="text-sm leading-6 text-(--personnel-error-text)">
                              Cette habitude sera définitivement supprimée
                              {habit.completionCount > 0
                                ? `, ainsi que ses ${habit.completionCount} réalisation${
                                    habit.completionCount > 1 ? "s" : ""
                                  }`
                                : ""}
                              . Il n&apos;y a pas de corbeille et aucune sauvegarde
                              n&apos;existe. Les autres éléments archivés ne sont pas touchés.
                            </p>
                            <div className="flex flex-wrap gap-2">
                              <button
                                className="rounded-md border border-(--personnel-error)/50 bg-(--personnel-error)/15 px-3 py-1.5 text-sm font-semibold text-(--personnel-error-text) transition hover:bg-(--personnel-error)/25 disabled:cursor-not-allowed disabled:opacity-40"
                                disabled={isSubmitting}
                                onClick={() => permanentlyDeleteHabit(habit.id)}
                                type="button"
                              >
                                {isSubmitting ? "Suppression..." : "Confirmer"}
                              </button>
                              <button
                                className="rounded-md border border-(--personnel-border) bg-(--personnel-card) px-3 py-1.5 text-sm font-semibold text-(--personnel-text-secondary) transition hover:text-(--personnel-text)"
                                disabled={isSubmitting}
                                onClick={() => setConfirmingPermanentId(null)}
                                type="button"
                              >
                                Annuler
                              </button>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </PersonalModuleCard>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
