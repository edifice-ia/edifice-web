"use client";

import { usePathname } from "next/navigation";

// Coque mobile du pole Personnel (DEC-017, etape 3) : sous lg, sur
// /interface/personnel uniquement, l'en-tete public, la barre laterale
// descriptive, le bandeau de session et le pied de page sont masques. Le pole
// porte alors son propre en-tete compact et sa barre de navigation basse.
//
// Le conteneur est en `display: contents` : au-dessus de lg, et sur toutes les
// autres pages a toutes les tailles, il ne cree aucune boite. La mise en page
// reste celle d'avant, y compris l'en-tete `sticky`, dont le bloc conteneur
// demeure le parent d'origine.
const PERSONNEL_PATH = "/interface/personnel";

export function isPersonnelPath(pathname: string | null) {
  return (
    pathname === PERSONNEL_PATH ||
    (pathname?.startsWith(`${PERSONNEL_PATH}/`) ?? false)
  );
}

export function HideBelowLgOnPersonnel({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className={isPersonnelPath(pathname) ? "hidden lg:contents" : "contents"}>
      {children}
    </div>
  );
}
