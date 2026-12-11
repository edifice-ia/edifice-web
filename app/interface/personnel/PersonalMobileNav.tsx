"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { logout } from "@/app/login/actions";

// Barre de navigation basse du pole Personnel, sous lg uniquement (DEC-017,
// etape 3). Quatre onglets directs et une entree « Plus » qui ouvre les autres.
// Le composant ne connait pas la liste des onglets : le dashboard la lui
// transmet, pour qu'il n'existe qu'une seule enumeration des onglets du pole.
// Il ne fait que changer l'onglet actif, par le meme `onSelect` que les onglets
// desktop, et proposer la deconnexion par l'action serveur partagee `logout` :
// aucune donnee n'est lue ni ecrite ici.

export type PersonalMobileNavItem<T extends string> = {
  id: T;
  label: string;
};

export function PersonalMobileNav<T extends string>({
  activeTab,
  moreItems,
  onSelect,
  primaryItems,
}: {
  activeTab: T;
  moreItems: PersonalMobileNavItem<T>[];
  onSelect: (tab: T) => void;
  primaryItems: PersonalMobileNavItem<T>[];
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  const morePanelId = useId();
  const moreIsActive = moreItems.some((item) => item.id === activeTab);

  useEffect(() => {
    if (!moreOpen) {
      return;
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMoreOpen(false);
      }
    }

    window.addEventListener("keydown", closeOnEscape);

    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [moreOpen]);

  function select(tab: T) {
    setMoreOpen(false);
    onSelect(tab);
    // Un changement d'onglet sur telephone repart du haut de la section,
    // comme un changement d'ecran.
    window.scrollTo({ top: 0 });
  }

  return (
    <div className="lg:hidden">
      {moreOpen ? (
        <>
          <button
            aria-label="Fermer le menu Plus"
            className="fixed inset-0 z-30 bg-(--personnel-bar)/70"
            onClick={() => setMoreOpen(false)}
            tabIndex={-1}
            type="button"
          />
          <div
            aria-label="Autres sections du pôle Personnel"
            className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 border-t border-(--personnel-border) bg-(--personnel-card) px-4 pb-4 pt-3"
            id={morePanelId}
            role="region"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-(--personnel-text-secondary)">
              Plus
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {moreItems.map((item) => (
                <button
                  aria-current={activeTab === item.id ? "page" : undefined}
                  className={`min-h-12 rounded-md border px-3 text-left text-base font-semibold ${
                    activeTab === item.id
                      ? "border-(--personnel-accent)/60 bg-(--personnel-accent)/15 text-(--personnel-accent)"
                      : "border-(--personnel-border) bg-(--personnel-page) text-(--personnel-text)"
                  }`}
                  key={item.id}
                  onClick={() => select(item.id)}
                  type="button"
                >
                  {item.label}
                </button>
              ))}
            </div>
            <Link
              className="mt-3 flex min-h-12 items-center justify-center rounded-md border border-(--personnel-border) px-3 text-base font-semibold text-(--personnel-text-secondary)"
              href="/interface"
            >
              Retour au cockpit
            </Link>
            {/*
              Acces depuis le telephone aux reglages du pole : page dediee qui
              ne rend que la carte « Partage avec l'IA » (DEC-018). L'ecran
              Reglages du cockpit s'ouvrait sur « General », avec une barre
              d'onglets trop etroite pour le telephone.
            */}
            <Link
              className="mt-2 flex min-h-12 items-center justify-center rounded-md border border-(--personnel-border) px-3 text-base font-semibold text-(--personnel-text-secondary)"
              href="/interface/personnel/reglages"
            >
              Réglages
            </Link>
            {/*
              Sous lg, l'en-tete public et le bandeau de session, qui portent
              les deux boutons de deconnexion du cockpit, sont masques sur cette
              page (HideBelowLgOnPersonnel). Meme action serveur `logout`
              (app/login/actions.ts), sans logique d'authentification propre :
              ce composant ne lit ni n'ecrit aucune donnee.
            */}
            <form action={logout} className="mt-2">
              <button
                className="flex min-h-12 w-full items-center justify-center rounded-md border border-(--personnel-border) px-3 text-base font-semibold text-(--personnel-text-secondary)"
                type="submit"
              >
                Se déconnecter
              </button>
            </form>
          </div>
        </>
      ) : null}

      <nav
        aria-label="Navigation du pôle Personnel"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-(--personnel-border) bg-(--personnel-bar)/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
      >
        <ul className="grid h-16 grid-cols-5">
          {primaryItems.map((item) => {
            const active = activeTab === item.id && !moreOpen;

            return (
              <li key={item.id}>
                <button
                  aria-current={active ? "page" : undefined}
                  className={`flex h-full w-full items-center justify-center px-1 text-xs font-semibold ${
                    active ? "text-(--personnel-accent)" : "text-(--personnel-text-secondary)"
                  }`}
                  onClick={() => select(item.id)}
                  type="button"
                >
                  <span
                    className={`rounded-md px-2 py-1.5 ${
                      active ? "bg-(--personnel-accent)/15" : ""
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              </li>
            );
          })}
          <li>
            <button
              aria-controls={moreOpen ? morePanelId : undefined}
              aria-expanded={moreOpen}
              className={`flex h-full w-full items-center justify-center px-1 text-xs font-semibold ${
                moreOpen || moreIsActive ? "text-(--personnel-accent)" : "text-(--personnel-text-secondary)"
              }`}
              onClick={() => setMoreOpen((open) => !open)}
              type="button"
            >
              <span
                className={`rounded-md px-2 py-1.5 ${
                  moreOpen || moreIsActive ? "bg-(--personnel-accent)/15" : ""
                }`}
              >
                Plus
              </span>
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}
