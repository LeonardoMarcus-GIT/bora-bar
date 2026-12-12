// Quando promoções e eventos acontecem.
// - Promoção que se repete: dias da semana (0 = domingo ... 6 = sábado) + horário do
//   dia ("18:00" às "20:00"). Fim antes do início vira a noite (22h às 2h).
//   Sem horário de início = o dia todo; sem fim = até o fim da noite.
// - Promoção de uma data e evento: startsAt / endsAt (datas completas).
// - Evento sem hora de fim fica "rolando" por EVENT_FALLBACK_HOURS depois de começar
//   (a mesma regra está na policy do Supabase).

import { schedule as t } from "../texts/schedule.js";

export const EVENT_FALLBACK_HOURS = 4;
// "Começa em 30 min" só aparece quando falta até isso.
export const STARTS_SOON_MINUTES = 60;

const MINUTE_MS = 60000;

export function isRecurring(item) {
  return Array.isArray(item?.weekdays) && item.weekdays.length > 0;
}

function parseClock(value) {
  const match = /^(\d{1,2}):(\d{2})/.exec(value ?? "");
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours < 24 && minutes < 60 ? { hours, minutes } : null;
}

// "18:00" → "18h"; "18:30" → "18h30".
export function formatClock(value) {
  const clock = parseClock(value);
  if (!clock) return "";
  return clock.minutes ? `${clock.hours}h${String(clock.minutes).padStart(2, "0")}` : `${clock.hours}h`;
}

export function formatDateClock(date) {
  const minutes = date.getMinutes();
  return minutes ? `${date.getHours()}h${String(minutes).padStart(2, "0")}` : `${date.getHours()}h`;
}

// [2] → "Toda terça"; [0..6] → "Todo dia"; [1,2,3,4,5] → "Seg a sex"; [2,4,6] → "Ter, qui e sáb".
export function formatWeekdays(days) {
  const list = [...new Set((days ?? []).map(Number))].filter((d) => d >= 0 && d <= 6).sort();
  if (!list.length) return "";
  if (list.length === 7) return t.everyDay;
  if (list.length === 1) {
    return t.everyOne(list[0], t.dayNames[list[0]]);
  }

  // Seguidos (contando de segunda a domingo): "Qua a dom".
  const mondayFirst = list.map((d) => (d + 6) % 7).sort((a, b) => a - b);
  const isRun = mondayFirst.every((d, i) => i === 0 || d === mondayFirst[i - 1] + 1);
  const name = (d) => t.shortDays[(d + 1) % 7];
  if (isRun && list.length >= 3) {
    return t.dayRun(name(mondayFirst[0]), name(mondayFirst.at(-1)).toLowerCase());
  }
  const names = mondayFirst.map((d, i) => (i === 0 ? name(d) : name(d).toLowerCase()));
  return t.dayList(names.slice(0, -1).join(", "), names.at(-1));
}

// "18h às 20h", "a partir das 18h", "até 20h" ou "" (o dia todo).
export function formatTimeRange(start, end) {
  const from = formatClock(start);
  const to = formatClock(end);
  if (from && to) return t.range(from, to);
  if (from) return t.fromOnly(from);
  if (to) return t.untilOnly(to);
  return "";
}

// "Toda terça, 18h às 20h" (para a promoção que se repete).
export function describeRecurring(item) {
  if (!isRecurring(item)) return "";
  const days = formatWeekdays(item.weekdays);
  const time = formatTimeRange(item.dailyStart, item.dailyEnd);
  return t.recurring(days, time || t.allDay);
}

function atClock(day, clock) {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), clock.hours, clock.minutes);
}

// Janela da promoção que se repete que está rolando agora ou é a próxima.
// Devolve { start, end } (Date) ou null.
export function getRecurringWindow(item, now = new Date()) {
  if (!isRecurring(item)) return null;
  const days = new Set(item.weekdays.map(Number));
  const startClock = parseClock(item.dailyStart) ?? { hours: 0, minutes: 0 };
  const endClock = parseClock(item.dailyEnd);

  // Começa ontem (pode virar a noite) e olha a semana toda.
  for (let offset = -1; offset <= 7; offset += 1) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    if (!days.has(day.getDay())) continue;
    const start = atClock(day, startClock);
    let end;
    if (endClock) {
      end = atClock(day, endClock);
      if (end <= start) end = new Date(end.getTime() + 24 * 60 * MINUTE_MS);
    } else {
      // Sem fim: vale até o fim da noite (4h da manhã seguinte).
      end = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1, 4, 0);
    }
    if (end > now) return { start, end };
  }
  return null;
}

function toDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

// Situação da promoção agora: { isLive, startsAt, endsAt } (Date ou null).
// Promoção de uma data sem início está no ar; sem fim, vale até desligar.
export function getPromotionTiming(item, now = new Date()) {
  if (!item) return { isLive: false, startsAt: null, endsAt: null };
  if (isRecurring(item)) {
    const window = getRecurringWindow(item, now);
    if (!window) return { isLive: false, startsAt: null, endsAt: null };
    return { isLive: window.start <= now, startsAt: window.start, endsAt: window.end };
  }
  const startsAt = toDate(item.startsAt);
  const endsAt = toDate(item.endsAt);
  return {
    isLive: (!startsAt || startsAt <= now) && (!endsAt || endsAt >= now),
    startsAt,
    endsAt
  };
}

// Fim do evento (com a regra das 4 horas quando não tem hora de fim).
export function getEventEnd(event) {
  const startsAt = toDate(event?.startsAt);
  if (!startsAt) return null;
  return toDate(event.endsAt) ?? new Date(startsAt.getTime() + EVENT_FALLBACK_HOURS * 60 * MINUTE_MS);
}

export function isEventOver(event, now = new Date()) {
  const end = getEventEnd(event);
  return !end || end < now;
}

// Selo de horário para promoção ou evento:
// { kind: "live" } "Rolando agora", { kind: "soon", minutes } "Começa em 30 min", ou null.
export function getStartBadge(startsAt, endsAt, now = new Date()) {
  if (!startsAt) return null;
  if (startsAt <= now) return endsAt && endsAt < now ? null : { kind: "live" };
  const minutes = Math.ceil((startsAt.getTime() - now.getTime()) / MINUTE_MS);
  return minutes <= STARTS_SOON_MINUTES ? { kind: "soon", minutes } : null;
}

export function getEventBadge(event, now = new Date()) {
  return getStartBadge(toDate(event?.startsAt), getEventEnd(event), now);
}

// Só a promoção que se repete ganha "Rolando agora" (a de uma data está sempre no ar).
export function getPromotionBadge(item, now = new Date()) {
  if (!isRecurring(item)) return null;
  const timing = getPromotionTiming(item, now);
  return getStartBadge(timing.startsAt, timing.endsAt, now);
}

// A promoção vale hoje (está no ar ou ainda começa hoje)?
export function isPromotionForToday(item, now = new Date()) {
  if (!isRecurring(item)) return getPromotionTiming(item, now).isLive;
  const timing = getPromotionTiming(item, now);
  if (!timing.startsAt) return false;
  if (timing.isLive) return true;
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return timing.startsAt < endOfToday;
}

// "Começa em 30 min" / "Começa em 1h".
export function formatStartsIn(minutes) {
  if (minutes < 60) return t.startsInMinutes(Math.max(minutes, 1));
  return t.startsInHours(Math.floor(minutes / 60), minutes % 60);
}

export function formatBadge(badge) {
  if (!badge) return "";
  return badge.kind === "live" ? t.live : formatStartsIn(badge.minutes);
}
