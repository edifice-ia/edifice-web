"use client";

import type { ReactNode } from "react";
import { useSyncExternalStore } from "react";
import Link from "next/link";
import {
  getPersonalConnectors,
  type PersonalConnector,
  type PersonalConnectorCapability,
} from "@/lib/personal/connectors";
import type { CockpitCalendarTodayState } from "@/types/cockpit";
import { PersonalGoalsPanel } from "./PersonalGoalsPanel";
import { PersonalHabitsPanel } from "./PersonalHabitsPanel";
import { PersonalJournalPanel } from "./PersonalJournalPanel";
import { PersonalMobileNav } from "./PersonalMobileNav";
import { PersonalNotesPanel } from "./PersonalNotesPanel";
import { PersonalTasksPanel } from "./PersonalTasksPanel";
import { PersonalEmptyState, PersonalModuleCard } from "./PersonalPrimitives";

type PersonalTab =
  | "summary"
  | "energy"
  | "sleep"
  | "sport"
  | "goals"
  | "tasks"
  | "routines"
  | "journal"
  | "notes"
  | "calendar"
  | "sources";

type PersonalTabDefinition = {
  id: PersonalTab;
  label: string;
};

type PersonalCardDefinition = {
  source: string;
  title: string;
};

const personalTabs: PersonalTabDefinition[] = [
  { id: "summary", label: "Résumé" },
  { id: "energy", label: "Énergie" },
  { id: "sleep", label: "Sommeil" },
  { id: "sport", label: "Sport" },
  { id: "goals", label: "Objectifs" },
  { id: "tasks", label: "Tâches" },
  // L'identifiant interne reste "routines" ; seul le libelle suit le nom du
  // module dans 23-modules.md, comme "links" qui pointe sur Ressources.
  { id: "routines", label: "Habitudes" },
  { id: "journal", label: "Journal" },
  { id: "notes", label: "Notes" },
  { id: "calendar", label: "Calendrier" },
  { id: "sources", label: "Sources" },
];

const summaryCards: PersonalCardDefinition[] = [
  {
    title: "Vision du jour",
    source: "Ce bloc sera alimenté par journal / objectifs selon le cas.",
  },
  {
    title: "Énergie",
    source: "Ce bloc sera alimenté par Garmin / journal selon le cas.",
  },
  {
    title: "Sommeil",
    source: "Ce bloc sera alimenté par Garmin / journal selon le cas.",
  },
  {
    title: "Objectifs actifs",
    source: "Ce bloc sera alimenté par objectifs selon le cas.",
  },
  {
    title: "Tâches prioritaires",
    source: "Ce bloc sera alimenté par objectifs / calendrier selon le cas.",
  },
  {
    title: "Journal du jour",
    source: "Ce bloc sera alimenté par journal selon le cas.",
  },
];

// "notes", "journal", "routines", "tasks" et "goals" sont exclus : ces cinq
// onglets n'affichent plus de cartes statiques, ils rendent leur panneau avec
// les donnees reelles.
const tabCards: Record<
  Exclude<
    PersonalTab,
    "summary" | "sources" | "notes" | "journal" | "routines" | "tasks" | "goals"
  >,
  PersonalCardDefinition[]
> = {
  calendar: [
    {
      title: "Agenda du jour",
      source: "Ce bloc sera alimenté par calendrier selon le cas.",
    },
    {
      title: "Repères à venir",
      source: "Ce bloc sera alimenté par calendrier / objectifs selon le cas.",
    },
  ],
  energy: [
    {
      title: "Niveau ressenti",
      source: "Ce bloc sera alimenté par Garmin / journal selon le cas.",
    },
    {
      title: "Signaux à surveiller",
      source: "Ce bloc sera alimenté par journal / routines selon le cas.",
    },
  ],
  sleep: [
    {
      title: "Sommeil récent",
      source: "Ce bloc sera alimenté par Garmin / journal selon le cas.",
    },
    {
      title: "Qualité de récupération",
      source: "Ce bloc sera alimenté par Garmin selon le cas.",
    },
  ],
  sport: [
    {
      title: "Activités sportives",
      source: "Ce bloc sera alimenté par Garmin selon le cas.",
    },
    {
      title: "Récupération",
      source: "Ce bloc sera alimenté par Garmin / journal selon le cas.",
    },
  ],
};

