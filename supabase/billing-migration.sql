-- Bora Bar - mensalidade dos bares pelo Asaas (11/12/2026)
-- Só adiciona; não apaga nada. Pode rodar de novo sem problema.
--
-- Como funciona:
-- 1. Cada bar tem uma linha em bar_subscriptions. Bar novo (aprovado pelo admin)
--    ganha 30 dias grátis (status 'trial'). Os bares que já existiam antes da
--    cobrança ficam como 'courtesy' (cortesia, sem cobrança) até o admin mudar.
-- 2. O dono assina pelo painel: a função /api/billing-subscribe (Vercel) cria o
--    cliente e a assinatura no Asaas (R$ 99,90/mês, Pix, boleto ou cartão). A
--    primeira cobrança vence no fim do teste grátis.
-- 3. O Asaas avisa cada mudança de pagamento em /api/asaas-webhook, que grava em
--    bar_payments e chama refresh_bar_billing().
-- 4. refresh_bar_billing() calcula a situação (teste, em dia, atrasado, vencido).
--    Atraso tem tolerância de 5 dias; depois disso, ou com o teste vencido sem
--    assinatura, o bar fica PAUSADO (bars.billing_paused): para o público é como
--    se não existisse (some do guia e a página /r/ não abre). O dono continua
--    entrando no painel. Volta sozinho quando o pagamento cai. (Decisão do Marcus,
--    11/12/2026.) A chave "aparece no guia" (is_listed) continua sendo só do admin.
-- 5. Todo dia às 8h (Brasília) o pg_cron roda refresh_all_bar_billing() para
--    pegar os testes que acabaram e os atrasos que passaram da tolerância.
--
-- Navegador só LÊ (dono vê o próprio bar, admin vê todos). Quem grava é o
-- servidor (chave service_role nas funções da Vercel) e as funções do admin.

-- 1. Tabelas ---------------------------------------------------------------

alter table public.bars
add column if not exists billing_paused boolean not null default false;

-- Bar pausado pela cobrança some para o público; dono e admin continuam vendo.
-- (is_app_admin() devolve falso para visitante sem login; precisa poder rodar na regra.)
grant execute on function public.is_app_admin() to anon;
drop policy if exists "Anyone can read bars" on public.bars;
create policy "Anyone can read bars"
on public.bars
for select
to anon, authenticated
using (
  not billing_paused
  or public.is_bar_manager(id)
  or public.is_app_admin()
);

