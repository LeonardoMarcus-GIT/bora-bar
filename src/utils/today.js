// O que está rolando hoje (shows e promoções), usado no "Hoje em <cidade>" da tela
// inicial e na faixa "Hoje aqui" da página do bar.
import { formatMinutesLeft, getBarPromotions, getPromotionMinutesLeft } from "./promotionTime.js";
import {
  STARTS_SOON_MINUTES,
  formatStartsIn,
  getEventEnd,
  getPromotionTiming,
  isPromotionForToday,
  isRecurring
} from "./schedule.js";
import { today as t } from "../texts/app.js";

const LIMIT = 10;

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function formatHour(date) {
  const minutes = date.getMinutes();
  return minutes ? `${date.getHours()}h${String(minutes).padStart(2, "0")}` : `${date.getHours()}h`;
}

// O que está rolando hoje: shows de hoje (que ainda não acabaram), promoções no ar
// e promoções que se repetem e ainda começam hoje.
// Primeiro o que está acontecendo ou acaba logo, depois pelo horário.
export function buildTodayItems(bars, now = new Date(), limit = LIMIT) {
  const items = [];

  bars.forEach((bar) => {
    (bar.events ?? []).forEach((event) => {
      const startsAt = new Date(event.startsAt);
      if (Number.isNaN(startsAt.getTime()) || startOfDay(startsAt) !== startOfDay(now)) return;
      // Sem hora de fim, o show conta como rolando por 4 horas.
      const endsAt = getEventEnd(event);
      if (endsAt && endsAt < now) return;
      const isNow = startsAt <= now;
      const minutesToStart = Math.ceil((startsAt.getTime() - now.getTime()) / 60000);
      const isSoon = !isNow && minutesToStart <= STARTS_SOON_MINUTES;
      items.push({
        key: `${bar.id}-e-${event.id}`,
        bar,
        kind: "show",
        image: event.imageUrl || bar.image,
        title: event.title,
        label: isNow
          ? t.happeningNow
          : isSoon
            ? formatStartsIn(minutesToStart)
            : t.at(formatHour(startsAt)),
        isUrgent: isNow || isSoon,
        sortValue: isNow ? 0 : isSoon ? minutesToStart : startsAt.getTime()
      });
    });

    // Promoção de hoje: a que está no ar (só com o bar aberto, para dar para aproveitar)
    // ou a que se repete e ainda começa hoje ("Hoje · 18h", "Começa em 30 min").
    const promotion = getBarPromotions(bar).find((item) =>
      isRecurring(item) ? isPromotionForToday(item, now) : bar.isOpen
    );
    if (!promotion) return;
    const timing = getPromotionTiming(promotion, now);
    if (!timing.isLive && !isRecurring(promotion)) return;
    if (timing.isLive && !bar.isOpen) return;

    let label = t.promotion;
    let isUrgent = false;
    let sortValue = Number.MAX_SAFE_INTEGER - 1;
    if (timing.isLive) {
      const minutesLeft = getPromotionMinutesLeft(promotion, now);
      if (minutesLeft) {
        label = t.endsIn(formatMinutesLeft(minutesLeft));
        isUrgent = true;
        sortValue = minutesLeft;
      } else if (isRecurring(promotion)) {
        label = t.happeningNow;
        isUrgent = true;
        sortValue = 0;
      }
    } else {
      const minutesToStart = Math.ceil((timing.startsAt.getTime() - now.getTime()) / 60000);
      const isSoon = minutesToStart <= STARTS_SOON_MINUTES;
      label = isSoon ? formatStartsIn(minutesToStart) : t.at(formatHour(timing.startsAt));
      isUrgent = isSoon;
      sortValue = isSoon ? minutesToStart : timing.startsAt.getTime();
    }

    items.push({
      key: `${bar.id}-p-${promotion.id}`,
      bar,
      kind: "promo",
      image: promotion.imageUrl || bar.image,
      title: promotion.title,
      label,
      isUrgent,
      sortValue
    });
  });

  return items
    .sort((a, b) => a.sortValue - b.sortValue)
    .slice(0, limit);
}