const tabCopy: Record<PersonalTab, { description: string; title: string }> = {
  calendar: {
    title: "Calendrier",
    description: "Rendez-vous, blocs de temps et repères utiles au quotidien.",
  },
  energy: {
    title: "Énergie",
    description: "Lecture calme de l'énergie disponible et des signaux personnels.",
  },
  goals: {
    title: "Objectifs",
    description: "Objectifs actifs, intentions et points de décision personnels.",
  },
  journal: {
    title: "Journal",
    description: "Espace d'écriture, de recul et de suivi des décisions du jour.",
  },
  notes: {
    title: "Notes",
    description: "Idées rapides, repères personnels et fragments à reprendre.",
  },
  routines: {
    title: "Habitudes",
    description: "Routines répétées que l'on veut maintenir ou installer.",
  },
  sleep: {
    title: "Sommeil",
    description: "Suivi de la récupération sans interprétation automatique pour l'instant.",
  },
  sources: {
    title: "Sources",
    description: "Vue de préparation des futures connexions, sans appel API externe.",
  },
  sport: {
    title: "Sport",
    description: "Activités, récupération et signaux physiques quand les sources seront prêtes.",
  },
  summary: {
    title: "Résumé",
    description: "Vue courte pour garder l'essentiel visible sans longue page verticale.",
  },
  tasks: {
    title: "Tâches",
    description: "Actions prioritaires, à clarifier ou à relier aux objectifs.",
  },
};

const capabilityLabels: Record<PersonalConnectorCapability, string> = {
  activities: "Activités",
  body_battery: "Body Battery",
  calendar_events: "Événements calendrier",
  heart_rate: "Fréquence cardiaque",
  notes: "Notes",
  recovery: "Récupération",
  sleep: "Sommeil",
  stress: "Stress",
  tasks: "Tâches",
  transactions: "Transactions",
  vo2max: "VO2 max",
};

function sourceForActiveTab(tab: PersonalTab) {
  if (tab === "calendar") {
    return "Ce bloc sera alimenté par calendrier selon le cas.";
  }

  // "notes", "journal", "routines", "tasks" et "goals" ne passent plus par la
  // branche generique : ils rendent leur panneau avec les donnees reelles.
  return "Ce bloc sera alimenté par Garmin / journal selon le cas.";
}

function connectorStatusClass(connector: PersonalConnector) {
  if (connector.status === "Préparé") {
    return "border-(--personnel-accent)/40 bg-(--personnel-accent)/10 text-(--personnel-accent)";
  }

  if (connector.status === "À connecter") {
    return "border-(--personnel-alert)/40 bg-(--personnel-alert)/12 text-(--personnel-alert)";
  }

  return "border-(--personnel-text-muted)/40 bg-(--personnel-text-muted)/10 text-(--personnel-neutral-text)";
}

export function PersonalSection({
  children,
  description,
  title,
}: {
  children: ReactNode;
  description: string;
  title: string;
}) {
  // Meme forme que SectionContainer (components/cockpit), partage avec le
  // cockpit et laisse intact : seules les couleurs passent par les tokens de
  // personnel-theme.module.css.
  return (
    <section className="rounded-lg border border-(--personnel-border) bg-(--personnel-section) p-5 shadow-[0_18px_60px_rgba(0,0,0,0.22)]">
      <div className="mb-5 min-w-0">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-(--personnel-accent)">
          Personnel
        </p>
        <h2 className="mt-2 text-2xl font-semibold text-(--personnel-text)">{title}</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-(--personnel-text-secondary)">
          {description}
        </p>
      </div>
      {children}
    </section>
  );
}

export function PersonalSummaryGrid() {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {summaryCards.map((card) => (
        <PersonalModuleCard key={card.title} title={card.title}>
          <PersonalEmptyState source={card.source} />
        </PersonalModuleCard>
      ))}
    </div>
  );
}

function formatEventTime(value: string | null) {
  if (!value) {
    return "";
  }

  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatEventDay(value: string | null) {
  if (!value) {
    return "";
  }

  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    weekday: "short",
    day: "2-digit",
    month: "short",
  }).format(new Date(value));
}

