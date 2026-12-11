-- Bora Bar - cadastro de bar pelo próprio dono + painel admin (11/12/2026)
-- Aplicado no projeto em 11/12/2026 (admin: conta do Marcus).
-- Só adiciona; não apaga nada. Pode rodar de novo sem problema.
--
-- O que muda:
-- 1. app_admins + is_app_admin(): quem é admin do Bora Bar (o dono do projeto).
-- 2. bar_signups: pedido "Tenho um bar" (nome, endereço, WhatsApp, horário, foto,
--    responsável). O dono envia, fica "pending" até o admin aprovar ou recusar.
-- 3. Funções do admin: approve_bar_signup (cria o bar fora do guia e vincula o
--    dono num toque), reject_bar_signup (com motivo), review_bar_claim (aprova ou
--    recusa pedido de acesso a bar que já existe) e set_bar_listed (chave
--    "aparece no guia").
-- 4. Storage: o dono pode enviar a foto do cadastro em bar-images/cadastros/<id do usuário>/.
--
-- Depois de rodar, torne a sua conta admin (troque pelo e-mail da sua conta):
--   insert into public.app_admins (user_id)
--   select id from auth.users where email = 'SEU_EMAIL_AQUI'
--   on conflict do nothing;

-- 1. Admins ---------------------------------------------------------------

create table if not exists public.app_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.app_admins enable row level security;
-- Sem policies de propósito: ninguém lê nem escreve pelo navegador.
-- O app só pergunta "sou admin?" pela função abaixo.
revoke all on public.app_admins from anon, authenticated;

create or replace function public.is_app_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.app_admins where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_app_admin() from public, anon;
grant execute on function public.is_app_admin() to authenticated;

-- 2. Pedidos de cadastro --------------------------------------------------

