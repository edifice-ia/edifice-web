# Modules

Statut : source de vérité initiale  
Dernière mise à jour : 2026-11-24

## Sommaire

- [Rôle du document](#rôle-du-document)
- [Modules cockpit](#modules-cockpit)
- [Paramètres (Réglages)](#paramètres-réglages)
- [Bibliothèque (v1.0) — reprise par Ressources](#bibliothèque-v10--reprise-par-ressources)
- [Modules de création](#modules-de-création)
- [Modules de publication](#modules-de-publication)
- [Modules d'observation](#modules-dobservation)
- [Modules personnels](#modules-personnels)
- [Espace Academy — squelette, programmes, arbre et leçon ; création, archivage et restauration ; objectifs et ressources pédagogiques](#espace-academy--squelette-programmes-arbre-et-leçon--création-archivage-et-restauration--objectifs-et-ressources-pédagogiques)
- [Service renderer](#service-renderer)
- [Liens utiles](#liens-utiles)
- [À mettre à jour](#à-mettre-à-jour)

## Rôle du document

Ce fichier cartographie les modules fonctionnels du produit et leurs responsabilités.

## Modules cockpit

### Assistant de L'Édifice

Point central de conversation, analyse et orchestration. Il s'appuie sur :

- `lib/server/assistant/build-project-context.ts`
- `lib/server/assistant/global-assistant.ts`
- `lib/server/assistant-workflows/engine.ts`
- `components/cockpit/AssistantCommandCenter.tsx`

**Ce module n'appelle aucun LLM.** `answerConversation` est une cascade de correspondance de mots-clés qui assemble du texte à partir d'un contexte pré-calculé, sans prompt, sans modèle et sans `tools`. Il n'y a pas non plus d'historique de conversation, et `buildProjectContext()` ne prend aucun `userId` — le contexte est entièrement projet, sans rien de Personnel ni de Trajectoire. Constat de l'audit du 2026-08-04, état assumé et non défaut : voir [Décisions](./03_Decisions.md) DEC-011, qui porte aussi la consigne de **ne pas étendre cette cascade** pour y brancher la lecture d'un module. Depuis le 2026-11-22, DEC-015 précise la forme du futur service commun IA, multi-fournisseurs, que l'Assistant utilisera le jour où il passera à un LLM ; l'état décrit ici est inchangé.

### Cockpit général

Vue d'ensemble des modules, statuts, risques et ressources. Fichiers principaux :

- `app/interface`
- `components/cockpit`
- `lib/cockpit`
- `types/cockpit.ts`

### Ressources

Annuaire de liens vers les consoles externes nécessaires au pilotage (Vercel, Supabase, GitHub, consoles développeurs des plateformes, OVHcloud), plus un raccourci vers la mémoire projet. À maintenir avec `/knowledge` sans le remplacer.

Fichiers :

- `app/interface/resources/page.tsx` et `app/interface/resources/memory/page.tsx`
- `components/cockpit/ProjectResourcesView.tsx`
- `lib/resources/project-resources.ts` (les données, en dur)

Le module est **entièrement déclaratif** : `projectResources` est une liste écrite à la main, et les deux statuts affichés par ressource (`linkStatus`, `projectStatus`) sont des chaînes saisies, jamais calculées. Aucune sonde ne teste les URL. `linkStatus` valait `"accessible"` sur les 27 ressources — une valeur constante, donc sans information, rendue en badge vert à côté d'un état projet présenté comme distinct, ce qui laissait croire à une vérification indépendante. Le champ est désormais à `"non testé"` partout, ce qui est la seule valeur exacte tant qu'aucune sonde n'existe, et l'en-tête de la page annonce que les deux statuts sont déclaratifs. `projectStatus` reste un jugement éditorial assumé, à relire à la main.

Deux limites connues, non corrigées faute d'arbitrage produit : six paires d'entrées pointent vers la même URL sous deux noms (`GitHub`/`GitHub repository`, `Supabase Dashboard`/`Supabase project`, `Vercel Dashboard`/`Vercel project`, `OVHcloud domaine`/`DNS`, `OVHcloud mails`/`Email professionnel`, `Documentation interne Edifice`/`Notion`), ce qui gonfle le compteur « N ressources » affiché par catégorie ; et `projectStatus` vieillit sans que rien ne le signale, exactement comme les items déclaratifs de l'Observatoire.

#### Sous-surface : la mémoire projet

`/interface/resources/memory` (`app/interface/resources/memory/page.tsx`) est la **mémoire projet**, rattachée à Ressources et non à l'Assistant, bien que ce soit l'Assistant qui la consomme. C'est une sous-surface à part entière, atteignable par un raccourci depuis la page Ressources, sans entrée propre dans `cockpitNavigation`.

Son rôle : conserver l'état durable du projet — ce qui a été décidé, ce qui est en cours, ce qui bloque — pour que l'Assistant n'ait pas à le reconstruire à chaque conversation. Elle est stockée dans `project_memory` (`supabase/migrations/20260529143000_create_project_memory.sql`, étendue par `20260613180000` et `20260613190000`) et lue côté serveur par `lib/server/project-memory.ts`.

Elle est **lue par l'Assistant en portée large**, la portée du service commun IA décrite dans [20-catalogue-services.md](../Documentation-Strategique/Markdown/20-catalogue-services.md) : l'Assistant voit tout en focus, sans cloisonnement dur, et la mémoire projet fait partie de ce qu'il voit. C'est ce qui justifie qu'elle soit une ressource consultable par l'humain plutôt qu'un état interne de l'Assistant : les deux lisent la même chose, et ce que l'humain corrige à l'écran, l'Assistant le lit ensuite.

Rattachement dans la nouvelle taxonomie : Ressources est une **surface hors taxonomie pôle/espace**, au même titre que Réglages — voir [10-architecture-systeme.md](../Documentation-Strategique/Markdown/10-architecture-systeme.md). La mémoire projet suit ce rattachement.

### Paramètres (Réglages)

Écran de configuration du cockpit, accessible depuis la navigation sous le libellé « Reglages ». Huit onglets : Général, Comptes, Shorts, Voix, Programmation, Connexions, Sécurité, Personnel.

Fichiers :

- `app/interface/settings/page.tsx` et `app/interface/settings/SettingsWorkspaceClient.tsx`
- `app/interface/settings/connections/page.tsx`, `components/cockpit/SettingsConnectionsPanel.tsx` et les contrôles par provider (`MetaConnectionControls`, `OAuthConnectionControls`, `PinterestConnectionControls`, `TikTokConnectionControls`, `YouTubeConnectionControls`)
- `app/interface/settings/SettingsPersonalPanel.tsx` (onglet Personnel)
- `app/api/settings/preferences/route.ts`, `app/api/personal/settings/erase/route.ts`
- `lib/settings-preferences.ts` (types, valeurs par défaut, normalisation) et `lib/server/settings-preferences.ts` (lecture/écriture)
- `lib/personal/data-erasure.ts` (types et validation) et `lib/server/personal/data-erasure-store.ts` (comptes et suppression)
- tables `user_preferences` (`supabase/migrations/20260627170000_create_user_preferences.sql`) et `personal_data_erasure_log` (`supabase/migrations/20260806200000_create_personal_data_erasure_log.sql`)

**Les préférences sont enregistrées mais jamais relues.** C'est le fait le plus important à connaître sur ce module — il vaut pour sept des huit onglets. L'onglet **Personnel** fait exception et agit réellement : voir sa sous-section plus bas. L'onglet Connexions agit lui aussi, mais par ses boutons seulement, pas par ses réglages. Les 18 champs de `GlobalSettingsPreferences` et les overrides par compte sont persistés dans `user_preferences` et rechargés par l'écran de réglages lui-même, mais **aucun autre module ne les lit** : aucun fichier hors `app/interface/settings`, `app/api/settings` et `lib/settings-preferences*` n'importe ce module, n'appelle `readSettingsPreferences` ni ne requête `user_preferences`. L'atelier Shorts, le pipeline voix, la programmation et les garde-fous de publication utilisent leurs propres valeurs par défaut, codées en dur — `defaultVoiceId` par exemple existe aussi comme fonction locale dans `lib/server/voice-pipeline.ts`, qui lit la variable d'environnement `ELEVENLABS_VOICE_ID` et ignore la préférence du même nom. Modifier un réglage ne change donc aucun comportement.

L'écran le dit désormais, plutôt que de câbler 18 réglages à travers le produit — ce serait une refonte, pas une correction :

- un bandeau en tête d'écran énonce que les réglages sont stockés et non appliqués, et situe l'onglet Connexions à part (voir ci-dessous) ;
- l'onglet Sécurité porte son propre avertissement : ses quatre bascules de confirmation ne pilotent aucun garde-fou. Les confirmations réellement appliquées sont codées dans les workflows concernés. En désactiver une ne retire aucune protection, en activer une n'en ajoute aucune — c'était le point le plus dangereux du module, puisqu'il pouvait faire croire à un réglage de sécurité ;
- la mention « Priorité active : réglage compte, puis global, puis défaut » est requalifiée en priorité *prévue* : cette résolution n'est implémentée nulle part ;
- le récapitulatif de bas de page ne dit plus « réglages actifs » mais « enregistrés, non encore appliqués » ;
- la bascule « Génération manuelle obligatoire active » était inerte — toujours cochée, `onChange` vide, jamais enregistrée. Remplacée par une mention en lecture seule, sur le modèle de la limite de rendus simultanés qui, elle, était déjà honnête.

#### Onglet Connexions : ce qui est réel et ce qui ne l'est pas

Cet onglet est le seul du module à agir : ses boutons déclenchent de vrais flux OAuth, et ses boutons de test interrogent les routes de statut, qui lisent le token et interrogent l'API tierce.

Le **badge de statut de chaque carte**, en revanche, ne mesure pas la connexion. `getOAuthStatus` (`lib/oauth/server.ts`) ne lit aucun token : elle vérifie la présence des variables d'environnement requises, d'où les libellés `Configure` / `A configurer`. Seul Pinterest fait exception — `SettingsConnectionsPanel` lit `getOAuthTokenStatus("pinterest")` et affiche `Actif` si un token existe réellement.

La fonction contenait un `if (provider.key === "youtube") return "Connecte"` qui renvoyait une connexion **en dur, inconditionnellement** : la carte YouTube affichait un badge « Connecte » permanent, sans token et même sans variable d'environnement configurée. C'est le même motif que la sonde cassée de l'Observatoire. Supprimé le 2026-08-01 ; YouTube suit désormais la logique commune, et un commentaire sur la fonction interdit d'y réintroduire une valeur affirmative sans lecture de token. Le panneau annonce explicitement ce que le badge mesure.

Suite possible, non faite : étendre à tous les providers la lecture réelle du token, sur le modèle de Pinterest, pour que le badge signifie « connecté » plutôt que « configuré ».

Écart de couverture avec la [documentation stratégique v1.0, archivée](../Archive/v1.0-2026-07/L-Edifice-Documentation-Strategique-de-Reference.md) (section 17), non traité : identité et profil, notifications, sessions actives et journaux d'accès n'existent pas. Des deux capacités de souveraineté que la vision rattache explicitement à ce module, **l'export complet des données reste absent du code** ; la **suppression ciblée** existe désormais pour les quatre modules à saisie manuelle du pôle Personnel (voir ci-dessous), mais **la suppression totale n'existe pas** — le geste ne couvre ni les autres pôles, ni le compte lui-même.

#### Onglet Personnel : « Partage avec l'IA »

Construit le 2026-12-11 ([Décisions](./03_Decisions.md) DEC-018, qui applique DEC-017 (c)). Carte `app/interface/settings/SettingsPersonalDataSwitches.tsx`, montée **au-dessus** de « Vider l'historique » et séparée de lui : six bascules (`role="switch"`, `aria-checked`, 44 px de haut), une par catégorie — Habitudes, Tâches, Notes, Calendrier, Sport, Santé.

**Sens, et rien d'autre** : une catégorie désactivée reste visible et utilisable dans l'application, mais aucune donnée de cette catégorie ne part vers un modèle. Aucune suppression, aucune coupure de synchronisation, aucun masquage. Ce n'est ni le « Désactiver » de [11-modularite-configuration.md](../Documentation-Strategique/Markdown/11-modularite-configuration.md), ni la couche de configuration de DEC-009.

- **Défauts** : les six catégories désactivées, santé comprise, tenues côté serveur dans `lib/personal/data-switches.ts` ; l'absence de ligne en base vaut ce défaut.
- **Journal et Objectifs n'ont pas de catégorie** : ils sont toujours refusés. Toute table absente de `PERSONAL_DATA_TABLE_CATEGORIES` l'est aussi.
- **Point d'application unique** : `requirePersonalDataCategories(userId, categories)` dans `lib/server/personal/data-switches-store.ts`, qui lève `PersonalDataCategoryDisabledError` pour toute catégorie désactivée, inconnue ou sans catégorie. **Aucun appelant aujourd'hui** : aucune fonction IA n'est branchée. L'écran le dit (« Aucune IA n'est branchée aujourd'hui »), pour ne pas laisser croire à un effet visible.
- **Stockage** : table `personal_data_switches` (voir [Base de données](./05_Database.md)), client de session, RLS propriétaire seul. Tant que la migration n'est pas exécutée, la lecture renvoie les défauts avec `storageAvailable: false`, l'écran l'annonce et les bascules sont inactives ; une écriture répond `503` avec un message clair.
- **Route** : `app/api/personal/settings/data-switches/route.ts`, `GET` et `PUT { category, enabled }`, garde `authorizeCockpitApiAccess()`, validation stricte (aucune autre clé acceptée). Les réponses `500` ne renvoient jamais le message brut de la base.
- **Limite reportée** : un traitement sans session (cron) ne peut pas lire ces interrupteurs par le client de session. Le futur brief IA, qui tourne en cron, demandera une lecture serveur dédiée, à décider à cette étape.
- **Accès depuis le téléphone** : page `/interface/personnel/reglages`, ouverte par le lien « Réglages » du panneau « Plus » de la barre mobile.
- **Contrôle** : `npm run personal:data-switches:check`.

#### Onglet Personnel : « Vider l'historique »

Le seul onglet de cet écran dont les réglages agissent, et le seul endroit du dépôt qui **supprime physiquement** des données. Il vide l'historique d'un module Personnel — Notes, Journal et Humeur, Habitudes, Tâches ou Objectifs. Il ne supprime pas le compte, ne touche ni aux connexions, ni aux autres modules du pôle, ni aux autres pôles.

**Un module à la fois, jamais plusieurs.** C'est la propriété structurante de cet écran, et elle descend jusqu'au contrat de la route. La liste de sélection propose une ligne par module, chacune avec son propre bouton nommé — « Vider Notes », « Vider Habitudes ». Il n'existe ni case à cocher, ni bouton commun, ni requête capable d'emporter deux modules.

Le flux est en trois écrans : la liste, une confirmation dédiée au module visé, puis le résultat. **Le nom du module apparaît explicitement sur chacun des trois** — c'est le seul élément qui distingue une confirmation d'une autre, le mot à taper étant générique. À la confirmation, il est sorti du corps du texte : un sur-titre « Module ciblé » puis le libellé en `text-xl`, sur sa propre ligne, puis repris dans la phrase de conséquence, dans le libellé du champ de saisie et sur le bouton final. La confirmation dit aussi ce qui **reste** — « Les autres modules du pôle ne sont pas touchés » — et l'écran de résultat le confirme au passé.

Le mot à taper est `SUPPRIMER`, **générique et identique pour les cinq modules**. Il n'est volontairement pas dérivé du nom du module : c'est le nom affiché qui porte la désignation de la cible, pas le mot tapé. Le champ est vidé à chaque ouverture, sans quoi confirmer un module puis en viser un autre trouverait la saisie déjà faite et le second effacement partirait sans rien retaper.

Le bouton « Vider » n'est **jamais désactivé, même à zéro élément** : un module annoncé à 0 peut conserver des lignes dépendantes orphelines si la cascade a manqué en base (voir DEC-013), et le désactiver fermerait le seul chemin qui les nettoie.

Le contraste avec le reste de l'écran est un piège de conception traité explicitement, pas un détail cosmétique : un bouton qui supprime vraiment, dans un écran où rien d'autre n'agit, serait actionné avec la même légèreté que les bascules inertes d'à côté. Trois conséquences dans le code :

- l'onglet est en **dernière position** et n'est jamais l'onglet par défaut, qui reste `general` ;
- le bandeau « Reglages enregistres, pas encore appliques » et le récapitulatif de bas de page sont **masqués** sur cet onglet — les afficher à côté d'une suppression définitive serait faux et dangereux ;
- le panneau porte son propre bandeau, qui dit l'inverse : cette section agit réellement.

Cinq gardes, dans cet ordre : session obligatoire (`401` sans session) ; **rôle autorisé sur le cockpit privé** (`403` pour un reviewer, garde par défaut posé par [DEC-007](./03_Decisions.md)) ; mot de confirmation `SUPPRIMER` **revalidé côté serveur**, la confirmation de l'interface ne suffisant pas si la route est court-circuitée ; identifiant de module passé par liste blanche, aucun nom de table ne venant jamais du client ; exécution par la clé service-role, avec le filtre `.eq("user_id", …)` centralisé dans une fonction unique du store, dont le paramètre est contraint au type `ErasableTableName` dérivé de `MODULE_TABLES`.

Les deux verbes passent par le **même** helper d'autorisation, `authorizeErasureAccess()`. `GET` compte les lignes de chaque module : le laisser ouvert alors que `POST` est gardé fuiterait des volumes, et deux contrôles écrits séparément auraient fini par diverger. Le `401` et le `403` sont distingués plutôt que fondus en un `403` unique comme ailleurs dans le dépôt — renvoyer `403` à un visiteur sans session enverrait un reviewer déjà connecté sur un écran de connexion.

**L'échec partiel entre modules n'existe pas**, et ce n'est pas une précaution mais une conséquence du contrat : `POST` accepte `module`, jamais `modules`, donc une requête ne peut décrire qu'un seul effacement et il n'y a pas d'état où un module serait supprimé et un autre non. Un appelant resté sur l'ancienne forme `{ modules: [...] }` reçoit une erreur de validation, jamais un effacement partiel. **L'échec partiel à l'intérieur d'un module reste possible** en revanche : sur un module à table dépendante, les dépendantes partent avant la principale, et une erreur entre les deux laisse la principale intacte pour des dépendantes déjà supprimées. Rendre l'ensemble atomique demanderait une fonction Postgres `security definer` — arbitrage non pris.

**Ce store est le seul du pôle à utiliser la clé service-role**, et c'est structurel : `personal_notes`, `personal_journal_entries` et `personal_habits` n'accordent pas `DELETE` à `authenticated` et ne portent aucune policy `DELETE`. La suppression physique y est impossible depuis le client de session, par conception. La contrepartie est que **la service-role contourne RLS** : il n'existe ici aucun garde en base, et le seul filtre d'isolation est ce `.eq("user_id", …)`. C'est le point le plus dangereux du chantier, d'où sa centralisation dans `deleteOwnedRows` — aucun appel direct à `.delete()` ne doit être écrit ailleurs dans ce fichier.

**Habitudes est le premier module effaçable à deux tables**, et ses réalisations sont supprimées **explicitement** avant ses habitudes, plutôt que laissées à la cascade de la clé étrangère composite. La cascade existe bien dans la migration, mais ce module a précisément connu une migration appliquée partiellement en base — l'incident RLS documenté plus bas. Si la contrainte manque en production, la cascade ne se produit pas et les réalisations survivent à leur habitude : des lignes orphelines qu'aucun écran ne montre plus, après un geste qui promettait de tout effacer.

**C'est une règle du dépôt depuis le 2026-09-09.** Elle ne l'était pas avant : le patron était déduit d'un unique module et dépendait d'une propriété qui n'a rien d'universel — `deleteOwnedRows` filtre sur `user_id`, ce qui suppose que chaque table dépendante porte cette colonne. Les catégories de Journal ont fourni le deuxième module attendu, de forme comparable et portant bien `user_id`, ce qui a fait passer [DEC-013](./03_Decisions.md) en `actif`. Corollaire à respecter pour toute nouvelle table dépendante : elle doit porter `user_id`, dénormalisé s'il le faut.

Le compte affiché reste exprimé dans l'unité que l'utilisateur reconnaît — une habitude, pas une ligne. Mais le taire ferait annoncer « 3 éléments » pour une suppression qui en détruit des centaines. Deux champs portent cette nuance de bout en bout :

- **`cascadeLabel`**, déclaré sur le module dans `ERASABLE_MODULES` et repropagé par le résumé serveur. Renseigné pour Habitudes (`"réalisations"`) et, depuis le 2026-09-16, pour Journal (`"attributions de catégories"`), avec le premier écran qui crée des liaisons. Notes et Tâches tiennent dans une table. **Toujours un nom féminin pluriel** : les phrases de l'écran l'accordent ainsi. Il produit la mention `+ réalisations` à côté du compte dans la liste, la phrase « et toutes les réalisations associées » à la confirmation, et l'avertissement qui suit le compte : ce compte ne comprend pas les réalisations, elles sont supprimées aussi. **Cet avertissement est neutre sur le volume.** Deux champs facultatifs le complètent, lus dans `ERASABLE_MODULES` par l'écran et non transmis par le serveur : `cascadeVolumeNote`, renseigné pour Habitudes seul — « et elles sont bien plus nombreuses », vrai pour tout compte par construction, ce que rien ne garantit pour Journal — et `cascadeSurvivalNote`, renseigné pour Journal seul — « Les catégories elles-mêmes sont conservées. », parce que « toutes les attributions de catégories associées » se lit facilement comme « toutes les catégories ».
- **`relatedDeletedCount`**, renvoyé par le serveur après coup, qui chiffre les lignes réellement supprimées dans les tables dépendantes. Il est omis pour un module à table unique plutôt que forcé à zéro. L'écran de résultat l'affiche sous la forme « — réalisations : 8 », le libellé venant du `cascadeLabel` du module et **jamais d'un mot écrit dans l'écran**. Sans `cascadeLabel`, rien n'est affiché : c'est ce qui empêchait un vidage de Journal d'annoncer « 0 réalisation » avant qu'il ait le sien ; il affiche désormais « — attributions de catégories : 5 ». La forme libellé-valeur tient au pluriel de `cascadeLabel` — une phrase « et N réalisations » donnerait « 1 réalisations », et un second champ au singulier doublerait la déclaration. Un futur module à table dépendante devra déclarer le sien : c'est la condition pour que son volume dépendant soit nommé et chiffré, comme DEC-012 l'exige.

L'écran de résultat affiche les volumes **renvoyés par le serveur**, pas ceux annoncés à la confirmation. Un écart entre les deux est donc visible plutôt que masqué.

`isErasableModuleId` est **dérivé** de `ERASABLE_MODULES` et non réécrit à la main. Une énumération parallèle finirait par diverger, et la divergence dangereuse est silencieuse : un module retiré de la liste affichée mais toujours accepté par le validateur resterait effaçable par un appel direct à la route.

### Bibliothèque (v1.0) — reprise par Ressources

La [documentation stratégique v1.0, archivée](../Archive/v1.0-2026-07/L-Edifice-Documentation-Strategique-de-Reference.md) décrivait un module Bibliothèque (section 13). **Son repreneur dans la structure actuelle est le module [Ressources](#ressources)** — liens utiles et accès direct aux sites — confirmé par Vincent le 2026-08-01.

La v1.0 portait une ambition plus large que ce qui a été retenu : gestion documentaire centralisée, indexation des documents par entité du graphe (client CRM, projet, dépense), notes liées, sans dupliquer le stockage quand une source externe fait autorité. **Cette part n'a pas été reprise.** La fonction retenue dans le produit réel est plus simple : un annuaire de liens vers les consoles externes, plus le raccourci vers la mémoire projet.

Ce n'est donc ni une dette masquée ni un écart de couverture — c'est un périmètre volontairement réduit. Aucune surface ne prétend offrir l'indexation documentaire.

Ne pas confondre avec la **bibliothèque médias** du domaine contenu (`content_assets`, `components/pinterest/PinterestLibrary.tsx`, `lib/server/media-pipeline.ts`), qui porte le même mot et relève du stockage d'assets de marque.

## Modules de création

### Atelier de contenu

Zone de création et préparation des contenus. Elle couvre notamment les Shorts et Pinterest.

### Atelier Shorts

Pipeline éditorial pour brouillons, visuels, voix, sous-titres, préparation vidéo, scheduling et publication.

Fichiers importants :

- `app/interface/post-creation/shorts`
- `lib/server/media-pipeline.ts`
- `lib/server/voice-pipeline.ts`
- `lib/server/subtitle-pipeline.ts`
- `lib/server/video-preparation.ts`
- `lib/server/shorts-scheduling.ts`

### Pinterest

Gestion de bibliothèque, suggestions de tableaux, reviews et publication test contrôlée.

Fichiers importants :

- `components/pinterest`
- `lib/server/pinterest-publisher.ts`
- `lib/server/pinterest-reviews.ts`
- `scripts/sync-pinterest-to-supabase.mjs`

## Modules de publication

**Divergence connue et acceptée sur tout ce groupe.** La documentation stratégique du 2026-08-01 fait de la publication un **service commun** — plomberie consommée depuis une marque, jamais une destination qu'on visite ([20-catalogue-services.md](../Documentation-Strategique/Markdown/20-catalogue-services.md)). Ces surfaces restent pourtant visibles, avec leurs entrées de navigation, parce que la notion de marque qui devrait les consommer n'existe pas encore (voir DEC-009 dans [03_Decisions.md](./03_Decisions.md)). Les retirer du menu supprimerait un accès fonctionnel réel sans lui offrir de remplacement. Elles resteront des destinations tant que l'espace Contenu n'est pas construit.

La même remarque vaut pour l'atelier **Pilotage IA** (`/interface/post-creation/shorts/pilotage-ia`), qui expose en entrée de menu une capacité que la cible range dans le service commun IA, et pour **Réglages › Connexions** (`/interface/settings/connections`), que la cible rattache au service commun OAuth et Connexions.

### YouTube Publisher

Workflow UI pour l'API YouTube, avec publication réelle contrôlée.

### Pinterest Publisher

Sélection des pins prêts, choix du tableau cible et publication d'un pin test confirmé.

### TikTok, Meta et Instagram

Routes de statut, OAuth et tests de publication existent. Les workflows doivent rester sous validation humaine et dépendre des statuts de review externe lorsque nécessaire.

## Modules d'observation

### Observatoire

Regroupe signaux, alertes, coûts et état système. Fichiers clés :

- `lib/server/observatory/read-model.ts`
- `app/interface/monitoring`
- `app/api/observatory`

`nextRecommendedAction` est dérivé en priorité d'une source live par `getLiveProjectMemory` (`lib/server/observatory/read-model.ts`) : action prioritaire de la mémoire projet, puis premier item `Bloque`, `A migrer` ou `En cours`. Quand aucune de ces sources ne produit de recommandation, la valeur retombe sur `fallbackNextRecommendedAction` (`lib/cockpit/observatory.ts`), dont le texte annonce explicitement qu'il s'agit d'un repli et ne décrit pas l'état du projet. Cette contrainte est délibérée : la constante contenait auparavant une directive figée (« brancher les statuts réels… en commençant par OAuth YouTube et Supabase ») qui, une fois la tâche faite, s'affichait toujours comme « Prochaine pierre » dans `ProjectMemoryPanel` sans que rien ne signale son obsolescence. Toute directive projet remise à cet endroit reproduirait l'écart.

Il n'existe plus de journal de construction codé en dur. `ConstructionJournal` lit les entrées réelles de `project_memory` ; l'ancien `constructionJournalSeed` (une entrée du 29 mai 2026 dont le blocage annoncé était devenu faux) n'était plus rendu dans l'UI mais restait exposé à l'assistant via `projectMemoryForAssistant`, et a été supprimé.

`observatoryItems` (`lib/cockpit/observatory.ts`) définit trois items d'area `Agents` (`agent-assistant`, `agent-generation`, `agent-montage`) qui ne sont rendus nulle part dans l'app : `app/interface/monitoring` n'affiche que l'area `Infrastructure`, et le seul composant qui rendrait aussi `Agents` (`components/cockpit/ProjectObservatory.tsx`) n'est monté sur aucune route — code mort. À traiter séparément (décision de conception UI, pas une correction de transparence) avant de considérer ces trois items comme réellement visibles quelque part.

### Performance de publication

`lib/server/publication-performance.ts` synchronise les métriques de publication réelles pour YouTube (Data API) et Instagram (Graph API), et écrit des instantanés dans `publication_performance_snapshots`. Un moteur de recommandations à seuils (`buildRecommendations`, déclenché à partir d'un nombre minimal d'instantanés) propose des actions ; la décision de l'utilisateur (accepter/ignorer) est persistée dans `publication_performance_recommendation_actions`, jamais appliquée automatiquement.

TikTok reste honnêtement en lecture placeholder pour cette v1 : aucune métrique TikTok n'est synchronisée, le module le signale explicitement dans son état renvoyé plutôt que d'afficher un faux zéro.

### Coûts

Le suivi de coût est porté par `cost_events`, `lib/server/cost-tracking.ts` et les scripts de vérification.

### Trajectoire

Module objectifs/projets/actions. C'est le sous-module de suivi de projets que la [documentation stratégique v1.0, archivée](../Archive/v1.0-2026-07/L-Edifice-Documentation-Strategique-de-Reference.md) rattache au module Développement (section 14), et qu'elle destine à être partagé avec Business et Personnel. Aujourd'hui, seul le croisement en lecture seule avec Personnel existe (voir [Décisions](./03_Decisions.md) DEC-005) ; il n'y a ni module Business ni projets commerciaux dans le code.

Fichiers clés :

- `app/interface/trajectoire` (`page.tsx`, `TrajectoireClient.tsx`)
- `lib/server/trajectoire.ts`
- `app/api/trajectoire/route.ts` et `app/api/trajectoire/[entity]/[id]/route.ts`
- tables `trajectoire_*`

#### Vocabulaire de progression

Trois valeurs distinctes, qui ne doivent jamais être confondues dans l'UI :

- **manuelle** : le champ `progress` saisi par l'utilisateur et stocké en base ;
- **calculée** : dérivée des enfants — part d'actions `fait` pour un objectif, moyenne des progressions retenues des objectifs pour un projet. Elle vaut `null` quand il n'y a pas d'enfant, et l'UI affiche alors `non disponible` ;
- **retenue** : la calculée si elle existe, sinon la manuelle. C'est la valeur des barres de progression et de la métrique « Progression moyenne retenue ».

Cette séparation est la correction d'un écart réel : `calculatedProjectProgress` retombait silencieusement sur `project.progress`, si bien qu'un projet sans objectif affichait sa valeur saisie à la main sous l'étiquette « Progression calculee », juste à côté d'une « Progression manuelle » portant le même chiffre. La carte objectif faisait déjà correctement la distinction ; la carte projet non. La métrique globale, qui moyenne les progressions retenues, indique désormais combien de projets ont une progression réellement calculée.

Le calcul de progression retenue est **implémenté deux fois** : `retainedObjectiveProgress` existe dans `lib/server/trajectoire.ts` et dans `TrajectoireClient.tsx`. Les deux versions sont identiques aujourd'hui, mais rien ne les tient synchronisées — toute modification de la règle doit être faite aux deux endroits.

## Modules personnels

### Personnel

> **Repris le 2026-11-30, en version mobile** — [Décisions](./03_Decisions.md) DEC-017, qui lève la pause posée par DEC-014 le 2026-11-22. Le travail daily-brief non commité reste de côté et le module brief hors production, jusqu'à la vérification des journaux du cron en production. Le volet Vitals reste en pause.

OS personnel distinct du cockpit éditorial : suivi d'énergie, sommeil, sport, objectifs, routines, journal et notes. Sert de surface de lecture pour des connecteurs de données externes et de croisement en lecture seule avec Trajectoire.

La surface s'appelait « Espace intérieur » à l'écran jusqu'au 2026-08-01. Renommée « Personnel » pour suivre la règle de nommage de [10-architecture-systeme.md](../Documentation-Strategique/Markdown/10-architecture-systeme.md) : les noms sont nus à l'écran, sans préfixe de catégorie. La route `/interface/personnel` et les identifiants internes étaient déjà cohérents avec ce nom.

Fichiers clés :

- `app/interface/personnel` : `page.tsx` et `PersonalDashboardClient.tsx`, onglets Résumé, Énergie, Sommeil, Sport, Objectifs, Tâches, Routines, Journal, Notes, Calendrier, Sources.
- `lib/personal/connectors` : registre générique de connecteurs (`registry.ts`, `types.ts`, `sync.ts`, `index.ts`) et un fichier par connecteur (`garmin.ts`, `strava.ts`, `notion.ts`, `finance.ts`, `calendar.ts`).

Le style UI est volontairement distinct des conventions `components/cockpit` (primitives locales, palette propre). Ce n'est pas une dette à corriger : le module Personnel n'est pas un module cockpit et ne doit pas être harmonisé avec lui.

`PersonalModuleCard` et `PersonalEmptyState` vivent depuis le 2026-08-04 dans `app/interface/personnel/PersonalPrimitives.tsx`. Elles étaient définies dans `PersonalDashboardClient.tsx`, ce qui empêchait un panneau de module de vivre dans son propre fichier : le panneau aurait importé ses primitives depuis le dashboard, lequel importe le panneau — cycle. L'extraction a été faite en construisant Notes, et elle est la **préparation des modules suivants** du pôle : Journal, Habitudes et Tâches ont depuis suivi le même patron, Nutrition reste à faire — un fichier par module, important les deux primitives, enveloppé par `PersonalSection` côté aiguillage. `PersonalSection` est resté dans le dashboard : c'est le parent qui l'applique, un panneau n'en a pas besoin.

**Coque mobile — sous `lg` (DEC-017, étape 3, 2026-11-30, non commitée).** Au-dessus de `lg`, la page est inchangée. En dessous, et sur `/interface/personnel` seulement :

- `components/cockpit/HideBelowLgOnPersonnel.tsx`, composant client qui lit `usePathname()`, masque l'en-tête public et le pied de page (`app/layout.tsx`), la barre latérale et le bandeau de session (`CockpitShell`). Le conteneur est en `display: contents` partout ailleurs et au-dessus de `lg` : il ne crée aucune boîte, et l'en-tête `sticky` garde son bloc conteneur d'origine. `page.tsx` masque de même son `CockpitHeader` ;
- `PersonalDashboardClient.tsx` porte à la place un **en-tête compact** collant (`PersonalMobileHeader` : « L'Édifice · Personnel » et un lien « Cockpit » vers `/interface`) et masque la barre d'onglets horizontale ;
- `PersonalMobileNav.tsx` est une **barre de navigation basse** fixe, à cinq entrées : Aujourd'hui (l'onglet `summary`), Habitudes, Tâches, Calendrier, et Plus. Plus ouvre un panneau avec les sept autres onglets — Notes, Journal, Objectifs, Sport, Énergie, Sommeil, Sources — et un lien « Retour au cockpit », suivi depuis le 2026-12-10 d'un bouton **« Se déconnecter »** : sous `lg`, l'en-tête public et le bandeau de session, seuls porteurs de la déconnexion, sont masqués sur cette page, si bien qu'on ne pouvait plus se déconnecter depuis le téléphone. Le bouton est un formulaire qui appelle la même action serveur `logout` (`app/login/actions.ts`) que le cockpit, sans logique d'authentification propre. Depuis le 2026-12-11, un lien **« Réglages »** y mène à **`/interface/personnel/reglages`** (`app/interface/personnel/reglages/page.tsx`), page dédiée qui ne rend que la carte « Partage avec l'IA » — le même composant que Réglages > Personnel, sans copie — avec son propre en-tête « Réglages du Personnel » et un retour au pôle. Le lien visait d'abord `/interface/settings`, qui s'ouvre sur « Général » avec une barre d'onglets trop étroite pour le téléphone. La page hérite de la garde de `app/interface/layout.tsx`, et de la coque mobile (`HideBelowLgOnPersonnel` couvre `/interface/personnel/*`). Le panneau se ferme au choix d'un onglet, par Échap ou par un toucher hors du panneau. Le composant ne reçoit que des listes : la répartition vit dans `mobileNavPlacement`, un `Record<PersonalTab, …>`, si bien qu'un onglet ajouté sans place sur téléphone ne compile pas ;
- **aucun onglet Brief** : le brief quotidien n'a pas d'interface, et DEC-017 le garde hors production ;
- **Énergie et Sommeil sont dans Plus**, bien que la consigne de l'étape ne les cite pas : les en retirer les aurait rendus inaccessibles sur téléphone ;
- **viewport** : `app/layout.tsx` exporte `width: device-width, initialScale: 1`, sans `maximumScale` ni `userScalable` — le zoom n'est pas bloqué. `page.tsx` y ajoute `viewportFit: "cover"`, que Next fusionne clé par clé avec celui du layout, pour que `env(safe-area-inset-*)` porte les marges de l'iPhone. La barre basse, l'en-tête compact et les marges latérales du dashboard s'en servent. `cover` est limité à cette page : appliqué au layout, il aurait fait passer le contenu des autres pages sous l'encoche en paysage ;
- l'onglet actif reste dans `sessionStorage` : une URL par onglet n'est **pas** dans cette étape.

**Vérifié** : lint, `tsc`, build, et les neuf scripts `*:check` existants ; balise viewport servie sur `/login` (`width=device-width, initial-scale=1`). **Non vérifié** : le rendu authentifié de `/interface/personnel`, faute de session dans le navigateur de l'agent, et le rendu sur un vrai iPhone. Le dépôt n'a aucun contrôle automatique des dimensions.

**PWA minimale (2026-12-10)** : `app/manifest.ts`, servi à `/manifest.webmanifest` ; `start_url` `/interface/personnel`, `display: standalone`, couleurs `#03070b` (`--personnel-page`, recopiée en dur), icônes `public/icons/icon-192.png` et `icon-512.png`. L'icône Apple 180 px reste `app/apple-icon.png`. Ni service worker, ni hors-ligne.

**Palette (2026-12-01, validée) : source unique dans `app/interface/personnel/personnel-theme.module.css`**, variables `--personnel-*` scopées à la classe `.theme` posée sur le conteneur de `page.tsx` — ni `:root`, ni `globals.css`, ni le cockpit. Les composants du pôle les lisent en Tailwind v4 (`bg-(--personnel-card)`, opacité comprise) et ne portent plus aucune couleur en dur ; `PersonalSection` reprend la forme de `SectionContainer` sans l'importer, pour ne pas toucher au composant partagé. Valeurs : page et barres `#03070B`, bordure `#1D2A44`, section `#0B1420`, carte `#101B2A`, texte `#F8FAFC` / `#A7B0C0` / `#8B97A8`, accent `#39E6D0` (état fait à 12 %), alerte `#fbbf24` (fond 12 %, bordure 40 %), erreur `#f87171`. Quatre valeurs hors palette validée y sont conservées telles quelles, en attente de décision : `#fecaca`, `#fde68a`, `#cbd5e1`, `#334155`. Le focus des éléments interactifs y est turquoise (`outline: 2px solid` accent) au lieu du bleu de `globals.css`. Les opacités passent par `color-mix` : sans lui (Safari antérieur à 16.2), les fonds translucides s'afficheraient opaques.

**Onglet actif et hydratation.** L'onglet courant est mémorisé dans `sessionStorage` et lu par `useSyncExternalStore`, dont l'instantané serveur renvoie toujours `"summary"`. Ce détour est nécessaire : la valeur était auparavant lue dans l'initialiseur de `useState`, si bien que le rendu serveur (sans `window`) et le premier rendu client divergeaient sur la `className` des boutons d'onglet et sur le titre de section — erreur d'hydratation React à chaque rechargement suivant la visite d'un onglet autre que Résumé. Corrigé le 2026-08-04. Conséquence assumée : Résumé s'affiche brièvement avant la bascule sur l'onglet mémorisé. Porter l'onglet dans l'URL supprimerait ce clignotement et reste possible ; ce serait un changement de comportement, pas une correction.

Le registre `lib/personal/connectors/registry.ts` est conçu pour accueillir plusieurs connecteurs sans réécriture : chaque connecteur déclare son statut (`À connecter`, `Préparé`, `Indisponible`), ses capacités et ses variables d'environnement requises. Statut réel par connecteur :

- **Garmin** : connecteur actif en développement. Voir [Décisions](./03_Decisions.md) DEC-005 et DEC-006.
- **Strava, Notion, Finance, Calendrier** : stubs déclarés pour usage futur, non implémentés. `syncPersonalConnector` renvoie `success: false` tant qu'un connecteur n'est pas branché.

Tables associées : `personal_garmin_daily_stats`, `personal_daily_briefs`, `personal_notes`, `personal_journal_entries`, `personal_habits`, `personal_habit_completions`, `personal_tasks`, `personal_journal_categories`, `personal_journal_entry_categories`, `personal_goals`. Voir [Base de données](./05_Database.md).

**Cinq des onze onglets portent de la donnée saisie** : Notes, Journal, Habitudes, Tâches et Objectifs, ci-dessous. Calendrier affiche des événements réels mais en lecture seule, depuis la synchronisation Google. Les cinq autres — Résumé, Énergie, Sommeil, Sport, Sources — rendent des cartes statiques portant « Ce bloc sera alimenté par … selon le cas ». C'est un écart de couverture assumé, pas une dette masquée : aucune de ces surfaces ne prétend afficher une donnée qu'elle n'a pas.

**Onglet Calendrier : erreur de configuration distincte de l'absence de connexion (2026-12-06).** `readCalendarEventsForParisRange` (`lib/server/calendar/calendar-events-store.ts`) ne transforme plus un échec de lecture de l'état OAuth en « non connecté » : quand `getOAuthTokenStatus` lève une erreur, la lecture renvoie `connected: false` **avec** un `readError` — « Configuration serveur incomplète, contacte l'administrateur. » si `SUPABASE_URL` ou `SUPABASE_SERVICE_ROLE_KEY` manque (présence testée, jamais la valeur), sinon « Lecture de la connexion Google Calendar impossible côté serveur. ». `PersonalCalendarCard` teste l'erreur avant la connexion, si bien que l'invitation « Connecte Google Calendar » n'apparaît plus que lorsque la lecture a réussi et qu'aucun jeton n'existe. Le repli de `page.tsx` (« Lecture calendrier indisponible. ») s'affiche lui aussi comme une erreur, et non plus comme une invitation. **Non traité** : la carte « Calendrier du jour » du Cockpit (`CalendarTodayCard`, `app/interface/overview/OverviewDashboardClient.tsx`) teste encore la connexion d'abord et garde donc l'ancien message dans ce cas.

Un onglet qui reçoit son panneau réel **sort de `tabCards` en même temps** : ses cartes statiques sont retirées, son identifiant sort du `Exclude<…>` qui type ce `Record`, `sourceForActiveTab` cesse de le citer, et la branche générique l'exclut. Les quatre points bougent ensemble — laisser une carte morte derrière un panneau réel serait exactement l'écart que cette section documente.

L'onglet Habitudes s'appelait « Routines » jusqu'au 2026-08-06. Renommé pour suivre le nom du module dans [23-modules.md](../Documentation-Strategique/Markdown/23-modules.md) ; l'identifiant interne reste `routines`, comme `links` qui pointe sur Ressources.

### Notes

Premier module à saisie manuelle du pôle Personnel, construit de bout en bout le 2026-08-04 : table, route API, UI. Rôle conforme à [23-modules.md](../Documentation-Strategique/Markdown/23-modules.md) — garder une information ponctuelle qui ne mérite pas une entrée de journal. Aucune donnée dérivée n'est attendue, et aucune n'est calculée.

Fichiers :

- `supabase/migrations/20260804100000_create_personal_notes.sql` — table `personal_notes`
- `lib/personal/notes.ts` — types et validation, sans I/O
- `lib/server/personal/notes-store.ts` — les quatre opérations base
- `app/api/personal/notes/route.ts` (GET, POST) et `app/api/personal/notes/[id]/route.ts` (PATCH, DELETE)
- `app/interface/personnel/PersonalNotesPanel.tsx` — liste, ajout, édition en place, suppression avec confirmation légère

**Statut réel : store, API et UI en place, testé en conditions réelles.** Création, édition, suppression et persistance du soft delete confirmées par test manuel le 2026-08-04, migration appliquée et réconciliée en production.

**Ce store est le seul du pôle à utiliser le client de session.** `daily-briefs-store.ts` et `calendar-events-store.ts` instancient Supabase avec `SUPABASE_SERVICE_ROLE_KEY`, qui contourne RLS — non par choix de sécurité, mais parce qu'ils s'exécutent sans session utilisateur, depuis un webhook ou un cron. Notes n'a pas cette contrainte : chaque appel arrive par une requête HTTP authentifiée. Le store utilise donc le client de session (`src/lib/supabase/server.ts`, clé anon + cookies), et **RLS devient le garde réel** plutôt qu'une couche contournée par défaut — principe de moindre privilège, voir [13-securite-gouvernance.md](../Documentation-Strategique/Markdown/13-securite-gouvernance.md).

Conséquence à connaître avant de modifier ce module : si les policies de `personal_notes` sont absentes ou mal appliquées, **il n'y a aucun second filet applicatif**. Les filtres `.eq("user_id", userId)` du store sont redondants avec RLS et volontairement conservés, pour rendre l'intention lisible et couvrir un futur passage au service-role.

Deux traits de la table méritent d'être connus :

- **Suppression logique uniquement.** `DELETE /api/personal/notes/[id]` écrit `deleted_at` ; les notes supprimées ne sont jamais listées. Le privilège `DELETE` n'est pas accordé à `authenticated` et **aucune policy DELETE n'existe** : sous RLS, l'absence de policy vaut refus, donc il faudrait ajouter les deux couches pour qu'une suppression physique redevienne possible. C'est la leçon de l'audit `content_assets` du 2026-07-28, où la faille n'était exploitable que parce que le grant et la policy permissive étaient tombés ensemble. La suppression physique relève du geste RGPD « Supprimer l'historique d'un module », qui passera par la clé service-role.
- **`user_id` est `not null` et référence `auth.users`**, contrairement à `personal_calendar_events` dont le `user_id` est nullable — ce dernier est alimenté par une synchronisation sans contexte utilisateur. Une note est toujours écrite par un humain authentifié.

**Rattachement Marque/Projet : extension différée.** [23-modules.md](../Documentation-Strategique/Markdown/23-modules.md) prévoit qu'une note puisse se rattacher à une Marque ou un Projet. Rien de tel n'existe ici, délibérément — voir [Décisions](./03_Decisions.md) DEC-010, commune avec Tâches. Le rattachement se fera par une table de liaison dédiée, sans toucher à `personal_notes` : c'est précisément ce que le modèle en table de liaison de [12-modele-de-donnees.md](../Documentation-Strategique/Markdown/12-modele-de-donnees.md) permet, et la raison de ne pas avoir ajouté une colonne `marque_id` nullable qui serait restée vide indéfiniment.

#### Archives et restauration

`GET /api/personal/notes?archived=true` liste les notes archivées ; la liste active renvoie en plus `archivedCount`, pour que l'écran affiche « Voir les archives (N) » sans second aller-retour. **Il n'existe pas de valeur `all`** : les deux états ne se mélangent jamais dans une même liste, faute de quoi une note archivée pourrait passer pour active.

La restauration est `POST /api/personal/notes/[id]/restore`. Elle remet `deleted_at` à `null` et ne touche à rien d'autre. Côté base, c'est un `UPDATE` : elle emprunte la policy `update` déjà en place, scopée au propriétaire — **aucune policy nouvelle n'a été nécessaire**, puisque archiver est déjà un `UPDATE` de la même colonne.

**Restaurer et supprimer définitivement ne partagent rien**, et c'est le point structurant de cette extension. [11-modularite-configuration.md](../Documentation-Strategique/Markdown/11-modularite-configuration.md) pose qu'éteindre une capacité et supprimer une donnée sont deux intentions différentes qui « ne doivent jamais partager un seul bouton ni une seule confirmation ». Ici la séparation va plus loin que le bouton :

- **trois** fichiers de route distincts depuis le 2026-08-18 — `DELETE /[id]` archive, `POST /[id]/restore` restaure, `DELETE /[id]/permanent` supprime physiquement. Aucun booléen ne fait basculer de l'un à l'autre, et le segment `/permanent` porte l'irréversibilité dans le chemin lui-même ;
- trois fonctions de store distinctes, sans ligne commune ;
- **la suppression physique existe désormais, et à un seul endroit** : `permanentlyDeletePersonalItem`, dans `lib/server/personal/data-erasure-store.ts`. Elle n'est **pas** dans le store du module, et c'est délibéré — ce fichier est le seul du dépôt à supprimer physiquement des données Personnel, invariant qui ne survivrait pas à un éparpillement dans les quatre stores. La table n'accorde toujours pas `DELETE` à `authenticated` et ne porte toujours aucune policy `DELETE` : la suppression passe par la clé service-role, qui contourne RLS, d'où le filtre triple applicatif.

Ce que cette section affirmait jusqu'au 2026-08-18 — « aucune suppression physique n'existe dans ce module, ni route, ni fonction, ni privilège » — n'est donc plus vrai des deux premiers termes. **Le privilège, lui, n'a pas bougé** : `authenticated` ne peut toujours rien supprimer, et c'est ce qui rend la clé service-role nécessaire.

**Le bouton de la liste active s'appelle « Archiver », pas « Supprimer »** — renommé le 2026-08-09, avec la confirmation qui va avec (« Confirmer l'archivage ? »). Le geste n'a jamais rien supprimé physiquement : il écrit `deleted_at` depuis l'origine. Tant que les archives n'existaient pas, l'écart de vocabulaire était discutable ; depuis qu'un écran montre ce que devient l'élément, appeler « Supprimer » une action réversible serait un mensonge de l'interface. Seuls les libellés affichés ont changé — routes, fonctions de store et variables internes gardent leurs noms (`confirmDelete`, `softDeletePersonalNote`, `DELETE /[id]`).

À l'écran, les archives vivent dans une carte séparée, en bordure pointillée et texte atténué. **Deux gestes y sont possibles depuis le 2026-08-18 : « Restaurer » et « Supprimer définitivement ».** Ni modifier, ni rien d'autre.

**« Supprimer définitivement » n'existe que dans cette carte**, et le serveur le revalide : la fonction de store filtre sur `id` + `user_id` + `deleted_at is not null`, donc l'identifiant d'un élément **actif** posté à la route renvoie `404` sans rien détruire. L'interface n'expose le bouton que dans les archives, mais l'interface n'est pas un garde.

La friction est une **confirmation binaire**, sans mot à taper — contrairement au geste à l'échelle du module. Ce n'est pas un relâchement : l'archivage préalable est la première barrière, et il impose déjà deux gestes séparés par un retour à la liste. La confirmation affiche en revanche un **aperçu identifiable** de la cible (début du contenu pour une note, contenu + date + humeur pour une entrée de journal, nom pour une habitude) — une confirmation générique ne protégerait de rien entre deux éléments archivés qui se ressemblent.

Voir [Décisions](./03_Decisions.md) DEC-012, et [11-modularite-configuration.md](../Documentation-Strategique/Markdown/11-modularite-configuration.md), qui range ce geste comme **sous-cas du troisième geste canonique** plutôt que comme un sixième geste.

Ce chantier distinct annoncé ici a bien eu lieu, en deux temps : « Vider l'historique » à l'échelle du module le 2026-08-13, puis la suppression d'un élément archivé le 2026-08-18. Les deux passent par la clé service-role, comme prévu.

### Journal et Humeur

Deuxième module à saisie manuelle du pôle, construit le 2026-08-05 sur le patron de Notes : table, route API, UI. Rôle conforme à [23-modules.md](../Documentation-Strategique/Markdown/23-modules.md) — garder une trace libre de ce qui se passe et de l'état d'esprit du moment.

Fichiers :

- `supabase/migrations/20260805100000_create_personal_journal_entries.sql` — table `personal_journal_entries`
- `lib/personal/journal.ts` — types et validation, sans I/O
- `lib/server/personal/journal-store.ts` — les quatre opérations base
- `app/api/personal/journal/route.ts` (GET, POST) et `app/api/personal/journal/[id]/route.ts` (PATCH, DELETE)
- `app/interface/personnel/PersonalJournalPanel.tsx` — liste, ajout, édition en place, suppression avec confirmation légère

**Statut réel : store, API et UI en place.** Migration appliquée et réconciliée en production. Gardes vérifiés contre la base et le serveur réels le 2026-08-05 — les quatre routes répondent `401` sans session, et un appel PostgREST anonyme en `SELECT`, `INSERT` et `DELETE` est refusé avec `42501`. **Le cycle CRUD complet n'a pas été exercé** : il demande une session authentifiée.

Tout ce qui est écrit pour Notes ci-dessus sur le **client de session, RLS comme garde réel, l'absence de second filet applicatif, la suppression logique sans privilège ni policy `DELETE`, et le `user_id` non nullable** vaut identiquement ici. Le store le référence plutôt que de le réécrire.

Deux écarts propres à ce module :

- **`mood`, entier nullable, contrainte de plage 1-5.** Le nullable porte l'information « humeur non renseignée » et **ne doit pas être confondu avec la valeur neutre du milieu de l'échelle** : une entrée peut n'être que du texte. À l'écran, « Non renseignée » est un bouton à part entière du sélecteur, ce qui permet aussi de retirer une humeur déjà notée. Côté `PATCH`, la validation distingue « `mood` absent de la charge utile » (on n'y touche pas) de « `mood: null` » (on efface) par un test d'appartenance de clé, `undefined` disparaissant à la sérialisation JSON.
- **Contenu plafonné à 20 000 caractères**, contre 10 000 pour Notes. [23-modules.md](../Documentation-Strategique/Markdown/23-modules.md) oppose explicitement les deux modules par le poids de ce qu'ils portent — une note est « une information ponctuelle qui ne mérite pas une entrée de journal ». Le plafond suit cette distinction.

**Tendance d'humeur : différée, pas oubliée.** [23-modules.md](../Documentation-Strategique/Markdown/23-modules.md) décrit comme donnée dérivée notable « une tendance d'humeur sur une période, lisible par l'Assistant sans jamais être traitée comme un diagnostic ». Elle n'est pas construite. Ce n'est pas un oubli : le module de base (CRUD) passait d'abord. Deux points à connaître le jour où elle sera faite — elle se calcule **en lecture** à partir de `mood` et `created_at`, sans colonne ni table supplémentaire, donc sans migration ; et elle devra **exclure les entrées sans humeur** plutôt que les compter comme des valeurs moyennes. L'index partiel `(user_id, created_at desc)` couvre déjà son chemin d'accès, raison pour laquelle aucun index n'a été créé par anticipation.

**Rattachement Marque/Projet : extension différée**, même raison et même référence que Notes — voir [Décisions](./03_Decisions.md) DEC-010, qui s'applique à tout module de domaine de vie construit avant que le concept n'existe en code.

**Archives et restauration : contrat identique à Notes**, libellé « Archiver » compris, à la forme de réponse près (`entries` au lieu de `notes`). `GET /api/personal/journal?archived=true` pour la liste, `POST /api/personal/journal/[id]/restore` pour restaurer, `archivedCount` sur la liste active. Les entrées archivées affichent leur humeur si elle était notée. **Deux gestes y sont possibles depuis le 2026-08-18, comme sur Notes : « Restaurer » et « Supprimer définitivement »** (`DELETE /api/personal/journal/[id]/permanent`) — voir la section Notes ci-dessus pour le raisonnement complet sur la séparation entre les trois gestes. Une différence propre à ce module : l'aperçu de confirmation reprend le début du texte **plus la date d'archivage et l'humeur**, deux entrées de journal commençant souvent de la même façon.

#### Catégories — socle serveur

Construit le 2026-09-15, **sans aucune interface** : les écrans viendront aux checkpoints suivants. Tables en base depuis le 2026-09-10, clés étrangères composites depuis le 2026-09-15 — voir [Base de données](./05_Database.md).

Fichiers :

- `lib/personal/journal-categories.ts` — types et validation, sans I/O, partagés client et serveur
- `lib/server/personal/journal-categories-store.ts` — client de session : **RLS est le garde réel**, sans service-role
- `app/api/personal/journal/categories/route.ts` (GET, POST), `app/api/personal/journal/categories/[id]/route.ts` (PATCH, DELETE), `app/api/personal/journal/[id]/categories/route.ts` (PUT)

Toutes les routes passent par `authorizeCockpitApiAccess()` dès leur écriture, et **valident le format UUID** des identifiants avant qu'ils n'atteignent Postgres — `404` pour un identifiant d'URL malformé, `400` dans le corps. Les routes plus anciennes du pôle ne font pas ce contrôle : un identifiant malformé y remonte en `22P02`, puis en `500`.

> ⚠️ **« Les routes plus anciennes du pôle ne font pas ce contrôle » est en partie dépassé depuis le 2026-09-20** : les quatre routes `/permanent` de Notes, Journal, Habitudes et Tâches valident désormais le format UUID, et répondent `404` au lieu de `500`. Les autres routes plus anciennes — modification, archivage, restauration, réalisations d'Habitudes — n'ont pas cette validation (recherche dans le code) ; leur comportement sur un identifiant malformé n'a pas été re-mesuré. Voir le changelog, entrée « validation UUID des routes /permanent ».

**Les catégories d'une entrée s'écrivent par une route à part**, `PUT /api/personal/journal/[id]/categories`, qui remplace l'ensemble — jamais par la création ni par la modification du contenu. L'entrée et ses liaisons ne peuvent pas s'écrire atomiquement : portées par la même requête, un échec sur les liaisons laisserait l'entrée créée et ferait recréer une entrée en double au nouvel essai. Ici, un échec ne laisse qu'une entrée sans catégorie, état valide. Un tableau vide est accepté : **aucune catégorie n'est obligatoire à la saisie**. Les ajouts passent avant les retraits, pour qu'un échec entre les deux laisse trop de catégories, jamais trop peu.

`PersonalJournalEntry` porte désormais `categoryIds`, sur les entrées actives comme archivées. Les noms ne sont pas répétés dans l'entrée : l'interface les résoudra depuis la liste des catégories, source unique, pour qu'un renommage ne laisse pas d'anciens noms dans les entrées déjà chargées.

**Le compte par catégorie inclut les entrées archivées, et le dit** : `entryCount` et `archivedEntryCount`, ce dernier étant une part du premier. Un total des seules entrées actives mentirait sur ce que la suppression peut bloquer.

**La suppression d'une catégorie est physique et irréversible**, et elle vit dans ce store, hors de `data-erasure-store.ts` : ce fichier-là porte les gestes d'effacement de contenu, et une étiquette n'en est pas. Elle est **bloquée en `409 CATEGORY_IN_USE`** si une entrée — **archivée comprise** — n'a que cette catégorie ; rien n'est alors écrit, et la réponse liste ces entrées avec date, humeur et un aperçu calculé côté serveur par `erasurePreview`. Sinon, les entrées qui ont d'autres catégories perdent seulement celle-ci. Séquentielle et non atomique, par choix : si une autre session crée entre-temps une entrée n'ayant que cette catégorie, la clé composite en `restrict` refuse en `23503`, le contrôle est refait, et la réponse est un `409` — jamais une `500`.

Les noms en double — majuscules et blancs de bord ignorés — sont refusés par l'index unique en base, rendus en `409 CATEGORY_NAME_TAKEN`. Le `404` est uniforme : ressource inexistante, d'un autre compte, ou identifiant malformé.

`ERASABLE_MODULES` donne à Journal son `cascadeLabel` depuis le 2026-09-16, arrivé avec le premier écran qui crée des liaisons. Les écrans sont décrits ci-dessous, au fur et à mesure qu'ils existent.

#### Catégories — écran de gestion

Construit le 2026-09-16 : `app/interface/personnel/PersonalJournalCategoriesPanel.tsx`, ouvert par un bouton « Gérer les catégories » **en tête de l'onglet Journal, avant « Nouvelle entrée »** — on crée ses catégories avant d'écrire. Sous-écran de Journal et non de Réglages : Réglages porte le geste qui détruit des données du pôle, y loger une gestion courante brouillerait cette lecture. La carte ne se monte qu'à l'ouverture. Elle ne charge pas ses catégories : `PersonalJournalPanel` les charge et les lui transmet, et elle le prévient après chaque écriture — voir « sélecteur et affichage » ci-dessous.

Elle permet de **créer, renommer et supprimer**. Tout se fait sur place, sans fenêtre modale, comme l'édition des entrées. La validation vient de `lib/personal/journal-categories.ts`, le module des routes : le retour avant appel et le `400` du serveur ne peuvent pas diverger. L'unicité du nom n'est tranchée que par le serveur ; un doublon s'affiche sous le champ.

Chaque catégorie affiche son nom, sa description ou « Sans description », et **son compte, entrées archivées comprises et nommées** : « Aucune entrée », « 1 entrée », « 12 entrées, dont 3 archivées ». Après chaque écriture, la liste est **rechargée depuis le serveur** plutôt que corrigée localement : les comptes y sont calculés, et les recalculer à l'écran créerait une seconde source qui dériverait.

**La suppression demande une confirmation binaire, qui dit trois choses** : le geste est **irréversible**, sans corbeille, et la catégorie devra être recréée à la main ; le compte des entrées qui la portent, **présenté comme venant du dernier chargement**, puisqu'il a pu vieillir ; et la règle — les entrées qui ont d'autres catégories la perdent, et la suppression sera refusée si une entrée n'a que celle-ci. L'écran ne prétend pas savoir d'avance quelles entrées bloqueront : c'est le serveur qui tranche. **Après une suppression, le message reprend le compte renvoyé par le serveur** (`unlinkedEntryCount`), pas celui de la confirmation, pour qu'un écart entre les deux reste visible — même principe que l'écran de résultat de « Vider l'historique ».

**Un refus `409 CATEGORY_IN_USE` affiche les entrées bloquantes** : leur nombre, et leur liste — aperçu, date d'écriture, humeur, mention « archivée ». L'écran dit que rien n'a été supprimé, et permet de **réassigner ces entrées puis de réessayer** — voir « réassignation » ci-dessous. Les refus `CATEGORY_DELETE_RACE` et `404` sont rendus en messages courts, suivis d'un rechargement de la liste.

#### Catégories — sélecteur et affichage sur les entrées

Construit le 2026-09-16, dans `app/interface/personnel/PersonalJournalPanel.tsx` ; le sélecteur vit dans `JournalCategoryControls.tsx`, partagé avec la réassignation. Interface seule : il consomme `PUT /api/personal/journal/[id]/categories` et le champ `categoryIds` des entrées.

**Les catégories sont chargées une fois, par `PersonalJournalPanel`**, à l'ouverture de l'onglet, indépendamment des entrées : un échec sur les catégories n'empêche ni de lire ni d'écrire son journal. La liste est partagée par la carte de gestion, le sélecteur et l'affichage des noms. Les noms ne sont jamais copiés dans les entrées : un renommage se voit partout. Après chaque écriture dans la carte de gestion, le panneau recharge les catégories **puis les entrées**, archives comprises si elles sont ouvertes : une suppression retire côté serveur des liaisons que les entrées déjà chargées porteraient encore. Une catégorie supprimée est aussi décochée des formulaires ouverts.

**Le sélecteur**, à la création comme à la modification, suit le motif du sélecteur d'humeur : boutons à bascule (`aria-pressed`), dans l'ordre de la liste — triée par nom par le serveur —, description en infobulle. **Rien n'est coché par défaut, et rien n'est obligatoire** ; l'écran l'écrit : « Aucune catégorie cochée : c'est permis. » En modification, les catégories actuelles de l'entrée sont précochées. Sans aucune catégorie, un bouton « Créer une catégorie » ouvre la carte de gestion.

**Deux écritures, dans cet ordre**, puisque l'entrée et ses liaisons ne s'écrivent pas atomiquement :

- **à la création**, `POST` de l'entrée, puis `PUT` des catégories si au moins une est cochée. Si le `PUT` échoue, l'entrée reste affichée sans catégorie et **le formulaire est vidé quand même** : le garder rempli inviterait à renvoyer, donc à créer l'entrée en double. Un message le dit, et invite à ajouter les catégories en modifiant l'entrée ;
- **à la modification**, `PATCH` du texte et de l'humeur, puis `PUT` **seulement si la sélection diffère** de ce que le serveur vient de renvoyer. Si le `PUT` échoue, le texte et l'humeur sont déjà enregistrés : **l'édition reste ouverte**, et « Enregistrer » refait les deux écritures.

**Affichage** : les catégories en étiquettes sous le texte des entrées actives ; atténuées et en lecture seule sur les entrées archivées. La confirmation de suppression définitive d'une entrée archivée les nomme, et précise que les catégories elles-mêmes sont conservées. **Un identifiant absent de la liste chargée n'est pas affiché, sans message** : la clé composite interdit qu'il désigne une catégorie supprimée, il ne peut désigner qu'une catégorie créée ailleurs depuis le chargement. Un **échec de chargement** de la liste, lui, est signalé au-dessus des entrées, puisque aucun nom ne peut alors être affiché.

**Premier écran qui crée des liaisons, il apporte le `cascadeLabel` de Journal**, « attributions de catégories », avec la note « Les catégories elles-mêmes sont conservées. » — voir « Vider l'historique » plus haut.

#### Catégories — réassignation depuis l'écran de blocage

Construite le 2026-09-16, dans `PersonalJournalCategoriesPanel.tsx`. Interface seule : elle consomme `PUT /api/personal/journal/[id]/categories`, qui accepte une entrée archivée précisément pour ce cas. **C'est le seul chemin à l'écran pour reclasser une entrée archivée.**

Après un refus `409 CATEGORY_IN_USE`, **chaque entrée bloquante reçoit un sélecteur qui ne propose pas la catégorie à supprimer**, et un bouton « Attribuer », inactif tant que rien n'est coché. Le sélecteur est celui des entrées, déplacé dans `app/interface/personnel/JournalCategoryControls.tsx` pour être partagé : la carte, importée par `PersonalJournalPanel`, ne pouvait l'y chercher sans former un cycle. Sa mention « Aucune catégorie cochée : c'est permis » est retirée ici, puisque ce n'est justement pas permis.

**« Attribuer » ajoute, il ne remplace pas** : le `PUT` envoie la catégorie à supprimer **plus** les catégories cochées. Fermer sans réessayer laisse donc l'entrée avec tout, sans rien perdre ; c'est la suppression, ensuite, qui retire la liaison, avec son compte renvoyé par le serveur. Une attribution réussie affiche « Réassignée : A, B » et recharge catégories et entrées. Un échec s'affiche sous l'entrée concernée, le sélecteur restant ouvert. Une catégorie cochée puis supprimée entre-temps est ignorée.

**Quand toutes les entrées sont réassignées**, un bouton « Réessayer la suppression » apparaît, avec la phrase « Ces N entrées perdront « X » et garderont leurs nouvelles catégories. » Il envoie le `DELETE` **sans seconde confirmation** : la suppression a déjà été confirmée, et la phrase dit ce qui change. Un nouveau `409` — une autre entrée n'a entre-temps plus que cette catégorie — remplace la liste par celle renvoyée par le serveur.

**Laisser une entrée sans catégorie n'est pas proposé**, bien que `PUT []` le permette : la règle de blocage a été posée pour bloquer la perte, pas pour l'offrir. Contrepartie assumée : une entrée archivée n'a aucun chemin à l'écran pour perdre sa dernière catégorie.

**Course acceptée** : le `PUT` remplace l'ensemble des catégories de l'entrée. Une catégorie ajoutée à cette entrée par une autre session entre le refus et l'attribution serait écrasée. Fenêtre de quelques secondes, la même que pour la modification d'une entrée ; la fermer demanderait une route d'ajout seul, donc un changement serveur.

Une attribution se fait **entrée par entrée** : chaque entrée est identifiée par son aperçu, et l'attribution est un choix de classement. Aucun raccourci « attribuer à toutes » n'existe.

### Habitudes

Troisième module à saisie manuelle du pôle, et le premier à **deux tables** : une définition qu'on pose une fois (`personal_habits`) et un historique de réalisations au jour le jour (`personal_habit_completions`). Rôle conforme à [23-modules.md](../Documentation-Strategique/Markdown/23-modules.md) — suivre des routines répétées que l'on veut maintenir ou installer.

Fichiers :

- `supabase/migrations/20260806100000_create_personal_habits.sql` — les deux tables
- `lib/personal/habits.ts` — types, validation **et calcul de série et de constance**, sans I/O
- `lib/server/personal/habits-store.ts` — six opérations base
- `app/api/personal/habits/route.ts` (GET, POST), `[id]/route.ts` (PATCH, DELETE), `[id]/completions/route.ts` (POST, DELETE)
- `app/interface/personnel/PersonalHabitsPanel.tsx`

**Statut réel : store, API et UI fonctionnels, vérifiés en conditions réelles.** Création d'habitude, marquage d'une réalisation, affichage de la série et du taux de constance confirmés par test manuel. **RLS confirmée par ce même test** — le rejet `new row violates row-level security policy` rencontré lors de la construction venait de policies absentes en base, la migration n'ayant été appliquée que partiellement ; le rejeu l'a résolu.

#### Deux tables, et pourquoi le DELETE physique y est admis

`personal_habits` suit le patron de Notes et Journal : soft delete par `deleted_at`, aucun privilège `DELETE` accordé à `authenticated`, aucune policy `DELETE`. Archiver une habitude préserve son historique de réalisations.

`personal_habit_completions` **fait exception, et c'est le seul endroit du pôle où `authenticated` obtient `DELETE`**. Une réalisation n'est pas du contenu personnel, c'est un booléen sur un jour : décocher une case mal cochée doit retirer la ligne, pas la marquer supprimée. Un soft delete y aurait en plus obligé à rendre partielle la contrainte d'unicité `(habit_id, completed_on)` et à ressusciter la ligne au lieu d'insérer — plus de code pour aucun bénéfice visible. La policy `DELETE` reste **scopée au propriétaire** ; c'est la différence entière avec l'incident `content_assets` du 2026-07-28, où une policy `using (true)` coexistait avec le privilège.

`user_id` est **dénormalisé** sur les réalisations, pour que les policies restent `user_id = auth.uid()` sans sous-requête. La dérive — une réalisation dont le `user_id` ne correspond pas à celui de son habitude — est fermée par une **clé étrangère composite** `(habit_id, user_id)` vers `personal_habits (id, user_id)`, pas par une convention de code : la base refuse la ligne incohérente.

#### Série et taux de constance

Aucune valeur n'est persistée : les deux sont calculés en lecture par `buildHabitStats`, fonction pure prenant `today` en paramètre — donc testable sur des dates fixes, sans horloge.

**Une règle, deux unités.** Une habitude quotidienne se mesure en jours, une hebdomadaire en semaines, puisque c'est l'unité sur laquelle l'engagement a été pris. Compter en jours une habitude définie « 3× par semaine » mesurerait autre chose que ce qui a été promis. L'étiquette porte donc toujours l'unité — « 12 jours d'affilée » face à « 3 semaines d'affilée ».

**La période en cours ne casse jamais la série.** Ne pas avoir coché aujourd'hui à 9 h du matin ne rompt rien : la journée est en cours. Idem pour la semaine — mercredi avec 1 sur 3, la semaine n'est ni réussie ni ratée, elle est en cours. Elle est donc exclue du décompte et affichée à côté comme progression. Sans cette exclusion, toute série tomberait à zéro chaque lundi matin.

Le **taux de constance** porte sur les 4 dernières semaines **complètes**, la semaine en cours étant exclue pour la même raison. Il vaut `null` — affiché « Pas encore mesurable » — tant qu'aucune semaine complète n'a été vécue.

#### Trois bugs de calcul, trouvés et corrigés avant le premier commit

Ils sont consignés ici parce qu'aucun n'était visible à la lecture du code, et que les trois auraient produit des chiffres faux mais plausibles.

**1. La semaine de création était comptée.** Une habitude créée un jeudi affichait `0 %` dès le lundi suivant : elle était jugée sur l'objectif complet d'une semaine où elle n'avait existé que quatre jours. Le calcul démarre désormais au **lundi suivant la création**.

*Pourquoi exclure plutôt que proratiser* : proratiser — `cible × jours restants ÷ 7` — aurait donné un dénominateur fractionnaire et un pourcentage calculé sur une semaine partielle, exact mais peu comparable d'une habitude à l'autre. Exclure applique au contraire la règle déjà retenue pour la série, *une période incomplète ne compte pas*, et garantit qu'aucun taux affiché ne porte sur une semaine partiellement vécue. Le coût est un « Pas encore mesurable » qui peut durer jusqu'à deux semaines, assumé.

**2. `createdOn` était lu en UTC.** `createdAt.slice(0, 10)` extrait le jour UTC, pas le jour vécu : une habitude créée à 00 h 30 heure de Paris porte un `created_at` de la veille. Si cette veille était un dimanche, elle basculait dans la semaine précédente et déclenchait le bug ci-dessus un jour trop tôt. Remplacé par `parisDayOf()`, à utiliser pour **tout** horodatage venant de la base — le reste du module calculait déjà les jours en Europe/Paris, seul ce point lisait de l'UTC.

**3. Le compte de semaines était surévalué d'une unité.** `effectiveStart` est un lundi et `windowEnd` le dimanche de clôture : l'intervalle est inclusif des deux côtés, donc une semaine y mesure 6 jours d'écart. La formule les arrondissait à 1 puis ajoutait 1, comptant **2 semaines pour une**, et **5 pour la fenêtre pleine de 4**. Le dénominateur était systématiquement trop grand, donc **tous les taux sous-estimés** — d'un facteur 5/4 dans le cas courant. Trouvé en vérifiant le correctif précédent, sur un cas où 3 réalisations sur une cible de 3 affichaient 50 % au lieu de 100 %.

#### Archives et restauration

Ajoutées le 2026-08-10, sur le patron exact de Notes et Journal — la lacune signalée au premier commit du module est comblée. `GET /api/personal/habits?archived=true` liste les habitudes archivées, la liste active renvoie `archivedCount`, et `POST /api/personal/habits/[id]/restore` restaure. Vérifié en conditions réelles.

Aucune policy RLS nouvelle : restaurer est un `UPDATE` de `deleted_at`, déjà couvert par la policy `update` scopée au propriétaire — celle qui couvre l'archivage, en sens inverse.

**Les archives n'affichent ni série ni taux de constance.** Ces valeurs n'ont pas de sens pour une habitude qu'on ne suit plus, et les figer en produirait un chiffre périmé qui ne se signalerait pas. Trois barrières le garantissent, dont deux tenues par le compilateur :

- le type `ArchivedPersonalHabit` est construit sur `PersonalHabit` et **non** sur `PersonalHabitWithStats` : les champs n'existent pas, les lire ne compile pas ;
- `listArchivedPersonalHabits` **n'appelle jamais** `buildHabitStats` — aucun chiffre n'est calculé sur ce chemin ;
- la vue affiche nom, fréquence, date d'archivage, et **le volume brut de réalisations conservées** — un décompte de lignes, qui ne se périme pas et ne suppose aucune fenêtre de calcul, à ne pas confondre avec les statistiques absentes ci-dessus.

Deux boutons y figurent depuis le 2026-08-18 : « Restaurer » et « Supprimer définitivement » (`DELETE /api/personal/habits/[id]/permanent`). Habitudes est, avec Journal depuis les catégories, l'un des deux modules à porter une table dépendante ; c'est le seul dont la confirmation **chiffre ce qui part avec l'élément** : les réalisations sont supprimées explicitement avant l'habitude, et leur nombre est annoncé avant confirmation. C'est ce que `completionCount` sert, et rien d'autre.

**Restaurer retrouve l'historique intact.** L'archivage d'une habitude n'a jamais touché `personal_habit_completions` : les réalisations ne sont supprimées que par le geste décocher, ou par « Supprimer définitivement », qui les emporte avec l'habitude. Série et taux de constance sont donc recalculés sur des données complètes à la lecture suivante, et non repris d'un instantané figé.

#### Hors périmètre

**Le graphique par habitude n'est pas construit** — différé, pas oublié. La série et le taux de constance suffisaient à rendre le module utile ; un graphique demande un arbitrage de forme qui n'a pas été pris.

**Rattachement Marque/Projet : extension différée**, voir [Décisions](./03_Decisions.md) DEC-010, qui s'applique à tout module de domaine de vie construit avant que le concept n'existe en code.

### Tâches

Quatrième module à saisie manuelle du pôle, construit sur le patron d'Habitudes : la table `personal_tasks` le 2026-08-24, puis le store, la route et l'interface le 2026-08-30. Retour à une **table unique** après les deux d'Habitudes : une tâche est une ligne.

Fichiers :

- `lib/personal/tasks.ts` (types et validation, sans I/O) et `lib/server/personal/tasks-store.ts`
- `app/api/personal/tasks/route.ts`, `app/api/personal/tasks/[id]/route.ts`, `app/api/personal/tasks/[id]/restore/route.ts`
- `app/interface/personnel/PersonalTasksPanel.tsx`
- table `personal_tasks` (`supabase/migrations/20260824100000_create_personal_tasks.sql`)

Champs repris de [23-modules.md](../Documentation-Strategique/Markdown/23-modules.md) : intitulé, échéance, statut, contexte. Voir [Base de données](./05_Database.md) pour le schéma et le raisonnement sur `context_label`.

**Le garde DEC-007 est posé dès le premier commit**, sur les cinq handlers, via `authorizeCockpitApiAccess()`. Aucun appel à `getCurrentUser()` n'existe dans ce module. C'est la leçon de la route d'effacement, qui avait vécu sans filtre de rôle parce que le contrôle avait été réécrit inline, et du chantier 5 qui a dû reprendre dix routes pour la même raison.

#### Statut, échéance et la distinction qui les protège

`status` a **deux valeurs**, `todo` et `done`. `doing` est écarté délibérément : il introduirait un workflow que rien ne demande, même retenue que sur `frequency_type` d'Habitudes.

Cocher une tâche est un `PATCH` de statut, pas une route dédiée — un statut est un champ comme un autre. La requête n'envoie **que** `status`, et c'est ce qui rend utile la distinction que `parseTaskUpdatePayload` fait entre « champ absent » et « champ à `null` » : sans elle, chaque cochage aurait effacé l'échéance et le contexte au passage. Retirer une échéance s'écrit `dueOn: null` ; ne pas y toucher s'écrit en l'omettant.

#### Ce qui n'est jamais persisté

**La charge de tâches en attente** — la donnée dérivée notable de `23-modules.md` — est un compte de `status = 'todo'` fait à la lecture par `countPendingPersonalTasks`. Aucune colonne ne la stocke.

**« En retard » et « Aujourd'hui »** sont recalculés à chaque rendu depuis la date du jour en Europe/Paris. Les stocker les figerait : une tâche cesserait d'être en retard sans que rien ne la mette à jour. Une tâche faite n'est jamais en retard, quelle que soit son échéance.

Même décision que pour la série et le taux de constance d'Habitudes : **aucune valeur dérivée persistée ne peut se périmer en silence, parce qu'aucune n'est persistée.**

#### Deux pièges de fuseau, évités dans le même sens

`todayInParis()` côté client passe par `Intl` avec `timeZone: "Europe/Paris"` et non par `toISOString()` : une échéance au 24 doit basculer en retard le 25 à minuit heure de Paris, pas à 2 h du matin.

`formatDueOn` suffixe la date nue par `T00:00:00` **sans `Z`** : sans cela, `"2026-08-24"` serait lu en UTC puis reculé d'un jour à l'affichage.

Le tri de la liste active place les tâches **sans échéance après** celles qui en ont une (`nullsFirst: false`) — une date fixée est une contrainte, son absence n'en est pas une, et les mélanger noierait l'urgent. L'index partiel `personal_tasks_user_id_due_on_idx` sert exactement ce tri.

#### Archives et restauration

Même contrat que les trois autres modules : `GET /api/personal/tasks?archived=true` pour la liste, `archivedCount` sur la liste active, `POST /api/personal/tasks/[id]/restore` pour restaurer. Restaurer conserve le statut, l'échéance et le contexte tels qu'ils étaient à l'archivage — une tâche archivée cochée revient cochée.

Aucune policy RLS nouvelle : restaurer est un `UPDATE` de `deleted_at`, déjà couvert par la policy `update` scopée au propriétaire.

**Deux gestes y sont possibles depuis le 2026-09-05 : « Restaurer » et « Supprimer définitivement »** (`DELETE /api/personal/tasks/[id]/permanent`) — voir la section Notes ci-dessus pour le raisonnement complet sur la séparation entre les trois gestes. Tâches est le quatrième et dernier module à saisie manuelle du pôle à recevoir le troisième geste, qui couvre désormais tout le pôle.

`personal_tasks` n'ayant pas de table dépendante, la confirmation n'a **rien à chiffrer** : elle affiche l'intitulé de la tâche, tronqué à 80 caractères par `erasurePreview`, et rien d'autre. `related_deleted_count` vaut 0 dans `personal_item_erasure_log`. C'est le patron de Notes, pas celui d'Habitudes.

Aucune fonction de store propre à Tâches n'a été écrite pour ce geste : `permanentlyDeletePersonalItem` est générique sur `ErasableModuleId`, et Tâches y est déclaré depuis l'extension du geste module. La route ne fait que nommer son module.

#### Nommage : ce module part du bon nom

L'état de confirmation d'archivage s'appelle `confirmingArchiveId`, aligné sur `PersonalHabitsPanel`. Notes et Journal utilisent `confirmingDeleteId` pour désigner la même chose — nom hérité d'avant le renommage « Supprimer » → « Archiver » du 2026-08-09, où seuls les libellés affichés avaient changé. Tâches ne reprend pas cette incohérence.

#### Hors périmètre

**Rattachement à une Action de Trajectoire**, que `23-modules.md` prévoit explicitement comme source possible d'une tâche : non construit, voir [Décisions](./03_Decisions.md) DEC-010. Ce sera une colonne séparée ou une table de liaison, **jamais** une réinterprétation de `context_label`.

**Aucune date d'achèvement** n'est enregistrée : le module ne sait pas dire quand une tâche a été faite. Voir [Base de données](./05_Database.md).

**Aucun test de bout en bout** n'a encore été mené sur ce module.

### Objectifs

Cinquième module à saisie manuelle du pôle. La table `personal_goals` est appliquée depuis le 2026-09-18 ; le store et les routes sont écrits le même jour, l'interface le 2026-09-19. **Cinq des onze onglets** du pôle portent désormais de la donnée saisie.

Module **autonome**, sur le patron de Tâches : une table unique, une ligne par objectif. Il n'est relié ni à Trajectoire, dont les `trajectoire_objectives` vivent dans un projet, ni au « moteur Objectifs » de [20-catalogue-services.md](../Documentation-Strategique/Markdown/20-catalogue-services.md), que `23-modules.md` cite pour la progression. Un service commun attend un second cas réel plutôt qu'un premier cas anticipé — le raisonnement de [Décisions](./03_Decisions.md) DEC-013.

Fichiers :

- `lib/personal/goals.ts` (types, validation et calcul de progression, sans I/O) et `lib/server/personal/goals-store.ts`
- `app/api/personal/goals/route.ts`, `app/api/personal/goals/[id]/route.ts`, `app/api/personal/goals/[id]/restore/route.ts`
- `app/interface/personnel/PersonalGoalsPanel.tsx`
- table `personal_goals` (`supabase/migrations/20260917100000_create_personal_goals.sql`)

Champs : intitulé ; valeur de départ, valeur actuelle et cible ; unité libre ; échéance facultative ; statut déclaré, `active` ou `achieved`. Voir [Base de données](./05_Database.md) pour le schéma, les contraintes et les droits.

**Le garde DEC-007 est posé dès le premier commit du module**, sur les cinq handlers, via `authorizeCockpitApiAccess()`. Les routes **valident aussi le format UUID** avant que l'identifiant n'atteigne Postgres — `404` pour un identifiant d'URL malformé, comme les routes des catégories de Journal, et contrairement aux routes plus anciennes du pôle.

#### Progression : calculée, jamais stockée

`goalProgress` vit dans `lib/personal/goals.ts` et n'est **ni persistée en base ni renvoyée par l'API** : l'interface l'appellera sur les trois valeurs de l'objectif. Une seule implémentation, contrairement à `retainedObjectiveProgress` de Trajectoire, qui existe en double sans que rien ne tienne les deux copies synchronisées.

```text
ratio = (actuelle − départ) / (cible − départ)
```

Une seule formule couvre les deux sens. Épargne de 0 vers 5 000 : `(2 000 − 0) / (5 000 − 0) = 0,40`. Poids de 90 vers 80 : `(85 − 90) / (80 − 90) = 0,50`, numérateur et dénominateur négatifs. **Le sens n'est pas stocké non plus** : `descending` se déduit du signe de `cible − départ`.

Le résultat porte quatre champs : `ratio` brut — négatif en cas de recul, supérieur à 1 en cas de dépassement —, `percent` borné à 0-100 et **arrondi vers le bas**, `state` parmi `behind`, `inProgress`, `reached` et `exceeded`, et `descending`. L'état est nommé plutôt que laissé au seul pourcentage : un recul et un début valent tous deux 0 %, un dépassement et une cible juste atteinte valent tous deux 100 %. L'arrondi vers le bas empêche d'afficher 100 % à 99,6 %.

#### Trois décimales, et pourquoi le parser les refuse

`parseGoalValue` refuse une valeur non finie, une valeur absolue au-delà de 1e12, et **plus de trois décimales**. Ce dernier refus n'est pas un excès de zèle : `numeric(15,3)` **arrondit sans erreur** au-delà de trois décimales — `80.12345` devient `80.123`, constaté à l'application de la migration. Arrondir pour l'utilisateur reproduirait ce défaut dans le code censé l'en protéger, et la valeur affichée ne serait pas celle qu'il a saisie.

Le store convertit les trois valeurs par `Number()` à la lecture. PostgREST rend un `numeric` en nombre JSON, mais une valeur arrivant en texte serait autrement propagée telle quelle dans un champ typé `number`, et une comparaison deviendrait une comparaison de chaînes.

#### Cible différente du départ, vérifiée des deux côtés

Sans écart entre départ et cible, la formule diviserait par zéro. La règle est tenue par la contrainte `personal_goals_target_differs_from_start`, et rendue lisible côté application :

- à la **création**, le parser compare les deux valeurs et répond `400` ;
- à la **mise à jour**, il ne peut comparer que si les deux sont envoyées ensemble. Sinon, la comparaison porte sur les valeurs **résultantes**, que seule la base connaît : le store traduit alors le `23514` en refus typé, et la route répond `400` plutôt qu'une `500`. Lire la ligne puis comparer en mémoire laisserait une fenêtre de course entre la lecture et l'écriture.

#### Ce que le module ne fait pas

**Le statut ne change jamais tout seul.** Atteindre la cible ne fait pas passer un objectif à `achieved` : « cible atteinte » se déduit des valeurs, « atteint » se déclare. Les deux peuvent diverger, et l'écran les montrera sans les confondre. Un passage automatique ferait stocker une valeur dérivée.

**Aucun historique des valeurs** : `current_value` est écrasée à chaque mise à jour. Une courbe d'évolution demanderait une table dépendante.

**Vocabulaire** : ce module dit « progression », et rien d'autre. La distinction de Trajectoire entre progression manuelle, calculée et retenue n'a pas de sens ici, où la progression est toujours calculée et jamais saisie.

#### Interface : `PersonalGoalsPanel.tsx`

Construite le 2026-09-19, sur le patron de Tâches. La validation vient de `lib/personal/goals.ts`, le même module que celui utilisé par les routes : le refus avant appel et le `400` du serveur ne peuvent pas diverger.

**La virgule décimale est acceptée et normalisée** avant l'envoi — un clavier français en produit une, et la refuser rejetterait une saisie correcte. Le refus au-delà de trois décimales reste celui du parser, avec son message.

**La mise à jour de la valeur actuelle passe par un champ dédié**, séparé du formulaire d'édition complète : c'est le geste répété du module, comme cocher une tâche. Il envoie `{ currentValue }` seul, ce que CP2 a vérifié comme ne touchant ni l'unité ni l'échéance.

**Le statut ne se déduit jamais à l'écran.** Quand la cible est atteinte et que le statut reste `active`, l'écran l'indique et propose « Marquer comme atteint », sans le faire à sa place — c'est la règle de conception ci-dessus, rendue visible.

**Une seule liste**, dans l'ordre du serveur (échéance puis création) : les objectifs atteints y restent, avec leur badge. Aucune section séparée pour eux — l'archivage sert déjà à ranger ce qu'on ne veut plus voir.

**Carte Archives séparée**, comme partout dans le pôle : lecture seule, avec la date d'archivage et un bouton « Restaurer ». **Aucune suppression définitive** dans cette carte : elle viendra avec le branchement sur les deux gestes de suppression physique du pôle, et `personal_goals` n'accorde de toute façon ni `DELETE` ni policy.

`formatDueOn`, `formatArchivedAt` et `todayInParis` sont copiées de `PersonalTasksPanel.tsx`, à l'identique. Troisième duplication du genre dans le pôle, avec `formatJournalTimestamp` : les rassembler mérite un commit dédié.

#### Suppression physique : les deux gestes du pôle

Branchée le 2026-09-19. Objectifs est une **table unique**, comme Notes et Tâches : ni table dépendante, ni `cascadeLabel`, ni note de volume ou de survie — DEC-012 exige de nommer ce que le compte n'inclut pas, et ici il n'y a rien hors compte.

**« Vider l'historique »** : deux entrées suffisent, `goals` dans `ERASABLE_MODULES` et dans `MODULE_TABLES`. L'écran de réglages et la route n'ont pas été touchés — c'est la seconde vérification en pratique de ce que [Décisions](./03_Decisions.md) DEC-012 annonce. Le compilateur impose l'ordre : `MODULE_TABLES` est typé `satisfies Record<ErasableModuleId, …>`, donc ajouter `"goals"` à la liste sans l'ajouter au tableau ne compile pas. Objectifs apparaît en cinquième ligne, avec son compte, archivés compris.

**« Supprimer définitivement »** un objectif archivé : `DELETE /api/personal/goals/[id]/permanent`, dans la carte Archives, à côté de « Restaurer ». Aucune fonction de store n'est écrite : `permanentlyDeletePersonalItem` est générique sur le module, filtre `id` + `user_id` + `deleted_at` non nul, répond `404` uniforme, et écrit une entrée sans contenu dans `personal_item_erasure_log` avec `related_deleted_count` à 0. La route porte cinq gardes : session, rôle via `authorizeCockpitApiAccess()`, **format UUID**, filtre triple, et exécution par la clé service-role.

**La route valide le format UUID, ce que les quatre routes `/permanent` plus anciennes ne font pas.** Comme elle passe par la clé service-role, un identifiant malformé atteindrait Postgres en `22P02` et remonterait en `500`. Ici il répond `404`. Les quatre autres restent à reprendre.

> ⚠️ **« Ce que les quatre routes `/permanent` plus anciennes ne font pas » est dépassé depuis le 2026-09-20.** Elles valident désormais le format UUID, par `isPersonalItemId` dans `lib/personal/data-erasure.ts`, et répondent `404` : avant la correction, elles répondaient `500` en renvoyant au client le message d'erreur de Postgres. Test de contrat passé le jour même, 72 vérifications sur 72. Voir le changelog, entrée « validation UUID des routes /permanent ».

**La confirmation identifie la cible** par l'intitulé, tronqué à 80 caractères par `erasurePreview`, les valeurs (`4 000 / 5 000 EUR`, avec le départ quand il n'est pas nul) et la date d'archivage — deux objectifs archivés portent facilement le même intitulé, leurs valeurs les distinguent. Sans mot à taper : l'archivage préalable tient lieu de première barrière. Fermer les archives remet cette confirmation à zéro, pour qu'elle ne se rouvre pas d'elle-même.

**Test de contrat passé le 2026-09-19**, session réelle sur le compte de test, avec des objectifs `[TEST-CP4]` créés pour l'occasion : `401` sans session ; `404` pour un objectif **actif**, un identifiant malformé et un identifiant inexistant, sans écriture ni entrée d'audit ; suppression d'un objectif archivé en `200`, ligne disparue en base, autre archive et objectif actif intacts ; **une seule entrée d'audit**, `goals` / `personal_goals` / 0, aux seules colonnes techniques et sans contenu ; second appel en `404` ; `GET` des réglages listant cinq modules avec le bon compte. **Le `POST` de « Vider l'historique » n'a pas été exercé** : c'est le geste destructeur à l'échelle du module, il reste à la main de l'utilisateur.

**Non couvert par ce test** : l'isolation entre comptes. Le filtre `.eq("user_id", …)` est le seul garde de ce chemin, la clé service-role contournant RLS. Il s'agit du même code que pour les quatre autres modules, mais aucun second compte n'a été utilisé pour le mettre en défaut.

**Aucun test de bout en bout** de ces deux gestes n'a encore été mené sur ce module.

> ⚠️ **Deux affirmations de cette sous-section sont dépassées depuis le 2026-09-19** : « Le `POST` de « Vider l'historique » n'a pas été exercé » — vrai du seul test de contrat — et « Aucun test de bout en bout de ces deux gestes n'a encore été mené ». Le test de bout en bout par pilotage navigateur humain a exercé les deux gestes sur le compte de test — 13:35:14 UTC pour « Supprimer définitivement », 13:35:53 UTC pour « Vider Objectifs », **horodatages lus en base** — et validé aussi l'interface : création avec virgule, refus à quatre décimales, mise à jour de valeur, archivage et restauration. Relecture en base le 2026-09-20 : 13 contrôles sur 13 — table vidée pour ce compte, une entrée `personal_item_erasure_log` et une entrée `personal_data_erasure_log` (`deleted_count` à 4), toutes deux au bon compte et sans contenu.
>
> **Limites** : l'isolation entre comptes n'a pas été re-testée — établie par construction, non par un test à deux comptes — ; et `personal_data_erasure_log` ne compte qu'une seule entrée pour ce compte, explication vraisemblable liée aux recréations successives du compte, **non vérifiée**. Voir le changelog, entrée « module Objectifs : suppression physique ».

## Espace Academy — squelette, programmes, arbre et leçon ; création, archivage et restauration ; objectifs et ressources pédagogiques

> **En pause depuis le 2026-11-30** — [Décisions](./03_Decisions.md) DEC-017. Le code décrit ci-dessous reste en service, dans l'état documenté ; aucune étape nouvelle n'est lancée pendant la pause.

Troisième espace de la plateforme, priorité de développement du 2026-11-22 au 2026-11-30 : voir [Décisions](./03_Decisions.md) DEC-014 et DEC-015, et la cible dans [22-espaces-et-marques.md](../Documentation-Strategique/Markdown/22-espaces-et-marques.md).

**État réel du code au 2026-11-24 : un squelette, sans aucune donnée** (étape 1 du chantier 8). Aucune route API, aucune table, aucune migration, aucun appel à un fournisseur d'IA. *Jusqu'au 2026-11-24, cette section disait « rien » : aucune route, aucun fichier, aucune entrée de registre — vérifié le 2026-11-22 par recherche sur « academy » dans tout le dépôt.*

Fichiers :

- `lib/academy/sections.ts` — **liste unique** des dix sections : identifiant, segment d'URL, libellé, ce que la section fera, et l'étape du chantier 8 qui la construira. La navigation intérieure et les pages en dérivent ; il n'existe pas d'énumération parallèle ;
- `app/interface/academy/layout.tsx` — en-tête de l'espace et navigation intérieure. Aucun garde propre : l'accès passe par `app/interface/layout.tsx` (`requirePrivateCockpitAccess`) et par le middleware ;
- `app/interface/academy/AcademyNav.tsx` — navigation intérieure (composant client, `usePathname`), qui marque la section active par `aria-current` ;
- `app/interface/academy/AcademyPrimitives.tsx` — `AcademyHeader` et `AcademyNotBuilt`, primitives propres à Academy, sans import de Personnel ni du cockpit ;
- `app/interface/academy/page.tsx` — tableau de bord ; `app/interface/academy/[section]/page.tsx` — une seule page pour les sections encore à construire, `404` pour tout segment absent de la liste ;
- `app/interface/academy/programmes/page.tsx` — **page Programmes, en lecture seule** (étape 2a, 2026-11-25), servie avant le segment dynamique `[section]` ; chaque titre mène à l'arbre du programme. Voir plus bas ;
- `app/interface/academy/programmes/[id]/page.tsx` — **arbre d'un programme, en lecture seule** (étape 2a, 2026-11-25) ; chaque titre de leçon mène à la page Leçon. Voir plus bas ;
- `app/interface/academy/lecons/[id]/page.tsx` — **page Leçon, en lecture seule** (étape 2a, 2026-11-25). Voir plus bas ;
- `app/interface/academy/lecons/page.tsx` — **onglet Leçons** (2026-11-26) : renvoie vers les programmes, sans lire de donnée ; servi avant le segment dynamique `[section]`. Voir plus bas ;
- `app/interface/academy/AcademyCreateForms.tsx` — **formulaires de création** (composant client, 2026-11-26) : programme et matière, puis module, chapitre et leçon. Voir plus bas ;
- `app/interface/academy/AcademyArchiveControls.tsx` — **boutons d'archivage et de restauration** (composant client, 2026-11-26), pour les cinq niveaux. Avec `AcademyNav` et `AcademyCreateForms`, ce sont les seuls composants client de l'interface. Voir plus bas ;
- `lib/server/academy/objectives-store.ts` et `app/api/academy/objectives/**` — **objectifs pédagogiques** (étape 2b-1, 2026-11-26). Voir plus bas ;
- `lib/server/academy/resources-store.ts`, `app/api/academy/resources/**`, `app/interface/academy/AcademyResourceList.tsx` et `app/interface/academy/ressources/page.tsx` — **ressources pédagogiques** (étape 2b-2, 2026-11-27). Voir plus bas ;
- `lib/cockpit/navigation.ts` et `lib/cockpit/modules.ts` — entrée `academy`, **même identifiant dans les deux**, statut `En cours`. L'entrée du menu principal n'a pas d'enfants.

**Ce que chaque page encore à construire affiche** : « Pas encore construit », le fait qu'aucune donnée n'y est enregistrée ni calculée, ce que la section fera, et l'étape du plan qui la construira. Aucune donnée d'exemple, aucun contenu qui ressemble à du réel.

**Routes** : `/interface/academy` (tableau de bord), et `/interface/academy/{calendrier,programmes,lecons,notes,evaluations,revisions,progression,ressources,professeur}`.

**Effet de bord attendu** : `cockpitModules` étant lu par `build-project-context.ts`, l'Assistant compte désormais Academy parmi les modules « en cours ». Le code de l'Assistant n'est pas modifié.

**Vérifié le 2026-11-24, sur le serveur de développement local, session du propriétaire** : les dix routes répondent `200` avec le bon titre de page ; un segment inconnu répond `404` ; sans session, `/interface/academy` redirige vers `/login` ; la navigation intérieure liste les dix sections et marque la section courante ; le menu principal affiche une seule entrée « Academy », active sur toutes les sous-pages, sans les sections ; aucune erreur serveur. *Le rendu en production n'était pas vérifié à l'écriture de ce paragraphe : voir ci-dessous.*

**Vérifié en production le 2026-11-24** : déploiement `dpl_FAubGHeHg5TBg8GULs8aK3bR7nrc` (commit `2a3f82f`), `READY` sur `www.edificeia.com`. Sans session, `/interface/academy`, une section et un segment inconnu répondent `307` vers `/login` — constaté par l'agent. Rendu des pages avec la session du propriétaire vérifié par le porteur du projet, résultat transmis à l'agent.

**Ce que le code existant offre déjà, vérifié le 2026-11-22**, et qui servira à la construction :

- **authentification des pages** : `app/interface/layout.tsx` appelle `requirePrivateCockpitAccess()` pour toute page sous `/interface`, et le middleware bloque `/interface` pour le rôle reviewer. Une route `/interface/academy` en hérite sans écrire de garde ;
- **authentification des routes API** : `authorizeCockpitApiAccess()` (`src/lib/auth/api-guards.ts`), garde par défaut de DEC-007 ;
- **navigation principale** : `CockpitSidebar` surligne déjà une entrée pour toutes ses sous-routes, par préfixe. Une entrée unique suffit ; la navigation intérieure d'Academy vivra dans son propre layout, pas dans `children` ;
- **agenda externe en lecture** : `readCalendarEventsForParisRange()` (`lib/server/calendar/calendar-events-store.ts`), déjà partagée entre le Cockpit et Personnel. Scope `calendar.readonly` : Academy ne pourra pas écrire dans Google. La fonction ne prend pas de `userId` — hypothèse mono-utilisateur assumée ailleurs dans le dépôt ;
- **coûts** : `recordCostEvent()` (`lib/server/cost-tracking.ts`) et la table `cost_events`, lus par l'Observatoire.

**Ce qui n'existe pas et que la cible suppose** : le service commun IA (aucun SDK de modèle dans `package.json`), le service Notifications, le bus d'événements, la couche de configuration unique (DEC-009). Aucun n'est rouvert par DEC-014 ; le service IA est cadré par DEC-015 sans être construit.

**Points de conception déjà fixés**, pour que la construction ne les retranche pas :

- même identifiant `academy` dans `cockpitNavigation` et `cockpitModules` : DEC-009 relève que ces deux registres divergent, il ne faut pas ajouter une divergence. `cockpitModules` est lu par le contexte de l'Assistant (`build-project-context.ts`) et par la page Accueil : l'ajout y fera apparaître Academy, ce qui est attendu ;
- aucun mécanisme d'activation propre à Academy ;
- primitives d'interface propres à Academy, sans importer celles de Personnel, en pause, ni celles du cockpit ;
- le niveau pédagogique « module » reçoit un identifiant de code distinct du module d'architecture (nom de travail `unit`) ;
- planification stockée dans Academy, agenda Google superposé en lecture seule ;
- toute capacité IA passe par le service commun ; aucun appel de fournisseur dans Academy.

**Étape 2a — migration appliquée en base le 2026-11-24, contrôles structurels conformes (tests fonctionnels non faits)** : `supabase/migrations/20261124120000_create_academy_hierarchy.sql` crée les cinq tables de la hiérarchie pédagogique — programmes, matières, modules, chapitres, leçons. Détail dans [Base de données](./05_Database.md), section Academy. Les cinq tables existent en base depuis le 2026-11-24, après application manuelle dans le SQL Editor (entrée archivée du même jour dans `MANUAL_ACTIONS.md`) ; aucun store, aucune route, aucune interface ne les utilise encore. Les pages du squelette restent sans données.

**Étape 2a, suite — validation et store posés (2026-11-24, commit local)**, sans route ni interface :

- `lib/academy/hierarchy.ts` — module **pur** : types, limites (titre 200, description 2 000, contenu 100 000 caractères comptés en points de code comme `length()` de Postgres, position entière de 0 à 2 147 483 647, `kind` dans `curriculum` / `formation`), fonctions de validation de création et de mise à jour pour les programmes et les quatre niveaux enfants, qui renvoient `{ ok: true, … }` ou `{ ok: false, error }`. Un titre est rogné ; une description ou un contenu blanc est normalisé en `null`. Changer de parent par une mise à jour est **refusé** explicitement. Contient `filterLiveTree`, fonction pure qui construit l'arbre vivant d'un programme et **masque tout descendant d'un élément archivé**, trié par `position` puis `created_at`. Contient aussi `isUuid`, en **copie locale** : voir les dettes du chantier 8.
- `lib/server/academy/hierarchy-store.ts` — **client de session uniquement** (`src/lib/supabase/server.ts`), jamais la clé service-role : les policies `*_own` sont le garde réel, et chaque requête filtre en plus sur `user_id`. Une table de configuration interne, `LEVEL_CONFIG`, résout chaque niveau en table et colonne parent ; **aucun nom de table ne vient de l'extérieur**. `resolveLiveChain(niveau, id)` remonte la chaîne jusqu'au programme et répond « introuvable » si un maillon est absent, appartient à un autre compte ou est archivé. Opérations : liste des programmes vivants et archivés, création, mise à jour, lecture de l'arbre (sans le contenu des leçons), lecture d'une leçon, création d'un enfant (position calculée en fin de liste si absente), mise à jour, archivage, restauration (**refusée si un ancêtre est archivé**), et, depuis le 2026-11-26, `listArchivedDescendants(userId, programId)` : liste des éléments archivés restaurables d'un programme vivant (voir l'étape d'édition 3). **Erreurs** : le store renvoie `ok`, `invalid` ou `not_found`, jamais l'erreur brute de la base ; une panne inattendue lève `AcademyStoreError`, au message générique, le détail allant aux seuls journaux du serveur.
- Tests : `npm run academy:hierarchy:check` (`scripts/academy-hierarchy-check.mjs`), sans base — limites, champs requis, `kind`, position, UUID, cas limites, et masquage par `filterLiveTree` à chaque niveau. **Le store lui-même n'est pas testé** : il demande une base, et aucune route ne l'appelle encore.

**Étape 2a, suite — routes API écrites (2026-11-24, commit local)**, sans interface :

- **15 fichiers, 23 handlers** sous `app/api/academy/` : `programs` (`GET` liste, `?archived=true` ; `POST`), `programs/[id]` (`GET` arbre sans contenu de leçon, `PATCH`, `DELETE` = archivage), `programs/[id]/restore` (`POST`) ; pour `subjects`, `units`, `chapters`, `lessons` : `POST` (création sous un parent vivant), `[id]` (`PATCH`, `DELETE` ; plus `GET` du contenu pour les leçons), `[id]/restore` (`POST`).
- **Patron commun** : `runtime = "nodejs"` ; `authorizeCockpitApiAccess()` en **premier appel** de chaque handler ; identifiant d'URL validé en UUID **avant** tout appel au store (`404` sinon), l'UUID du parent étant validé par le parser à la création ; JSON illisible : `400` « Requete invalide: JSON attendu. » ; **toute exception** interceptée : `500` « Operation Academy indisponible. », le détail allant aux seuls journaux. Inexistant, d'un autre compte, archivé ou masqué par un ancêtre archivé : **même `404`**.
- `lib/academy/http.ts` — traduction **pure** d'un résultat du store en réponse (statut, corps) ; **source unique des messages**, sans accents. `lib/server/academy/route-reply.ts` — passage à `NextResponse` et journalisation des pannes. Aucune route n'écrit un message elle-même ni ne lit `.message`.
- Store : les leçons ne portent plus de champ `description: null` dans les réponses de création et de mise à jour.
- `npm run academy:routes:check` (`scripts/academy-routes-check.mjs`) : analyse statique des 15 fichiers — garde en premier, UUID avant le store, `try`/`catch` générique, aucun `.message`, imports limités au module Academy et à la garde — et tests de la traduction des résultats. Une mutation volontaire (garde déplacée après la lecture des paramètres) a été détectée.

**Testé à la main le 2026-11-24, conforme** (serveur local, console du navigateur, par le porteur du projet) : contrat — créations en `201` aux cinq niveaux, arbre et leçon en `200`, `401` sans session ; masquage — un module archivé masque son chapitre et sa leçon, qui répondent `404` en écriture et en restauration, et sa restauration fait tout réapparaître ; isolation entre deux comptes distincts — toutes les tentatives du second compte sur les identifiants du premier en `404`, identifiant malformé en `404`, JSON invalide en `400`, aucune écriture réussie. `GET` sur `chapters/[id]` (comme sur `subjects/[id]` et `units/[id]`) répond `405` : voulu, seuls le programme et la leçon se lisent par identifiant. *Jusqu'à ces tests, ce paragraphe disait « non testé ».* **Isolation côté base** : éprouvée sur les cinq tables — `academy_programs` et la clé composite de `academy_subjects` d'abord, puis `academy_units`, `academy_chapters` et `academy_lessons` le 2026-11-24 (insertions croisées refusées en `23503` par `academy_units_subject_fk`, `academy_chapters_unit_fk`, `academy_lessons_chapter_fk` ; vues croisées à `0` dans les deux sens). **Modification côté base** : éprouvée le 2026-11-25 sur les cinq tables — les trois tables enfants, puis `academy_programs` et `academy_subjects` (pas de rattachement pour les programmes, qui n'ont pas de parent) — rattachement au parent d'un autre compte refusé en `23503`, modification d'une ligne d'un autre compte sans effet (`0` ligne), changement de `user_id` refusé en `42501` par la règle d'accès. **Cascade** : constat en base du 2026-11-25, deux requêtes en lecture seule exécutées par Vincent : les quatre clés composites (`academy_subjects_program_fk`, `academy_units_subject_fk`, `academy_chapters_unit_fk`, `academy_lessons_chapter_fk`) sont en cascade (`confdeltype = 'c'`), et `service_role` a `DELETE` sur les cinq tables ; `authenticated` ne l'a pas (migration). Requêtes et résultats consignés dans l'entrée archivée « Contrôler en base la cascade et le droit DELETE de service_role sur Academy » du 2026-11-25 de `MANUAL_ACTIONS.md` ; la cascade elle-même n'est pas exercée, le chemin de suppression de l'étape 8 le sera. *Jusqu'au 2026-11-25, ce paragraphe disait « non couvert » pour ces deux points.* Détail dans les entrées archivées de `MANUAL_ACTIONS.md`.

**Étape 2a, interface — page Programmes en lecture seule (2026-11-25)** :

- `app/interface/academy/programmes/page.tsx`, Server Component : appelle `requirePrivateCockpitAccess()` pour obtenir l'utilisateur — le layout `app/interface/layout.tsx` garde déjà l'accès mais ne transmet pas l'utilisateur —, puis `listLivePrograms(user.id)` **directement**, sans passer par les routes API ;
- affiche les programmes vivants, titre et type (« Curriculum » ou « Formation »), dans l'ordre du store (`created_at` décroissant) ; les programmes archivés ne sont pas listés ;
- liste vide : « Aucun programme enregistré pour l'instant. » ; `AcademyStoreError` : `ACADEMY_MESSAGES.unavailable` (« Operation Academy indisponible. »), sans détail technique, le détail restant dans `console.error` côté store ; toute autre exception remonte à la frontière d'erreur ;
- rendu React standard, sans `dangerouslySetInnerHTML`. *À sa livraison, la page ne permettait ni création, ni modification, ni archivage ; depuis le 2026-11-26, elle permet de créer un programme (voir plus bas).*

En-tête de l'espace (`AcademyHeader`) : le badge « Squelette, sans données » et la phrase « aucune ne contient encore de données », devenus faux, sont remplacés par « En construction » et « La section Programmes affiche les programmes enregistrés, en lecture seule ; les autres sections sont encore à construire. » *Depuis le 2026-11-26 : « La section Programmes permet de créer un programme et une matière, et de consulter leur arbre. La section Leçons renvoie vers les programmes. Les autres sections sont encore à construire. » Puis, avec l'étape d'édition 3 : « La section Programmes permet de consulter l'arbre de chaque programme, d'en créer, d'archiver et de restaurer les éléments. La section Leçons renvoie vers les programmes. Les autres sections sont encore à construire. »*

`lib/academy/sections.ts` : `plannedStep` accepte `"2a"` et `"2b"` ; Programmes et Leçons passent à `"2a"`, Ressources à `"2b"` ; Leçons est décrite comme accessible par l'arbre des programmes — **aucune route de liste des leçons**.

Validé par Vincent dans le navigateur le 2026-11-25. Commit `cbfe08d`.

**Étape 2a, interface — arbre d'un programme en lecture seule (2026-11-25)** :

- `app/interface/academy/programmes/[id]/page.tsx`, Server Component : garde `requirePrivateCockpitAccess()` d'abord, puis identifiant validé par `isUuid` (celui de `lib/academy/hierarchy.ts`, pas de nouvelle copie) **avant** tout appel au store, puis `getLiveProgramTree(user.id, id)` directement ;
- identifiant malformé, programme inexistant, archivé ou d'un autre compte : **même `404`** (`notFound()`), sans distinction ; `AcademyStoreError` : `ACADEMY_MESSAGES.unavailable`, sans détail technique ; toute autre exception remonte à la frontière d'erreur ;
- rendu : titre et type du programme, puis matières, modules, chapitres et leçons en listes imbriquées, dans l'ordre du store (`position`, puis `created_at`) ; un niveau vide affiche « Aucune matière pour l'instant. », « Aucun module… », « Aucun chapitre… », « Aucune leçon… » ;
- les leçons n'apparaissent que par leur **titre, sans contenu** : l'arbre du store ne porte pas le contenu des leçons. *À la livraison de l'arbre, les titres étaient aussi sans lien ; depuis la page Leçon (2026-11-25, ci-dessous), chaque titre mène à `/interface/academy/lecons/[id]`* ;
- la page Programmes fait de chaque titre un lien vers `/interface/academy/programmes/[id]`.

Validé par Vincent dans le navigateur le 2026-11-25.

**Étape 2a, interface — page Leçon en lecture seule (2026-11-25)** :

- `app/interface/academy/lecons/[id]/page.tsx`, Server Component, sur le modèle de l'arbre : garde `requirePrivateCockpitAccess()` d'abord, puis `isUuid` (de `lib/academy/hierarchy.ts`) **avant** tout appel au store, puis `getLiveLesson(user.id, id)` directement ;
- identifiant malformé, leçon inexistante, archivée, masquée par un ancêtre archivé ou d'un autre compte : **même `404`** (`notFound()`, appelé hors du `try`) ; `AcademyStoreError` : `ACADEMY_MESSAGES.unavailable`, sans détail technique ; toute autre exception remonte à la frontière d'erreur ;
- rendu : titre, puis contenu en **texte brut** dans un bloc `whitespace-pre-wrap` — ni HTML, ni Markdown, ni `dangerouslySetInnerHTML` ; contenu vide : « Cette leçon n'a pas encore de contenu. » ;
- **lien de retour vers la liste des programmes**, pas vers le programme : `AcademyLesson` porte `chapterId` mais pas l'identifiant du programme, et le store n'expose pas de lecture qui le donne ;
- `lecons/[id]` est une route à deux segments : elle ne recouvre pas `[section]`. *À la livraison de la page Leçon, `/interface/academy/lecons` restait servie par `[section]` (« Pas encore construit ») ; depuis le 2026-11-26, elle a sa propre page (ci-dessous)* ;
- l'arbre fait de chaque titre de leçon un lien vers `/interface/academy/lecons/[id]`.

Validé par Vincent dans le navigateur le 2026-11-26.

**Étape 2a, interface — onglet Leçons (2026-11-26)** :

- `app/interface/academy/lecons/page.tsx` : l'onglet Leçons n'est plus la page provisoire de `[section]` (« Pas encore construit », « Cette section n'affiche encore aucune donnée ») ; le segment statique `lecons` est servi avant `[section]` ;
- contenu : titre « Leçons », une phrase qui dit que les leçons se consultent depuis l'arbre de chaque programme, et un lien « Voir les programmes » vers `/interface/academy/programmes` ;
- **aucune liste globale des leçons, aucun appel au store** ; l'accès passe par la garde du layout `app/interface/layout.tsx` ;
- `lib/academy/sections.ts` et `[section]/page.tsx` sont inchangés : la section Leçons y reste inscrite (étape `"2a"`), et `[section]` répondrait encore pour elle si la page dédiée disparaissait.

**Non vérifié** : le rendu de l'onglet Leçons avec une session.

**Étape d'édition 1 — création d'un programme et d'une matière (2026-11-26)** :

- `app/interface/academy/AcademyCreateForms.tsx`, composant client (`"use client"`), deux formulaires : « Nouveau programme » (titre, type curriculum ou formation) sur la page Programmes, « Nouvelle matière » (titre) sur l'arbre d'un programme, avec l'identifiant du programme de la page ;
- ils appellent les **routes existantes** `POST /api/academy/programs` et `POST /api/academy/subjects` — aucune route, aucun store, aucun schéma nouveau ou modifié ; les pages restent des Server Components ;
- validation avant envoi par les **parsers purs** de `lib/academy/hierarchy.ts` (`parseProgramCreatePayload`, `parseChildCreatePayload("subject", …)`), ceux que les routes appliquent : titre non vide, 200 caractères au plus, comptés en points de code. Le refus local et le refus du serveur ne peuvent pas diverger ; le serveur reste la référence ;
- **messages de validation locale en français** (2026-11-26) : les refus des parsers atteignables depuis ces formulaires — titre vide, titre trop long, type inconnu — sont traduits par une table de correspondance dans `AcademyCreateForms.tsx` (« Le titre ne peut pas être vide. », « Le titre ne doit pas dépasser 200 caractères. », « Choisis un type de programme dans la liste. »), sans modifier les parsers ; **les messages de l'API restent ceux du serveur** (réponses `400`, sans accents). Un refus non traduit garderait le message du parser : c'est le cas des refus inatteignables depuis ces formulaires (objet JSON attendu, titre non textuel, `programId` non UUID, description, position). *À la livraison de l'étape, les messages locaux étaient ceux des parsers, sans accents* ;
- réponse `400` : message renvoyé par l'API ; toute autre réponse (`401`, `403`, `404`, `500`) ou panne réseau : `ACADEMY_MESSAGES.unavailable`, sans détail technique ;
- états : bouton désactivé pendant l'envoi ; erreur sous le formulaire, en `role="alert"` ; réussite : formulaire vidé, puis `router.refresh()` relit la page ;
- chaque champ a un label visible ;
- le formulaire de matière n'apparaît que si l'arbre a été lu ; celui de programme, dans tous les états de la page ;
- textes devenus faux corrigés dans le même changement : « en lecture seule » sur les pages Programmes et Arbre, et la phrase d'en-tête de `AcademyHeader` ;
- *à la livraison de l'étape d'édition 1, l'interface ne permettait de créer ni module, ni chapitre, ni leçon : voir l'étape d'édition 2 ci-dessous.*

**Contrôle** : contrôlé à la main le 26 novembre 2026, conforme selon Vincent (serveur local, compte `test-erase@edificeia.com`, après le commit `a3457d5`) — création d'un programme et d'une matière, refus pour titre vide et titre trop long ; entrée archivée de `MANUAL_ACTIONS.md`.

**Étape d'édition 2 — création d'un module, d'un chapitre et d'une leçon (2026-11-26)** :

- même composant client, `AcademyChildCreateForm` dans `AcademyCreateForms.tsx`, un formulaire par nœud de l'arbre, **replié par défaut** dans un `<details>` : « Nouveau module » sous chaque matière, « Nouveau chapitre » sous chaque module, « Nouvelle leçon » sous chaque chapitre ; chaque instance a ses propres identifiants (`useId`) et des labels visibles ;
- routes existantes `POST /api/academy/units` (`subjectId`, `title`), `POST /api/academy/chapters` (`unitId`, `title`), `POST /api/academy/lessons` (`chapterId`, `title`, `content` facultatif) — aucune route, aucun store, aucun schéma modifié ;
- validation avant envoi par `parseChildCreatePayload(level, …)` ; refus traduits par la même table `LOCAL_VALIDATION_MESSAGES` : titre vide, titre trop long, et, nouveau, contenu trop long (« Le contenu ne doit pas dépasser 100 000 caractères. ») ; les autres refus du parser — objet JSON, identifiant du parent non UUID, titre ou texte non textuels, description, position — ne sont pas atteignables depuis ces formulaires et restent bruts ;
- la leçon reçoit un champ **Contenu** facultatif (zone de texte) : vide ou fait d'espaces, il est enregistré comme `null` ; il est rendu en texte brut sur la page Leçon ;
- après création : formulaire vidé, `router.refresh()` ; la page de l'arbre ne change que par l'ajout de ces formulaires sous les nœuds.

**Ce que l'interface permet de créer** : programme, matière, module, chapitre, leçon. *À la livraison de l'étape d'édition 2, l'interface ne permettait ni modification, ni archivage, ni restauration ; l'étape d'édition 3 ajoute l'archivage et la restauration (ci-dessous).*

**Contrôlé à la main par Vincent le 2026-11-26, conforme selon Vincent** (serveur local, compte `test-erase@edificeia.com`, après le commit `b2c21b4`) : formulaires repliés, création de chaque niveau, leçon avec et sans contenu, contenu affiché sur la page Leçon, messages de refus en français. Détail point par point non transmis ; entrée archivée de `MANUAL_ACTIONS.md`.

**Étape d'édition 3 — archivage et restauration depuis l'interface (2026-11-26)** :

- `app/interface/academy/AcademyArchiveControls.tsx`, composants client `AcademyArchiveButton` et `AcademyRestoreButton`, pour les cinq niveaux. Ils appellent les **routes existantes** `DELETE /api/academy/{niveau}/[id]` (archivage : `deleted_at`, aucune suppression) et `POST /api/academy/{niveau}/[id]/restore` ;
- archiver demande une **confirmation en deux temps, dans la page** (« Archiver », puis « Confirmer l'archivage » ou « Annuler ») ; pas de `window.confirm` ;
- `404` : l'état a changé entre-temps (déjà archivé, déjà restauré, ancêtre archivé) — message « Cet élément a changé entre-temps. La page a été actualisée. » et `router.refresh()` ; autre réponse ou panne : `ACADEMY_MESSAGES.unavailable` ; réussite : `router.refresh()` ;
- **page Programmes** : un bouton « Archiver » sur chaque programme ; section repliée « Programmes archivés », lue par `listArchivedPrograms` directement depuis le Server Component, avec la date d'archivage et un bouton « Restaurer » ;
- **arbre d'un programme** : un bouton « Archiver » à côté du titre de chaque matière, module, chapitre et leçon ; section repliée « Éléments archivés de ce programme », lue par la **nouvelle fonction de store** `listArchivedDescendants(userId, programId)` ;
- `listArchivedDescendants` : lecture seule, client de session, filtre `user_id` sur chaque requête. Elle lit le programme vivant, puis, niveau par niveau, les enfants vivants (pour descendre) et archivés (pour la liste) des **seuls parents vivants** : elle renvoie exactement les éléments que `restoreNode` accepte — niveau, identifiant, titre, titre du parent, date d'archivage, sans contenu de leçon. Programme inexistant, archivé ou d'un autre compte : `not_found` ;
- **parent archivé, enfant vivant** : l'enfant est masqué avec son parent ; seul le parent figure dans la section ; restaurer le parent fait réapparaître l'enfant. Un enfant archivé **sous** un ancêtre archivé n'est pas listé — sa restauration serait refusée — et le devient quand l'ancêtre est restauré ;
- aucune route, aucun schéma modifié ; le store gagne une fonction de lecture, sans modification de l'existant.

**Isolation côté base de `listArchivedDescendants`** : test SQL validé par Vincent le 2026-11-26 — aucune fuite entre comptes, aucun élément sous un ancêtre archivé, contrôle après coup à `0` (entrée archivée de `MANUAL_ACTIONS.md`). Le test éprouve une requête SQL équivalente à la fonction, non le code TypeScript lui-même.

**Contrôlé à la main par Vincent le 2026-11-26, conforme** (serveur local, compte `test-erase@edificeia.com`) : annulation, archivage et restauration d'un programme (`404` sur sa page une fois archivé), archivage des quatre niveaux enfants, cas chapitre puis module puis restauration du module (le chapitre reste archivé et réapparaît dans la section), refus à deux onglets (`404`, message visible). Détail dans l'entrée archivée de `MANUAL_ACTIONS.md`.

**Étape 2b-1 — objectifs pédagogiques, code (2026-11-26)** — table `academy_objectives`, migration `20261126120000` appliquée et contrôlée le même jour (voir [Base de données](./05_Database.md)) :

- **parseur pur** `parseObjectiveCreatePayload` (`lib/academy/hierarchy.ts`) : **exactement un parent** parmi `programId`, `subjectId`, `unitId`, `chapterId` (UUID) — aucun, plusieurs, ou une leçon : refusé ; titre rogné, 200 caractères ; description facultative, 2 000, vide devenant `null` ; la position n'est pas lue. **Aucun parseur de mise à jour** : un objectif ne change ni de titre, ni de description, ni de parent ;
- **store** `lib/server/academy/objectives-store.ts`, client de session, filtre `user_id` partout : `createObjective` (parent vérifié par `resolveLiveChain`, fin de liste, `23503` → introuvable, `23514` → invalide), `listLiveObjectives` et `listArchivedObjectives` (descente par les seuls niveaux vivants, comme `listArchivedDescendants`), `archiveObjective`, `restoreObjective` (refusée si le parent ou un ancêtre est archivé). `getClient`, `fail` et le type `DbError` sont **exportés** de `hierarchy-store.ts` pour ce fichier, sans changement de comportement ;
- **routes** (3 fichiers, 3 handlers, même patron que la hiérarchie) : `POST /api/academy/objectives`, `DELETE /api/academy/objectives/[id]` (archivage), `POST /api/academy/objectives/[id]/restore` ; ni `GET` ni `PATCH`. Message `404` : « Objectif introuvable. » (`lib/academy/http.ts`, niveau `objective`) ;
- **interface** (arbre d'un programme) : sous le titre du programme et sous chaque matière, module et chapitre, la liste des objectifs vivants (étiquette « Objectif », description en texte brut, bouton « Archiver ») et un formulaire replié « Nouvel objectif » (`AcademyObjectiveCreateForm`). Les objectifs archivés restaurables figurent dans « Éléments archivés de ce programme », étiquetés « Objectif » (`AcademyArchivedNode` élargi au niveau `objective`). Pas d'objectif sur les leçons, ni sur la page Programmes. Refus locaux traduits, dont « La description ne doit pas dépasser 2 000 caractères. » ;
- **contrôles** : `academy:routes:check` couvre désormais 18 fichiers et 26 handlers ; `academy:hierarchy:check` teste le parseur d'objectifs (un seul parent, titre, description, absence de parseur de mise à jour).

**Isolation côté base** : test SQL d'isolation des objectifs validé (résultats transmis par Vincent le 2026-11-27 : aucune fuite entre comptes, `23503` sous le parent d'un autre compte, rien sous un ancêtre archivé, `23514` à deux parents, contrôle après coup à `0`) ; entrée archivée de `MANUAL_ACTIONS.md`. Le test éprouve des requêtes SQL équivalentes au store, non le code TypeScript lui-même.

**Contrôle à la main** : contrôlé à la main par Vincent après `47ddf74`, conforme selon Vincent (dix points : création à chaque niveau, description vide et en texte brut, refus en français, annulation, archivage et section « Éléments archivés », restauration, parent archivé, refus à deux onglets ; consigné le 2026-11-27) ; entrée archivée de `MANUAL_ACTIONS.md`.

**Étape 2b-2 — ressources pédagogiques, code (2026-11-27)** — table `academy_resources`, migration `20261127120000` appliquée et contrôlée le même jour (voir [Base de données](./05_Database.md)) :

- **parseur pur** `parseResourceCreatePayload` (`lib/academy/hierarchy.ts`) : **exactement un parent** parmi `programId` et `lessonId` (UUID) ; `kind` `link` ou `text` ; titre rogné, 200 caractères. Pour un **lien** : `url` obligatoire, `body` interdit ; URL rognée, `new URL()` doit réussir, protocole `http:` ou `https:`, nom d'hôte, sans espace, sans identifiants, 2 048 caractères au plus — et la chaîne brute doit passer les **mêmes motifs que les contraintes en base** (`^https?://[^\s]+$`, et pas `^https?://[^/?#]*@`), pour qu'une URL acceptée ici ne soit pas refusée par la base. Pour un **texte** : `body` obligatoire, non vide, 20 000 caractères, conservé tel quel ; `url` interdite. L'URL enregistrée est la chaîne saisie, rognée, non normalisée. **Aucun parseur de mise à jour** ;
- **store** `lib/server/academy/resources-store.ts`, client de session, filtre `user_id` partout : `createResource` (parent vérifié par `resolveLiveChain`, chaîne complète jusqu'au programme pour une leçon ; fin de liste ; `23503` → introuvable, `23514` → invalide), `listLiveResourcesByProgram` (page Ressources : programmes vivants, ressources du programme puis de ses leçons vivantes), `listLiveProgramResources` (arbre), `listLiveLessonResources` (page Leçon, leçon vérifiée vivante), `listArchivedResources` (section « Éléments archivés »), `archiveResource`, `restoreResource` (refusée si le parent ou un ancêtre est archivé) ;
- **routes** (3 fichiers, 3 handlers, patron des objectifs) : `POST /api/academy/resources`, `DELETE /api/academy/resources/[id]` (archivage), `POST /api/academy/resources/[id]/restore` ; ni `GET` ni `PATCH`. Message `404` : « Ressource introuvable. » (niveau `resource` de `lib/academy/http.ts`) ;
- **interface** :
  - **page Ressources** (`app/interface/academy/ressources/page.tsx`, segment statique servi avant `[section]`) : pour chaque programme vivant, son titre en lien vers l'arbre, ses ressources puis celles de ses leçons (lien vers la leçon), un bouton « Archiver » par ressource, « Aucune ressource. » si vide ; **pas de création** ;
  - **arbre** : « Ressources du programme » sous le titre du programme, avec un formulaire replié « Nouvelle ressource » (Lien ou Texte, titre, adresse ou texte) ; **les ressources des leçons n'y figurent pas** ;
  - **page Leçon** : « Ressources de la leçon » sous le contenu, avec formulaire et « Archiver » ;
  - affichage commun (`AcademyResourceList.tsx`, rendu serveur) : un lien en `<a target="_blank" rel="noopener noreferrer">` avec son nom de domaine, rendu en lien seulement si son URL est `http` ou `https` (troisième barrière, après le parseur et la base) ; un texte en `whitespace-pre-wrap`, en texte brut, sans `dangerouslySetInnerHTML` ;
  - archivées restaurables dans « Éléments archivés de ce programme », étiquetées « Ressource » (`AcademyArchivedNode` élargi au niveau `resource`) ; refus locaux traduits dans `LOCAL_VALIDATION_MESSAGES` ;
  - phrase d'en-tête et description de la section Ressources mises à jour (`sections.ts` : liens et textes, fichiers à l'étape 2b-3) ; le commentaire de `sections.ts` qui disait « seule la section Programmes affiche des données », inexact depuis la page Leçon, est corrigé ;
- **contrôles** : `academy:routes:check` couvre 21 fichiers et 29 handlers ; `academy:hierarchy:check` teste le parseur de ressources (lien et texte valides, identifiants, `javascript:` et autres protocoles refusés, incohérences type et champs, un seul parent).

**Isolation côté base** : test SQL d'isolation des ressources validé (résultats transmis par Vincent le 2026-11-27 : aucune fuite entre comptes, `23503` sous le programme et sous la leçon d'un autre compte, rien sous un ancêtre archivé, `23514` sur `javascript:`, sur une URL avec identifiants, sur l'incohérence entre type et champs et à deux parents, contrôle après coup à `0`) ; entrée archivée de `MANUAL_ACTIONS.md`. Le test éprouve des requêtes SQL équivalentes au store, non le code TypeScript lui-même.

**Contrôle à la main** : contrôlé à la main par Vincent après `9240352`, conforme selon Vincent (onze points : ressource de programme, lien ouvert dans un nouvel onglet, texte brut avec sauts de ligne, ressource sur la page Leçon, page Ressources, refus, archivage et section « Éléments archivés », annulation, restauration, parent archivé, refus à deux onglets ; consigné le 2026-11-27) ; entrée archivée de `MANUAL_ACTIONS.md`.

**Plan d'étapes** : voir le chantier 8 de `suivi-chantiers-edifice.md`. Étape 1 faite ; étape 2a : migration appliquée, validation, store et routes poussés, isolation côté base close, page Programmes, arbre d'un programme et page Leçon en lecture seule écrits et validés dans le navigateur ; création des cinq niveaux depuis l'interface écrite (programme et matière, puis module, chapitre et leçon) — création de module, chapitre et leçon contrôlée à la main, conforme selon Vincent ; création de programme et de matière contrôlé à la main le 26 novembre 2026, conforme selon Vincent ; archivage et restauration depuis l'interface écrits, isolation validée en base et contrôle à la main conforme le 2026-11-26 ; étape 2b : migration des objectifs pédagogiques (`academy_objectives`, 2b-1) appliquée et contrôlée le 2026-11-26, code de 2b-1 écrit (création, archivage, restauration), isolation validée en base, contrôle à la main conforme selon Vincent ; ressources pédagogiques (2b-2) : migration `academy_resources` appliquée et contrôlée le 2026-11-27, code écrit le même jour (création, archivage, restauration, page Ressources), isolation validée en base, contrôle à la main conforme selon Vincent ; fichiers (2b-3) : migration des colonnes fichiers (`20261127130000`) appliquée et contrôlée le 2026-11-27, bucket `academy-files` et règles `storage.objects` en place (consignés le 2026-11-30), code à écrire, puis test SQL d'isolation des fichiers.

## Service renderer

`services/shorts-renderer` est un service FastAPI séparé. Il consomme les manifests vidéo stockés dans Supabase Storage et produit des MP4.

## Liens utiles

- [Architecture](./01_Architecture.md)
- [Agents](./07_Agents.md)
- [Workflows](./08_Workflows.md)

## À mettre à jour

- Ajouter un propriétaire fonctionnel ou technique par module.
- Ajouter le statut réel de chaque module en production.
- Ajouter les dépendances externes par module.
- Ajouter les écrans et routes API par module.
