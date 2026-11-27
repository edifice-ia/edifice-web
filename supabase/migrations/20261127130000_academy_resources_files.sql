-- EDIFICE ACADEMY, etape 2b-3 du chantier 8, partie 1 : colonnes fichiers de
-- academy_resources.
--
-- PERIMETRE. La table academy_resources (migration 20261127120000) accepte un
-- troisieme type, le fichier (kind = 'file'), stocke dans Supabase Storage,
-- bucket prive academy-files (cree a la main, hors migration). Choix valides le
-- 2026-11-27 :
--   - envoi direct du navigateur vers Storage, par jeton signe emis par le
--     serveur, puis controle du contenu reel par le serveur avant l'insertion ;
--   - types : PDF, PNG, JPEG, WebP, Markdown, TXT ; 10 Mo au plus ;
--   - lecture par URL signee de courte duree, emise par le serveur ;
--   - archivage par DEPLACEMENT de l'objet de live/ vers archived/ : une URL
--     signee deja emise vise l'ancien chemin et cesse de fonctionner ;
--   - suppression physique reportee a l'etape 8 (cle service-role).
-- Hors perimetre : bucket, regles storage.objects, code, routes, interface.
--
-- QUATRE COLONNES, toutes nullables, renseignees pour un fichier seulement :
--   - storage_path : <user_id>/(live|archived)/<uuid>.<extension>. Le nom saisi
--     par l'utilisateur n'entre jamais dans le chemin. Le premier segment doit
--     etre egal a user_id : c'est sur ce segment que s'appuieront les regles
--     storage.objects. Unique (index partiel) : deux ressources ne pointent
--     jamais vers le meme objet ;
--   - mime_type : type MESURE par le serveur sur le contenu, parmi six ;
--   - size_bytes : taille MESUREE, de 1 octet a 10 Mo (10 485 760 octets) ;
--   - file_name : nom d'origine, pour l'affichage et le nom de telechargement
--     seulement ; ni /, ni \, ni caractere de controle, 255 caracteres au plus.
-- academy_resources_file_extension_matches impose que l'extension du chemin
-- corresponde au type MIME.
--
-- CONTRAINTES REMPLACEES, explicitement et dans la meme transaction :
--   - academy_resources_kind_known accepte desormais 'file' ;
--   - academy_resources_kind_fields est reecrite pour trois cas : un lien a une
--     url et rien d'autre ; un texte a un body et rien d'autre ; un fichier a
--     storage_path, mime_type, size_bytes et file_name, ni url ni body.
-- Les lignes existantes (liens et textes) satisfont les nouvelles regles : leurs
-- colonnes de fichier sont nulles. L'ajout des contraintes les revalide.
-- Les contraintes url_* et body_* ne changent pas.
--
-- DROITS INCHANGES : aucun grant, aucun revoke, aucune policy modifiee. Aucun
-- DROP de table ni de colonne, aucun DELETE.
--
-- Idempotente : add column if not exists, drop constraint if exists avant
-- chaque add constraint, create unique index if not exists.

begin;

-- ---------------------------------------------------------------------------
-- Colonnes fichiers
-- ---------------------------------------------------------------------------

alter table public.academy_resources
  add column if not exists storage_path text null,
  add column if not exists mime_type text null,
  add column if not exists size_bytes integer null,
  add column if not exists file_name text null;

-- ---------------------------------------------------------------------------
-- Contraintes remplacees : type et coherence type / champs
-- ---------------------------------------------------------------------------

alter table public.academy_resources
  drop constraint if exists academy_resources_kind_known;
alter table public.academy_resources
  add constraint academy_resources_kind_known
  check (kind in ('link', 'text', 'file'));

alter table public.academy_resources
  drop constraint if exists academy_resources_kind_fields;
