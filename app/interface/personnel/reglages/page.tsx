import type { Metadata } from "next";
import Link from "next/link";
import { SettingsPersonalDataSwitches } from "@/app/interface/settings/SettingsPersonalDataSwitches";
import styles from "../personnel-theme.module.css";

// Reglages du pole Personnel, accessibles depuis le telephone (DEC-018).
//
// L'ecran Reglages du cockpit s'ouvre sur « General » et sa barre d'onglets
// est trop etroite sur telephone : cette page ne rend que la carte « Partage
// avec l'IA », sans la dupliquer — c'est le meme composant que dans
// Reglages > Personnel.
//
// Garde : heritee de app/interface/layout.tsx (requirePrivateCockpitAccess),
// comme app/interface/personnel/page.tsx ; le middleware bloque aussi
// /interface pour le role reviewer. Aucune garde propre n'est ajoutee ici.
//
// Sous lg, HideBelowLgOnPersonnel masque l'en-tete public et la barre
// laterale sur tout /interface/personnel/* : cette page porte donc son propre
// en-tete, avec le retour au pole.
export const metadata: Metadata = {
  title: "Réglages du Personnel - L'Édifice",
};

// Espace de bas de page sous lg : un bouton flottant en bas d'ecran
// recouvrait la fin de la carte sur telephone. La marge suffit a laisser la
// derniere bascule entierement visible et touchable ; elle tombe a zero au
// dessus de lg.
export default function PersonnelReglagesPage() {
  return (
    <div className={`${styles.theme} grid gap-4 pb-28 lg:pb-0`}>
      <div className="sticky top-0 z-20 -mx-4 flex items-center justify-between gap-3 border-b border-(--personnel-border) bg-(--personnel-bar)/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:rounded-lg lg:border lg:px-5">
        <h1 className="text-lg font-semibold text-(--personnel-text)">Réglages du Personnel</h1>
        <Link
          className="flex min-h-11 shrink-0 items-center rounded-md border border-(--personnel-border) px-3 text-sm font-semibold text-(--personnel-text-secondary)"
          href="/interface/personnel"
        >
          ← Personnel
        </Link>
      </div>

      <SettingsPersonalDataSwitches context="standalone" />
    </div>
  );
}
