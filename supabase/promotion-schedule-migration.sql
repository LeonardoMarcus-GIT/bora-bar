-- Bora Bar - datas de promoções e eventos (12/12/2026)
-- Para projetos que já existem. Idempotente: pode rodar de novo. Só adiciona; não apaga nada.
-- 1) Promoção que se repete toda semana: dias + horário (ex.: Ter a sex, 18h às 20h).
-- 2) replace_bar_promotions grava os dias e o horário.
-- 3) Evento sem hora de fim continua aparecendo por 4 horas depois de começar.

-- Promoção que se repete (12/12/2026): dias da semana + horário do dia.
-- weekdays: 0 = domingo ... 6 = sábado; null = não se repete (usa starts_at/ends_at).
-- daily_end menor que daily_start = vira a noite (22h às 2h).
alter table public.promotions add column if not exists weekdays smallint[];
alter table public.promotions add column if not exists daily_start time;
alter table public.promotions add column if not exists daily_end time;
alter table public.promotions drop constraint if exists promotions_weekdays_check;
alter table public.promotions add constraint promotions_weekdays_check
check (weekdays is null or weekdays <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]);

-- Evento sem hora de fim fica no ar até 4 horas depois do início.
drop policy if exists "Anyone can read upcoming events" on public.bar_events;
create policy "Anyone can read upcoming events"
on public.bar_events
for select
to anon, authenticated
using (
  (
    is_active
    and coalesce(ends_at, starts_at + interval '4 hours') >= now()
  )
  or public.is_bar_manager(bar_id)
);

create or replace function public.replace_bar_promotions(
  target_bar_id text,
  promotion_list jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  promotion_data jsonb;
  promotion_weekdays smallint[];
begin
  if not public.is_bar_manager(target_bar_id) then
    raise exception 'Not allowed to manage this bar.';
  end if;

  delete from public.promotions where bar_id = target_bar_id;

  for promotion_data in
    select value from jsonb_array_elements(coalesce(promotion_list, '[]'::jsonb))
  loop
    if trim(promotion_data ->> 'title') = '' then
      continue;
    end if;

    -- Dias da semana (0 = domingo ... 6 = sábado). Lista vazia = não se repete.
    select array_agg(distinct day::smallint order by day::smallint)
    into promotion_weekdays
    from jsonb_array_elements_text(
      case
        when jsonb_typeof(promotion_data -> 'weekdays') = 'array'
          then promotion_data -> 'weekdays'
        else '[]'::jsonb
      end
    ) as day
    where day ~ '^[0-6]$';

    insert into public.promotions (
      bar_id,
      title,
      description,
      image_url,
      starts_at,
      ends_at,
      weekdays,
      daily_start,
      daily_end,
      is_active
    )
    values (
      target_bar_id,
      trim(promotion_data ->> 'title'),
      nullif(trim(promotion_data ->> 'description'), ''),
      nullif(trim(promotion_data ->> 'imageUrl'), ''),
      nullif(promotion_data ->> 'startsAt', '')::timestamptz,
      nullif(promotion_data ->> 'endsAt', '')::timestamptz,
      promotion_weekdays,
      case when promotion_weekdays is null then null
        else nullif(promotion_data ->> 'dailyStart', '')::time end,
      case when promotion_weekdays is null then null
        else nullif(promotion_data ->> 'dailyEnd', '')::time end,
      coalesce((promotion_data ->> 'isActive')::boolean, true)
    );
  end loop;
end;
$$;

revoke all on function public.replace_bar_promotions(text, jsonb) from public;
grant execute on function public.replace_bar_promotions(text, jsonb) to authenticated;
