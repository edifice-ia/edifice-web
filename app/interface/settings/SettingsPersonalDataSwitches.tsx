"use client";

import { useEffect, useState } from "react";
import {
  PERSONAL_DATA_CATEGORIES,
  type PersonalDataCategory,
  type PersonalDataSwitchState,
} from "@/lib/personal/data-switches";

// Carte « Partage avec l'IA » de Reglages > Personnel (DEC-017 (c), DEC-018).
//
// Volontairement separee de « Vider l'historique » : desactiver une categorie
// ne supprime, ne masque et ne coupe rien. Elle dit seulement qu'aucune donnee
// de cette categorie ne part vers un modele. Aucune IA n'etant branchee, ces
// reglages sont enregistres et appliques par le garde serveur
// (requirePersonalDataCategories), mais n'ont encore aucun appelant : l'ecran
// le dit, pour ne pas laisser croire a un effet visible.

type SwitchesResponse = {
  ok?: boolean;
  error?: string;
  switches?: PersonalDataSwitchState[];
  storageAvailable?: boolean;
};

// Ou la carte est affichee, pour les textes qui renvoient a autre chose sur
// l'ecran. « settings » : Reglages > Personnel, ou « Vider l'historique » suit
// la carte. « standalone » : page /interface/personnel/reglages, qui ne rend
// que cette carte.
export type SettingsPersonalDataSwitchesContext = "settings" | "standalone";

export function SettingsPersonalDataSwitches({
  context = "settings",
}: {
  context?: SettingsPersonalDataSwitchesContext;
} = {}) {
  const [switches, setSwitches] = useState<PersonalDataSwitchState[] | null>(null);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [pendingCategory, setPendingCategory] = useState<PersonalDataCategory | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    fetch("/api/personal/settings/data-switches", { cache: "no-store" })
      .then(async (response) => {
        const payload = (await response.json()) as SwitchesResponse;

        if (!response.ok || !payload.switches) {
          throw new Error(payload.error ?? "Lecture des réglages de partage indisponible.");
        }

        if (isMounted) {
          setSwitches(payload.switches);
          setStorageAvailable(payload.storageAvailable !== false);
        }
      })
      .catch((caughtError: unknown) => {
        if (isMounted) {
          setError(
            caughtError instanceof Error
              ? caughtError.message
              : "Lecture des réglages de partage indisponible.",
          );
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  async function toggle(category: PersonalDataCategory, enabled: boolean) {
    setPendingCategory(category);
    setError(null);

    try {
      const response = await fetch("/api/personal/settings/data-switches", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, enabled }),
      });
      const payload = (await response.json()) as SwitchesResponse;

      if (!response.ok || !payload.switches) {
        throw new Error(payload.error ?? "Enregistrement du réglage de partage indisponible.");
      }

      // L'etat affiche est toujours celui que renvoie le serveur apres
      // ecriture, jamais une supposition locale.
      setSwitches(payload.switches);
      setStorageAvailable(payload.storageAvailable !== false);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Enregistrement du réglage de partage indisponible.",
      );
    } finally {
      setPendingCategory(null);
    }
  }

  return (
    <section className="grid gap-4 rounded-md border border-[#1D2A44] bg-[#0B1420] p-5">
      <div>
        <h3 className="text-base font-semibold text-[#F8FAFC]">Partage avec l&apos;IA</h3>
        <p className="mt-2 text-sm leading-6 text-[#A7B0C0]">
          Pour chaque catégorie, choisis si ses données peuvent être envoyées à un modèle
          d&apos;IA. Une catégorie désactivée reste visible et utilisable ici ; seules ses
          données ne partent vers aucun modèle.
        </p>
        <ul className="mt-3 grid gap-1 text-sm leading-6 text-[#A7B0C0]">
          <li>
            <strong className="text-[#F8FAFC]">Aucune IA n&apos;est branchée aujourd&apos;hui.</strong>{" "}
            Ces réglages s&apos;appliqueront à la première.
          </li>
          <li>
            <strong className="text-[#F8FAFC]">Désactiver ne supprime aucune donnée.</strong>{" "}
            {context === "standalone"
              ? "Pour supprimer des données, utilise « Vider l'historique » dans Réglages > Personnel, sur ordinateur."
              : "Pour supprimer, utilise « Vider l'historique » ci-dessous."}
          </li>
          <li>Toutes les catégories sont désactivées par défaut, santé comprise.</li>
          <li>Journal et Objectifs n&apos;ont pas de catégorie : ils ne sont jamais partagés.</li>
        </ul>
      </div>

      {!storageAvailable ? (
        <div className="rounded-md border border-[#f59e0b]/40 bg-[#f59e0b]/10 px-4 py-3">
          <p className="text-sm leading-6 text-[#fbbf24]">
            Réglage indisponible : la table de stockage n&apos;existe pas encore en base. Toutes
            les catégories restent désactivées tant qu&apos;elle n&apos;est pas créée.
          </p>
        </div>
      ) : null}

      {error ? (
        <div className="rounded-md border border-[#f87171]/40 bg-[#f87171]/10 px-4 py-3">
          <p className="text-sm text-[#fecaca]">{error}</p>
        </div>
      ) : null}

      {switches === null && !error ? (
        <p className="text-sm text-[#A7B0C0]">Chargement…</p>
      ) : null}

      {switches ? (
        <ul className="grid gap-2">
          {switches.map((entry) => {
            const definition = PERSONAL_DATA_CATEGORIES.find(
              (category) => category.id === entry.category,
            );
            const label = definition?.label ?? entry.category;
            const isPending = pendingCategory === entry.category;

            return (
              <li
                className="flex items-center justify-between gap-4 rounded-md border border-[#1D2A44] bg-[#08111A] px-4 py-3"
                key={entry.category}
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#F8FAFC]">{label}</p>
                  <p className="mt-1 text-xs leading-5 text-[#A7B0C0]">
                    {definition?.description}
                    {entry.isDefault ? " · valeur par défaut" : ""}
                  </p>
                </div>
                <button
                  aria-checked={entry.enabled}
                  aria-label={`Partage avec l'IA : ${label}`}
                  className={`relative inline-flex h-11 min-w-16 shrink-0 items-center rounded-full border px-1 transition disabled:cursor-not-allowed disabled:opacity-40 ${
                    entry.enabled
                      ? "border-[#39E6D0]/60 bg-[#39E6D0]/25"
                      : "border-[#1D2A44] bg-[#03070B]"
                  }`}
                  disabled={isPending || !storageAvailable}
                  onClick={() => toggle(entry.category, !entry.enabled)}
                  role="switch"
                  type="button"
                >
                  <span
                    aria-hidden="true"
                    className={`h-8 w-8 rounded-full transition ${
                      entry.enabled ? "translate-x-6 bg-[#39E6D0]" : "translate-x-0 bg-[#64748b]"
                    }`}
                  />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
