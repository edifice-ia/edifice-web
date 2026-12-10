import type { MetadataRoute } from "next";

// Manifeste de la PWA minimale (DEC-017, premiere tranche : « PWA minimale »).
// Il permet d'ajouter le pole Personnel a l'ecran d'accueil de l'iPhone et de
// l'ouvrir en plein ecran, sans barre Safari. Next le sert a
// /manifest.webmanifest et ajoute lui-meme la balise <link rel="manifest"> :
// le layout racine n'est pas modifie.
//
// Volontairement absent : aucun service worker, aucun mode hors-ligne. Sans
// reseau, l'application installee affiche l'erreur du navigateur.
//
// Icones :
// - 192 et 512 px : public/icons/, reduites depuis public/edifice-logo-cyan.png ;
// - 180 px (apple-touch-icon) : app/apple-icon.png, deja present, que Next
//   declare automatiquement. Il n'est pas repete ici, pour ne pas le doubler.
//
// Couleurs : --personnel-page de app/interface/personnel/personnel-theme.module.css
// (#03070b), recopiee en dur, car un manifeste ne peut pas lire une variable
// CSS. A garder alignee avec ce fichier.
const PERSONNEL_PAGE_COLOR = "#03070b";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Édifice",
    short_name: "Édifice",
    start_url: "/interface/personnel",
    display: "standalone",
    background_color: PERSONNEL_PAGE_COLOR,
    theme_color: PERSONNEL_PAGE_COLOR,
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