// Memes trois etats que CalendarTodayCard cote Cockpit (erreur / non connecte
// / vide), adaptes au style local du module Personnel (PersonalModuleCard,
// PersonalEmptyState) : cf. 06_Modules.md, ce module ne doit pas etre harmonise
// avec les conventions components/cockpit. Difference d'ordre : ici l'erreur
// est testee en premier ; CalendarTodayCard teste encore la connexion d'abord.
export function PersonalCalendarCard({
  calendar,
  emptyLabel,
  showDay = false,
  title,
}: {
  calendar: CockpitCalendarTodayState;
  emptyLabel: string;
  showDay?: boolean;
  title: string;
}) {
  // L'erreur passe AVANT l'absence de connexion : quand l'etat OAuth n'a pas pu
  // etre lu (configuration serveur manquante, base injoignable), la lecture
  // renvoie connected: false ET readError. Tester connected d'abord affichait
  // « Connecte Google Calendar », une invitation trompeuse.
  if (calendar.readError) {
    return (
      <PersonalModuleCard title={title}>
        <div className="rounded-md border border-(--personnel-error)/40 bg-(--personnel-error)/10 p-4">
          <p className="text-sm text-(--personnel-error-text)">{calendar.readError}</p>
        </div>
      </PersonalModuleCard>
    );
  }

  if (!calendar.connected) {
    return (
      <PersonalModuleCard title={title}>
        <div className="rounded-md border border-dashed border-(--personnel-border) bg-(--personnel-page) p-4">
          <p className="text-sm font-semibold text-(--personnel-text)">
            Aucune donnée connectée pour le moment.
          </p>
          <p className="mt-2 text-sm leading-6 text-(--personnel-text-secondary)">
            Connecte Google Calendar pour voir tes événements ici.
          </p>
          <Link
            className="mt-3 inline-flex text-sm font-semibold text-(--personnel-accent) hover:underline"
            href="/interface/settings/connections"
          >
            Connecter Google Calendar
          </Link>
        </div>
      </PersonalModuleCard>
    );
  }

  if (calendar.events.length === 0) {
    return (
      <PersonalModuleCard title={title}>
        <PersonalEmptyState source={emptyLabel} />
      </PersonalModuleCard>
    );
  }

  return (
    <PersonalModuleCard title={title}>
      <div className="grid gap-2">
        {calendar.events.map((event) => (
          <div
            className="rounded-md border border-(--personnel-border) bg-(--personnel-page) px-3 py-2"
            key={event.id}
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-semibold text-(--personnel-text)">{event.title}</p>
              <span className="shrink-0 text-xs font-semibold text-(--personnel-accent)">
                {event.isAllDay
                  ? showDay
                    ? `${formatEventDay(event.startsAt)} · Journée entière`
                    : "Journée entière"
                  : showDay
                    ? `${formatEventDay(event.startsAt)} · ${formatEventTime(event.startsAt)}`
                    : formatEventTime(event.startsAt)}
              </span>
            </div>
            {event.location ? (
              <p className="mt-1 text-xs text-(--personnel-text-secondary)">{event.location}</p>
            ) : null}
          </div>
        ))}
      </div>
    </PersonalModuleCard>
  );
}