alter table public.academy_resources
  add constraint academy_resources_kind_fields
  check (
    (
      kind = 'link'
      and url is not null and body is null
      and storage_path is null and mime_type is null
      and size_bytes is null and file_name is null
    )
    or (
      kind = 'text'
      and body is not null and url is null
      and storage_path is null and mime_type is null
      and size_bytes is null and file_name is null
    )
    or (
      kind = 'file'
      and storage_path is not null and mime_type is not null
      and size_bytes is not null and file_name is not null
      and url is null and body is null
    )
  );

-- ---------------------------------------------------------------------------
-- Contraintes nouvelles : chemin de stockage
-- ---------------------------------------------------------------------------

alter table public.academy_resources
  drop constraint if exists academy_resources_storage_path_not_blank;
alter table public.academy_resources
  add constraint academy_resources_storage_path_not_blank
  check (storage_path is null or length(btrim(storage_path)) > 0);

alter table public.academy_resources
  drop constraint if exists academy_resources_storage_path_format;
alter table public.academy_resources
  add constraint academy_resources_storage_path_format
  check (
    storage_path is null
    or storage_path ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/(live|archived)/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|png|jpg|webp|md|txt)$'
  );

alter table public.academy_resources
  drop constraint if exists academy_resources_storage_path_owner;
alter table public.academy_resources
  add constraint academy_resources_storage_path_owner
  check (storage_path is null or split_part(storage_path, '/', 1) = user_id::text);

-- ---------------------------------------------------------------------------
-- Contraintes nouvelles : type MIME, taille, extension
-- ---------------------------------------------------------------------------

alter table public.academy_resources
  drop constraint if exists academy_resources_mime_type_known;
alter table public.academy_resources
  add constraint academy_resources_mime_type_known
  check (
    mime_type is null
    or mime_type in (
      'application/pdf',
      'image/png',
      'image/jpeg',
      'image/webp',
      'text/markdown',
      'text/plain'
    )
  );

alter table public.academy_resources
  drop constraint if exists academy_resources_size_bytes_range;
alter table public.academy_resources
  add constraint academy_resources_size_bytes_range
  check (size_bytes is null or size_bytes between 1 and 10485760);

alter table public.academy_resources
  drop constraint if exists academy_resources_file_extension_matches;
alter table public.academy_resources
  add constraint academy_resources_file_extension_matches
  check (
    storage_path is null
    or mime_type is null
    or (mime_type = 'application/pdf' and storage_path ~ '\.pdf$')
    or (mime_type = 'image/png' and storage_path ~ '\.png$')
    or (mime_type = 'image/jpeg' and storage_path ~ '\.jpg$')
    or (mime_type = 'image/webp' and storage_path ~ '\.webp$')
    or (mime_type = 'text/markdown' and storage_path ~ '\.md$')
    or (mime_type = 'text/plain' and storage_path ~ '\.txt$')
  );

-- ---------------------------------------------------------------------------
-- Contraintes nouvelles : nom d'origine
-- ---------------------------------------------------------------------------

alter table public.academy_resources
  drop constraint if exists academy_resources_file_name_not_blank;
alter table public.academy_resources
  add constraint academy_resources_file_name_not_blank
  check (file_name is null or length(btrim(file_name)) > 0);

alter table public.academy_resources
  drop constraint if exists academy_resources_file_name_max_length;
alter table public.academy_resources
  add constraint academy_resources_file_name_max_length
  check (file_name is null or length(file_name) <= 255);

alter table public.academy_resources
  drop constraint if exists academy_resources_file_name_safe;
alter table public.academy_resources
  add constraint academy_resources_file_name_safe
  check (file_name is null or file_name !~ '[/\\[:cntrl:]]');

-- ---------------------------------------------------------------------------
-- Unicite du chemin : deux ressources ne pointent jamais vers le meme objet
-- ---------------------------------------------------------------------------

create unique index if not exists academy_resources_storage_path_key
on public.academy_resources (storage_path)
where storage_path is not null;

commit;
