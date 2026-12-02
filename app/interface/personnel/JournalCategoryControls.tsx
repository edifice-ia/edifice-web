"use client";

import type { PersonalJournalCategoryWithCounts } from "@/lib/personal/journal-categories";

// Categories d'une entree, sur le motif de MoodSelector : boutons a bascule,
// aria-pressed. L'ordre est celui de la liste chargee, deja triee par nom par le
// serveur. Aucune categorie n'est cochee par defaut, et aucune n'est
// obligatoire — l'ecran le dit plutot que de le laisser deviner.
//
// Partage par PersonalJournalPanel (creation, modification) et par la carte
// de gestion (reassignation depuis l'ecran de blocage). Il vit dans ce fichier
// et non dans PersonalJournalPanel : la carte, importee par ce panneau, ne
// pourrait l'y chercher sans former un cycle.
//
// emptySelectionNote remplace la mention affichee quand rien n'est coche ;
// null la retire. La reassignation la retire : une entree bloquante doit
// recevoir au moins une categorie, rien coche n'y est donc pas "permis".
export function JournalCategorySelector({
  categories,
  disabled = false,
  emptySelectionNote = "Aucune catégorie cochée : c'est permis.",
  isLoading,
  loadError,
  onChange,
  onManage,
  value,
}: {
  categories: PersonalJournalCategoryWithCounts[];
  disabled?: boolean;
  emptySelectionNote?: string | null;
  isLoading: boolean;
  loadError: string | null;
  onChange: (categoryIds: string[]) => void;
  onManage: () => void;
  value: string[];
}) {
  if (isLoading) {
    return <p className="text-sm text-(--personnel-text-secondary)">Catégories : chargement...</p>;
  }

  if (loadError) {
    return (
      <p className="text-sm text-(--personnel-alert)">
        Catégories indisponibles : {loadError} L&apos;entrée peut être enregistrée sans.
      </p>
    );
  }

  if (categories.length === 0) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-(--personnel-text-secondary)">Catégories</span>
        <span className="text-sm text-(--personnel-text-muted)">Aucune catégorie pour l&apos;instant.</span>
        <button
          className="rounded-md border border-(--personnel-border) bg-(--personnel-card) px-3 py-1 text-sm font-semibold text-(--personnel-text-secondary) transition hover:border-(--personnel-accent)/40 hover:text-(--personnel-text)"
          onClick={onManage}
          type="button"
        >
          Créer une catégorie
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-(--personnel-text-secondary)">Catégories</span>
        {categories.map((category) => {
          const isSelected = value.includes(category.id);

          return (
            <button
              aria-pressed={isSelected}
              className={`rounded-md border px-3 py-1 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                isSelected
                  ? "border-(--personnel-accent)/60 bg-(--personnel-accent)/15 text-(--personnel-accent)"
                  : "border-(--personnel-border) bg-(--personnel-card) text-(--personnel-text-secondary) hover:border-(--personnel-accent)/40 hover:text-(--personnel-text)"
              }`}
              disabled={disabled}
              key={category.id}
              onClick={() =>
                onChange(
                  isSelected
                    ? value.filter((id) => id !== category.id)
                    : [...value, category.id],
                )
              }
              title={category.description ?? undefined}
              type="button"
            >
              {category.name}
            </button>
          );
        })}
      </div>
      {value.length === 0 && emptySelectionNote ? (
        <p className="text-xs text-(--personnel-text-muted)">{emptySelectionNote}</p>
      ) : null}
    </div>
  );
}
