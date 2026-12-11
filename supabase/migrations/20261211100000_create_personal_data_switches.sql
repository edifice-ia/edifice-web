-- Interrupteurs de partage avec l'IA, par categorie de donnees du pole
-- Personnel (DEC-017 (c), DEC-018).
--
-- Sens, et rien d'autre : une categorie desactivee reste visible et utilisable
-- dans l'application, mais aucune donnee de cette categorie ne part vers un
-- modele. Aucune suppression, aucune coupure de synchronisation, aucun
-- masquage. Ce n'est pas la couche de configuration de DEC-009.
--
-- Une ligne par categorie dont l'utilisateur a fait un choix. L'absence de
-- ligne vaut la valeur par defaut, tenue dans le code serveur
-- (lib/personal/data-switches.ts) : les six categories sont desactivees par
-- defaut, sante comprise.
--
-- Migration executee a la main par le porteur du projet (MANUAL_ACTIONS.md).
create table if not exists public.personal_data_switches (
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null,
  enabled boolean not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint personal_data_switches_pkey primary key (user_id, category),
  -- Meme liste que PERSONAL_DATA_CATEGORIES dans lib/personal/data-switches.ts.
  -- Journal et Objectifs n'y figurent pas, deliberement : sans categorie, ils
  -- sont toujours refuses.
  constraint personal_data_switches_category_known
    check (category in ('habits', 'tasks', 'notes', 'calendar', 'sport', 'health'))
);

alter table public.personal_data_switches enable row level security;

-- REVOCATION EXPLICITE AVANT TOUT GRANT, y compris `from authenticated`.
--
-- Le projet porte un ALTER DEFAULT PRIVILEGES qui accorde arwdDxtm a tous les
-- roles sur toute nouvelle table du schema public. Un grant etant additif,
-- "revoke from anon" puis "grant to authenticated" laisserait a authenticated
-- DELETE, TRUNCATE, REFERENCES, TRIGGER et MAINTAIN (chantier 6, correctif
-- 20260824110000).
revoke all on table public.personal_data_switches from anon, authenticated;

-- Pas de "delete", ni en privilege ni en policy : revenir au defaut se fait en
-- reecrivant la valeur. Sous RLS, l'absence de policy vaut refus.
grant select, insert, update on table public.personal_data_switches to authenticated;

create or replace function public.set_personal_data_switches_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists personal_data_switches_set_updated_at on public.personal_data_switches;

create trigger personal_data_switches_set_updated_at
before update on public.personal_data_switches
for each row
execute function public.set_personal_data_switches_updated_at();

-- Trois policies, alignees sur les trois verbes accordes. RLS est le garde
-- REEL : le store utilise le client de session, jamais la cle service-role.
drop policy if exists personal_data_switches_select_own on public.personal_data_switches;
drop policy if exists personal_data_switches_insert_own on public.personal_data_switches;
drop policy if exists personal_data_switches_update_own on public.personal_data_switches;

create policy personal_data_switches_select_own
on public.personal_data_switches
for select
to authenticated
using (user_id = auth.uid());

create policy personal_data_switches_insert_own
on public.personal_data_switches
for insert
to authenticated
with check (user_id = auth.uid());

create policy personal_data_switches_update_own
on public.personal_data_switches
for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());