export function PersonalSourcesGrid() {
  const connectors = getPersonalConnectors();

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {connectors.map((connector) => (
        <PersonalModuleCard key={connector.id} title={connector.label}>
          <div className="grid gap-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <p className="text-sm leading-6 text-(--personnel-text-secondary)">
                {connector.description}
              </p>
              <span
                className={`shrink-0 rounded-md border px-2.5 py-1 text-xs font-semibold ${connectorStatusClass(
                  connector,
                )}`}
              >
                {connector.status}
              </span>
            </div>

            <div className="rounded-md border border-(--personnel-border) bg-(--personnel-page) p-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-(--personnel-text-secondary)">
                Données prévues
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {connector.capabilities.map((capability) => (
                  <span
                    className="rounded-md border border-(--personnel-border) bg-(--personnel-card) px-2 py-1 text-xs font-semibold text-(--personnel-text)"
                    key={capability}
                  >
                    {capabilityLabels[capability]}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-md border border-(--personnel-border) bg-(--personnel-page) p-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-(--personnel-text-secondary)">
                {"Variables d'environnement requises"}
              </p>
              {connector.requiredEnvVars.length ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {connector.requiredEnvVars.map((envVar) => (
                    <code
                      className="rounded-md border border-(--personnel-border) bg-(--personnel-card) px-2 py-1 text-xs text-(--personnel-text)"
                      key={envVar}
                    >
                      {envVar}
                    </code>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-sm text-(--personnel-text-secondary)">
                  Aucune variable requise pour le moment.
                </p>
              )}
            </div>

            <button
              className="w-fit rounded-md border border-(--personnel-border) bg-(--personnel-page) px-3 py-2 text-sm font-semibold text-(--personnel-text-muted)"
              disabled
              type="button"
            >
              Connexion bientôt disponible
            </button>
          </div>
        </PersonalModuleCard>
      ))}
    </div>
  );
}

const ACTIVE_TAB_STORAGE_KEY = "personal-active-tab";

// Petit store externe adosse a sessionStorage, pour que useSyncExternalStore
// puisse distinguer instantane serveur et instantane client. Les abonnes sont
// notifies a l'ecriture : un clic sur un onglet declenche le re-rendu, sans
// etat React duplique a cote du stockage.
let activeTabListeners: Array<() => void> = [];

function subscribeActiveTab(listener: () => void) {
  activeTabListeners = [...activeTabListeners, listener];

  return () => {
    activeTabListeners = activeTabListeners.filter((entry) => entry !== listener);
  };
}

// Instantane serveur : toujours le meme onglet, puisque le serveur n'a acces a
// aucun stockage navigateur. React s'en sert aussi pour le rendu d'hydratation,
// ce qui rend les deux premiers rendus identiques par construction.
function getServerActiveTab(): PersonalTab {
  return "summary";
}

function readStoredActiveTab(): PersonalTab {
  const saved = window.sessionStorage.getItem(ACTIVE_TAB_STORAGE_KEY);

  return saved && personalTabs.some((tab) => tab.id === saved)
    ? (saved as PersonalTab)
    : "summary";
}

function writeStoredActiveTab(tab: PersonalTab) {
  window.sessionStorage.setItem(ACTIVE_TAB_STORAGE_KEY, tab);
  activeTabListeners.forEach((listener) => listener());
}

// Navigation sous lg (DEC-017, etape 3). Chaque onglet recoit exactement une
// place : le Record l'impose au compilateur, si bien qu'un onglet ajoute a
// PersonalTab sans place ici ne compile pas, et ne peut donc pas devenir
// inaccessible sur telephone. `label` remplace le libelle desktop quand il est
// donne. Aucun onglet « Brief » : le brief quotidien n'a pas d'interface, et
// DEC-017 le garde hors production.
const mobileNavPlacement: Record<
  PersonalTab,
  { group: "primary" | "more"; label?: string }
> = {
  summary: { group: "primary", label: "Aujourd'hui" },
  routines: { group: "primary" },
  tasks: { group: "primary" },
  calendar: { group: "primary" },
  notes: { group: "more" },
  journal: { group: "more" },
  goals: { group: "more" },
  sport: { group: "more" },
  energy: { group: "more" },
  sleep: { group: "more" },
  sources: { group: "more" },
};

function mobileTabsFor(group: "primary" | "more") {
  // Ordre de mobileNavPlacement, et non de personalTabs : la barre basse suit
  // l'usage quotidien, pas l'ordre des onglets desktop.
  return (Object.keys(mobileNavPlacement) as PersonalTab[])
    .filter((id) => mobileNavPlacement[id].group === group)
    .map((id) => ({
      id,
      label:
        mobileNavPlacement[id].label ??
        personalTabs.find((tab) => tab.id === id)?.label ??
        id,
    }));
}

const mobilePrimaryTabs = mobileTabsFor("primary");
const mobileMoreTabs = mobileTabsFor("more");

// En-tete compact sous lg : remplace l'en-tete public, le bandeau de session et
// le CockpitHeader, masques sur cette page par HideBelowLgOnPersonnel et par
// page.tsx.
function PersonalMobileHeader() {
  return (
    <div className="sticky top-0 z-20 -mx-4 mb-4 flex items-center justify-between gap-3 border-b border-(--personnel-border) bg-(--personnel-bar)/95 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] backdrop-blur sm:-mx-6 sm:px-6 lg:hidden">
      <p className="text-lg font-semibold text-(--personnel-text)">
        <span className="text-(--personnel-accent)">L’Édifice</span> · Personnel
      </p>
      <Link
        className="flex min-h-11 items-center rounded-md border border-(--personnel-border) px-3 text-sm font-semibold text-(--personnel-text-secondary)"
        href="/interface"
      >
        Cockpit
      </Link>
    </div>
  );
}

export function PersonalTabs({
  activeTab,
  onSelect,
}: {
  activeTab: PersonalTab;
  onSelect: (tab: PersonalTab) => void;
}) {
  return (
    <div className="sticky top-0 z-20 mb-6 -mx-2 hidden overflow-x-auto border-b border-(--personnel-border) bg-(--personnel-bar)/95 px-2 py-3 backdrop-blur lg:block">
      <div className="flex min-w-max gap-2">
        {personalTabs.map((tab) => (
          <button
            className={`shrink-0 rounded-md border px-4 py-2 text-sm font-semibold transition ${
              activeTab === tab.id
                ? "border-(--personnel-accent)/60 bg-(--personnel-accent)/15 text-(--personnel-accent)"
                : "border-(--personnel-border) bg-(--personnel-card) text-(--personnel-text-secondary) hover:border-(--personnel-accent)/40 hover:text-(--personnel-text)"
            }`}
            key={tab.id}
            onClick={() => onSelect(tab.id)}
            type="button"
          >
            {tab.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function PersonalDashboardClient({
  calendarToday,
  calendarUpcoming,
}: {
  calendarToday: CockpitCalendarTodayState;
  calendarUpcoming: CockpitCalendarTodayState;
}) {
  // sessionStorage est la source unique de l'onglet actif, lue via
  // useSyncExternalStore : son instantane serveur est distinct, ce qui garantit
  // que le rendu serveur et le premier rendu client sont identiques.
  //
  // L'onglet memorise etait auparavant lu dans l'initialiseur de useState. Le
  // serveur n'a pas de window et rendait donc "summary" actif, tandis que le
  // premier rendu client lisait sessionStorage et rendait un autre onglet
  // actif : les deux arbres differaient sur la className des boutons d'onglet
  // (accent contre neutre), d'ou l'erreur d'hydratation. Elle ne se declenchait
  // qu'apres avoir visite un onglet autre que Resume puis recharge la page,
  // puisqu'il faut que sessionStorage contienne autre chose que "summary".
  const activeTab = useSyncExternalStore(
    subscribeActiveTab,
    readStoredActiveTab,
    getServerActiveTab,
  );

  function selectTab(tab: PersonalTab) {
    writeStoredActiveTab(tab);
  }

  const activeCopy = tabCopy[activeTab];

  return (
    <div className="pb-[calc(5rem+env(safe-area-inset-bottom))] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] lg:p-0">
      <PersonalMobileHeader />
      <PersonalTabs activeTab={activeTab} onSelect={selectTab} />
      <PersonalMobileNav
        activeTab={activeTab}
        moreItems={mobileMoreTabs}
        onSelect={selectTab}
        primaryItems={mobilePrimaryTabs}
      />

      {activeTab === "summary" ? (
        <PersonalSection description={activeCopy.description} title={activeCopy.title}>
          <PersonalSummaryGrid />
        </PersonalSection>
      ) : null}

      {activeTab === "sources" ? (
        <PersonalSection description={activeCopy.description} title={activeCopy.title}>
          <PersonalSourcesGrid />
        </PersonalSection>
      ) : null}

      {activeTab === "notes" ? (
        <PersonalSection description={activeCopy.description} title={activeCopy.title}>
          <PersonalNotesPanel />
        </PersonalSection>
      ) : null}

      {activeTab === "journal" ? (
        <PersonalSection description={activeCopy.description} title={activeCopy.title}>
          <PersonalJournalPanel />
        </PersonalSection>
      ) : null}

      {activeTab === "routines" ? (
        <PersonalSection description={activeCopy.description} title={activeCopy.title}>
          <PersonalHabitsPanel />
        </PersonalSection>
      ) : null}

      {activeTab === "tasks" ? (
        <PersonalSection description={activeCopy.description} title={activeCopy.title}>
          <PersonalTasksPanel />
        </PersonalSection>
      ) : null}

      {activeTab === "goals" ? (
        <PersonalSection description={activeCopy.description} title={activeCopy.title}>
          <PersonalGoalsPanel />
        </PersonalSection>
      ) : null}

      {activeTab === "calendar" ? (
        <PersonalSection description={activeCopy.description} title={activeCopy.title}>
          <div className="grid gap-4 lg:grid-cols-2">
            <PersonalCalendarCard
              calendar={calendarToday}
              emptyLabel="Aucun événement aujourd'hui."
              title={tabCards.calendar[0].title}
            />
            <PersonalCalendarCard
              calendar={calendarUpcoming}
              emptyLabel="Aucun événement dans les 7 prochains jours."
              showDay
              title={tabCards.calendar[1].title}
            />
          </div>
        </PersonalSection>
      ) : null}

      {activeTab !== "summary" &&
      activeTab !== "sources" &&
      activeTab !== "calendar" &&
      activeTab !== "notes" &&
      activeTab !== "journal" &&
      activeTab !== "routines" &&
      activeTab !== "tasks" &&
      activeTab !== "goals" ? (
        <PersonalSection description={activeCopy.description} title={activeCopy.title}>
          <div className="grid gap-4 lg:grid-cols-2">
            {tabCards[activeTab].map((card) => (
              <PersonalModuleCard key={card.title} title={card.title}>
                <PersonalEmptyState source={card.source} />
              </PersonalModuleCard>
            ))}
          </div>
          <div className="mt-4">
            <PersonalEmptyState source={sourceForActiveTab(activeTab)} />
          </div>
        </PersonalSection>
      ) : null}
    </div>
  );
}
