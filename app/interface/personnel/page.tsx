import type { Metadata, Viewport } from "next";
import { CockpitHeader } from "@/components/cockpit/CockpitHeader";
import { readCalendarEventsForParisRange } from "@/lib/server/calendar/calendar-events-store";
import type { CockpitCalendarTodayState } from "@/types/cockpit";
import { PersonalDashboardClient } from "./PersonalDashboardClient";
import styles from "./personnel-theme.module.css";

export const metadata: Metadata = {
  title: "Personnel - L'Édifice",
};

// Fusionne avec le viewport du layout racine, cle par cle. "cover" fait
// remonter les marges de securite de l'iPhone dans env(safe-area-inset-*),
// dont la barre de navigation basse a besoin. Le zoom n'est pas bloque.
export const viewport: Viewport = {
  viewportFit: "cover",
};

const calendarReadFallback: CockpitCalendarTodayState = {
  connected: false,
  events: [],
  readError: "Lecture calendrier indisponible.",
};

export default async function PersonnelPage() {
  const [calendarToday, calendarUpcoming] = await Promise.all([
    // Meme fonction de lecture que le Cockpit (calendar-events-store), plage
    // "aujourd'hui" pour Agenda du jour...
    readCalendarEventsForParisRange().catch(() => calendarReadFallback),
    // ...et les 7 prochains jours (a partir de demain) pour Reperes a venir.
    readCalendarEventsForParisRange({ startDayOffset: 1, days: 7 }).catch(
      () => calendarReadFallback,
    ),
  ]);

  return (
    // Les tokens de couleur du pole sont scopes a ce conteneur.
    <div className={styles.theme}>
      {/* Sous lg, l'en-tete compact du dashboard le remplace. */}
      <div className="hidden lg:block">
        <CockpitHeader
          eyebrow="Personnel"
          title="Personnel"
          description="OS personnel pour suivre énergie, objectifs, routines, notes et décisions du quotidien."
          status="Experimental"
        />
      </div>
      <PersonalDashboardClient
        calendarToday={calendarToday}
        calendarUpcoming={calendarUpcoming}
      />
    </div>
  );
}