create table if not exists public.bar_signups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  bar_name text not null check (length(trim(bar_name)) between 2 and 80),
  contact_name text not null check (length(trim(contact_name)) between 2 and 80),
  phone text not null check (length(trim(phone)) between 8 and 30),
  address text not null,
  postal_code text,
  street text,
  address_number text,
  address_complement text,
  neighborhood text not null,
  city text not null,
  state text,
  state_code text,
  latitude numeric(10, 7),
  longitude numeric(10, 7),
  hours text not null,
  image_url text not null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  review_notes text,
  bar_id text references public.bars(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.bar_signups enable row level security;

-- Um pedido em análise por pessoa de cada vez.
create unique index if not exists bar_signups_one_pending_per_user_idx
on public.bar_signups (user_id)
where status = 'pending';

create index if not exists bar_signups_status_created_idx
on public.bar_signups (status, created_at desc);

drop policy if exists "Users and admins can read signups" on public.bar_signups;
create policy "Users and admins can read signups"
on public.bar_signups
for select
to authenticated
using ((select auth.uid()) = user_id or public.is_app_admin());

drop policy if exists "Users can create own signups" on public.bar_signups;
create policy "Users can create own signups"
on public.bar_signups
for insert
to authenticated
with check (
  (select auth.uid()) = user_id
  and status = 'pending'
  and review_notes is null
  and bar_id is null
  and reviewed_at is null
);

grant select, insert on public.bar_signups to authenticated;

-- O admin também vê todos os pedidos de acesso e todos os vínculos.
drop policy if exists "Admins can read all claims" on public.bar_claims;
create policy "Admins can read all claims"
on public.bar_claims
for select
to authenticated
using (public.is_app_admin());

drop policy if exists "Admins can read all memberships" on public.bar_members;
create policy "Admins can read all memberships"
on public.bar_members
for select
to authenticated
using (public.is_app_admin());

-- 3. Funções do admin -----------------------------------------------------

-- Aprova o cadastro: cria o bar (fora do guia, só a página /r/<id>), vincula o
-- dono como owner e marca o pedido como aprovado. Devolve o id final do bar
-- (ganha -2, -3... se o id pedido já existir).
create or replace function public.approve_bar_signup(
  target_signup_id uuid,
  new_bar_id text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  signup public.bar_signups;
  base_id text := lower(trim(coalesce(new_bar_id, '')));
  final_id text;
  suffix integer := 1;
begin
  if not public.is_app_admin() then
    raise exception 'Not allowed.';
  end if;

  if base_id !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(base_id) > 60 then
    raise exception 'Invalid bar id.';
  end if;

  -- "cadastros" é a pasta das fotos dos pedidos no Storage.
  if base_id = 'cadastros' then
    base_id := 'cadastros-bar';
  end if;

  select * into signup
  from public.bar_signups
  where id = target_signup_id
  for update;

  if not found then
    raise exception 'Signup not found.';
  end if;

  if signup.status <> 'pending' then
    raise exception 'Signup already reviewed.';
  end if;

  final_id := base_id;
  while exists (select 1 from public.bars where id = final_id) loop
    suffix := suffix + 1;
    final_id := base_id || '-' || suffix;
  end loop;

  insert into public.bars (
    id, name, neighborhood, city, image_url, latitude, longitude,
    is_active, is_listed, address, postal_code, street, address_number,
    address_complement, state, state_code, hours, phone, description
  )
  values (
    final_id, trim(signup.bar_name), signup.neighborhood, signup.city,
    signup.image_url, signup.latitude, signup.longitude,
    true, false, signup.address, signup.postal_code, signup.street,
    signup.address_number, signup.address_complement, signup.state,
    signup.state_code, signup.hours, signup.phone, ''
  );

  insert into public.bar_members (bar_id, user_id, role)
  values (final_id, signup.user_id, 'owner')
  on conflict (bar_id, user_id) do nothing;

  update public.bar_signups
  set status = 'approved',
      bar_id = final_id,
      review_notes = null,
      reviewed_at = now(),
      updated_at = now()
  where id = target_signup_id;

  return final_id;
end;
$$;

create or replace function public.reject_bar_signup(
  target_signup_id uuid,
  notes text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_app_admin() then
    raise exception 'Not allowed.';
  end if;

  update public.bar_signups
  set status = 'rejected',
      review_notes = nullif(trim(coalesce(notes, '')), ''),
      reviewed_at = now(),
      updated_at = now()
  where id = target_signup_id
    and status = 'pending';

  if not found then
    raise exception 'Signup not found or already reviewed.';
  end if;
end;
$$;

-- Pedido de acesso a um bar que já existe (bar_claims). Ao aprovar, o trigger
-- on_bar_claim_approved cria o vínculo owner.
create or replace function public.review_bar_claim(
  target_claim_id uuid,
  approve boolean,
  notes text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_app_admin() then
    raise exception 'Not allowed.';
  end if;

  update public.bar_claims
  set status = case when approve then 'approved' else 'rejected' end,
      review_notes = case
        when approve then null
        else nullif(trim(coalesce(notes, '')), '')
      end
  where id = target_claim_id
    and status = 'pending';

  if not found then
    raise exception 'Claim not found or already reviewed.';
  end if;
end;
$$;

-- Chave "aparece no guia" (bars.is_listed).
create or replace function public.set_bar_listed(
  target_bar_id text,
  listed boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_app_admin() then
    raise exception 'Not allowed.';
  end if;

  update public.bars
  set is_listed = coalesce(listed, false),
      updated_at = now()
  where id = target_bar_id;

  if not found then
    raise exception 'Bar not found.';
  end if;
end;
$$;

revoke all on function public.approve_bar_signup(uuid, text) from public, anon;
revoke all on function public.reject_bar_signup(uuid, text) from public, anon;
revoke all on function public.review_bar_claim(uuid, boolean, text) from public, anon;
revoke all on function public.set_bar_listed(text, boolean) from public, anon;
grant execute on function public.approve_bar_signup(uuid, text) to authenticated;
grant execute on function public.reject_bar_signup(uuid, text) to authenticated;
grant execute on function public.review_bar_claim(uuid, boolean, text) to authenticated;
grant execute on function public.set_bar_listed(text, boolean) to authenticated;

-- 4. Foto do cadastro -----------------------------------------------------

drop policy if exists "Users can upload signup photos" on storage.objects;
create policy "Users can upload signup photos"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'bar-images'
  and split_part(name, '/', 1) = 'cadastros'
  and split_part(name, '/', 2) = (select auth.uid())::text
);
