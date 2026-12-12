-- Bora Bar - escolher o que vai para os stories (12/12/2026)
-- Para projetos que já existem. Idempotente: pode rodar de novo. Só adiciona; não apaga nada.
-- 1) Coluna show_in_story em promoções e eventos (padrão: sim, então tudo que já
--    existe continua nos stories como antes).
-- 2) replace_bar_promotions e replace_bar_events gravam a escolha ("inStory").
--    Precisa da promotion-schedule-migration.sql aplicada antes (weekdays/daily_*).

alter table public.promotions add column if not exists show_in_story boolean not null default true;
alter table public.bar_events add column if not exists show_in_story boolean not null default true;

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
      show_in_story,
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
      coalesce((promotion_data ->> 'inStory')::boolean, true),
      coalesce((promotion_data ->> 'isActive')::boolean, true)
    );
  end loop;
end;
$$;

revoke all on function public.replace_bar_promotions(text, jsonb) from public;
grant execute on function public.replace_bar_promotions(text, jsonb) to authenticated;

create or replace function public.replace_bar_events(
  target_bar_id text,
  event_list jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  event_data jsonb;
begin
  if not public.is_bar_manager(target_bar_id) then
    raise exception 'Not allowed to manage this bar.';
  end if;

  delete from public.bar_events where bar_id = target_bar_id;

  for event_data in
    select value from jsonb_array_elements(coalesce(event_list, '[]'::jsonb))
  loop
    if
      trim(event_data ->> 'title') = ''
      or nullif(event_data ->> 'startsAt', '') is null
    then
      continue;
    end if;

    insert into public.bar_events (
      bar_id,
      title,
      description,
      image_url,
      starts_at,
      ends_at,
      price,
      show_in_story,
      is_active
    )
    values (
      target_bar_id,
      trim(event_data ->> 'title'),
      nullif(trim(event_data ->> 'description'), ''),
      nullif(trim(event_data ->> 'imageUrl'), ''),
      (event_data ->> 'startsAt')::timestamptz,
      nullif(event_data ->> 'endsAt', '')::timestamptz,
      nullif(event_data ->> 'price', '')::numeric,
      coalesce((event_data ->> 'inStory')::boolean, true),
      coalesce((event_data ->> 'isActive')::boolean, true)
    );
  end loop;
end;
$$;

revoke all on function public.replace_bar_events(text, jsonb) from public;
grant execute on function public.replace_bar_events(text, jsonb) to authenticated;