create table if not exists public.bar_subscriptions (
  bar_id text primary key references public.bars(id) on delete cascade,
  status text not null default 'trial'
    check (status in ('trial', 'active', 'overdue', 'expired', 'courtesy')),
  trial_ends_at timestamptz not null default now() + interval '30 days',
  monthly_price numeric(10, 2) not null default 99.90,
  asaas_customer_id text,
  asaas_subscription_id text unique,
  asaas_subscription_status text,
  next_due_date date,
  current_invoice_url text,
  overdue_since date,
  last_paid_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.bar_payments (
  id text primary key, -- id da cobrança no Asaas (pay_...)
  bar_id text not null references public.bars(id) on delete cascade,
  asaas_subscription_id text,
  value numeric(10, 2) not null default 0,
  net_value numeric(10, 2),
  status text not null,
  billing_type text,
  due_date date,
  paid_at date,
  invoice_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists bar_payments_bar_due_idx
on public.bar_payments (bar_id, due_date desc);

create index if not exists bar_payments_paid_idx
on public.bar_payments (paid_at)
where paid_at is not null;

alter table public.bar_subscriptions enable row level security;
alter table public.bar_payments enable row level security;

drop policy if exists "Managers and admins can read subscriptions" on public.bar_subscriptions;
create policy "Managers and admins can read subscriptions"
on public.bar_subscriptions
for select
to authenticated
using (public.is_bar_manager(bar_id) or public.is_app_admin());

drop policy if exists "Managers and admins can read payments" on public.bar_payments;
create policy "Managers and admins can read payments"
on public.bar_payments
for select
to authenticated
using (public.is_bar_manager(bar_id) or public.is_app_admin());

-- Sem policy de escrita: só o servidor (service_role) e as funções abaixo gravam.
revoke all on public.bar_subscriptions from anon, authenticated;
revoke all on public.bar_payments from anon, authenticated;
grant select on public.bar_subscriptions to authenticated;
grant select on public.bar_payments to authenticated;
grant all on public.bar_subscriptions to service_role;
grant all on public.bar_payments to service_role;

-- Bares que já existiam: cortesia (sem cobrança) até o admin decidir.
insert into public.bar_subscriptions (bar_id, status)
select id, 'courtesy' from public.bars
on conflict (bar_id) do nothing;

-- Bar novo: 30 dias grátis a partir de agora (= da aprovação do cadastro).
create or replace function public.handle_new_bar_subscription()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.bar_subscriptions (bar_id, status, trial_ends_at)
  values (new.id, 'trial', now() + interval '30 days')
  on conflict (bar_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_bar_created_subscription on public.bars;
create trigger on_bar_created_subscription
after insert on public.bars
for each row execute function public.handle_new_bar_subscription();

-- 2. Situação do bar e pausa por falta de pagamento ------------------------------------

create or replace function public.refresh_bar_billing(target_bar_id text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  sub public.bar_subscriptions;
  today date := (now() at time zone 'America/Sao_Paulo')::date;
  grace_days constant integer := 5;
  oldest_overdue date;
  open_invoice text;
  last_paid date;
  next_status text;
  should_hide boolean;
begin
  select * into sub
  from public.bar_subscriptions
  where bar_id = target_bar_id
  for update;

  if not found then
    return null;
  end if;

  select min(due_date) into oldest_overdue
  from public.bar_payments
  where bar_id = target_bar_id and status = 'OVERDUE';

  -- Link para pagar: a cobrança em aberto mais antiga.
  select invoice_url into open_invoice
  from public.bar_payments
  where bar_id = target_bar_id and status in ('OVERDUE', 'PENDING')
  order by due_date asc nulls last
  limit 1;

  select max(paid_at) into last_paid
  from public.bar_payments
  where bar_id = target_bar_id
    and status in ('RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH');

  -- Próxima cobrança: a em aberto mais próxima; senão, um mês depois da última paga.
  select coalesce(
    (select min(due_date) from public.bar_payments
      where bar_id = target_bar_id and status in ('PENDING', 'OVERDUE')),
    (select (max(due_date) + interval '1 month')::date from public.bar_payments
      where bar_id = target_bar_id
        and status in ('RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH')),
    sub.next_due_date
  ) into sub.next_due_date;

  if sub.status = 'courtesy' then
    next_status := 'courtesy';
  elsif oldest_overdue is not null then
    next_status := 'overdue';
  elsif sub.asaas_subscription_id is not null
    and coalesce(sub.asaas_subscription_status, 'ACTIVE') = 'ACTIVE' then
    next_status := 'active';
  elsif exists (
    -- Assinatura cancelada, mas o mês já pago ainda não acabou.
    select 1 from public.bar_payments
    where bar_id = target_bar_id
      and status in ('RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH')
      and due_date + interval '1 month' > today
  ) then
    next_status := 'active';
  elsif sub.trial_ends_at > now() then
    next_status := 'trial';
  else
    next_status := 'expired';
  end if;

  should_hide := next_status = 'expired'
    or (next_status = 'overdue' and oldest_overdue + grace_days < today);

  update public.bars
  set billing_paused = should_hide
  where id = target_bar_id and billing_paused is distinct from should_hide;

  update public.bar_subscriptions
  set status = next_status,
      overdue_since = case when next_status = 'overdue' then oldest_overdue else null end,
      current_invoice_url = open_invoice,
      last_paid_at = last_paid,
      next_due_date = sub.next_due_date,
      updated_at = now()
  where bar_id = target_bar_id;

  return next_status;
end;
$$;

create or replace function public.refresh_all_bar_billing()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  item record;
  total integer := 0;
begin
  for item in select bar_id from public.bar_subscriptions loop
    perform public.refresh_bar_billing(item.bar_id);
    total := total + 1;
  end loop;
  return total;
end;
$$;

-- Webhook do Asaas: grava a cobrança (cria ou atualiza) e recalcula o bar.
-- Recebe o objeto "payment" do Asaas como veio. Devolve o id do bar, ou null
-- se a cobrança não for de nenhum bar conhecido.
create or replace function public.record_asaas_payment(payment jsonb)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  target_bar_id text;
begin
  select bar_id into target_bar_id
  from public.bar_subscriptions
  where asaas_subscription_id = payment ->> 'subscription';

  if target_bar_id is null then
    select id into target_bar_id
    from public.bars
    where id = payment ->> 'externalReference';
  end if;

  if target_bar_id is null or coalesce(payment ->> 'id', '') = '' then
    return null;
  end if;

  insert into public.bar_payments (
    id, bar_id, asaas_subscription_id, value, net_value, status, billing_type,
    due_date, paid_at, invoice_url
  )
  values (
    payment ->> 'id',
    target_bar_id,
    payment ->> 'subscription',
    coalesce((payment ->> 'value')::numeric, 0),
    (payment ->> 'netValue')::numeric,
    coalesce(payment ->> 'status', 'PENDING'),
    payment ->> 'billingType',
    (payment ->> 'dueDate')::date,
    coalesce(payment ->> 'clientPaymentDate', payment ->> 'paymentDate', payment ->> 'confirmedDate')::date,
    payment ->> 'invoiceUrl'
  )
  on conflict (id) do update
  set status = excluded.status,
      value = excluded.value,
      net_value = coalesce(excluded.net_value, bar_payments.net_value),
      billing_type = coalesce(excluded.billing_type, bar_payments.billing_type),
      due_date = coalesce(excluded.due_date, bar_payments.due_date),
      paid_at = excluded.paid_at,
      invoice_url = coalesce(excluded.invoice_url, bar_payments.invoice_url),
      updated_at = now();

  -- Cobrança apagada ou estornada não conta como em aberto nem como paga.
  if payment ->> 'deleted' = 'true' then
    update public.bar_payments set status = 'DELETED', updated_at = now()
    where id = payment ->> 'id';
  end if;

  perform public.refresh_bar_billing(target_bar_id);
  return target_bar_id;
end;
$$;

revoke all on function public.refresh_bar_billing(text) from public, anon, authenticated;
revoke all on function public.refresh_all_bar_billing() from public, anon, authenticated;
revoke all on function public.record_asaas_payment(jsonb) from public, anon, authenticated;
grant execute on function public.refresh_bar_billing(text) to service_role;
grant execute on function public.refresh_all_bar_billing() to service_role;
grant execute on function public.record_asaas_payment(jsonb) to service_role;

-- 3. Ações do admin -----------------------------------------------------------

-- action: 'courtesy' (sem cobrança), 'trial' (30 dias grátis a partir de hoje)
-- ou 'charge' (tira a cortesia e volta a cobrar; sem assinatura e sem teste,
-- o bar fica vencido até assinar).
create or replace function public.admin_set_bar_billing(target_bar_id text, action text)
returns text
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_app_admin() then
    raise exception 'Not allowed.';
  end if;

  insert into public.bar_subscriptions (bar_id, status)
  values (target_bar_id, 'trial')
  on conflict (bar_id) do nothing;

  if action = 'courtesy' then
    update public.bar_subscriptions set status = 'courtesy', updated_at = now()
    where bar_id = target_bar_id;
  elsif action = 'trial' then
    update public.bar_subscriptions
    set status = 'trial', trial_ends_at = now() + interval '30 days', updated_at = now()
    where bar_id = target_bar_id;
  elsif action = 'charge' then
    update public.bar_subscriptions set status = 'trial', updated_at = now()
    where bar_id = target_bar_id;
  else
    raise exception 'Invalid action.';
  end if;

  return public.refresh_bar_billing(target_bar_id);
end;
$$;

revoke all on function public.admin_set_bar_billing(text, text) from public, anon;
grant execute on function public.admin_set_bar_billing(text, text) to authenticated;

-- 4. Verificação diária (8h de Brasília = 11h UTC) ----------------------------

create extension if not exists pg_cron;

select cron.unschedule('cobranca-diaria')
where exists (select 1 from cron.job where jobname = 'cobranca-diaria');

select cron.schedule(
  'cobranca-diaria',
  '0 11 * * *',
  $$ select public.refresh_all_bar_billing(); $$
);
