// Contagem regressiva das promoções ("Acaba em 1h20").
// O fim vem do horário cadastrado no painel (ends_at, ou o horário do dia na
// promoção que se repete) ou, nas promoções
// escritas como "Chopp em dobro até 20h", do horário que está no texto.
// Só mostramos quando faltam até 4 horas: antes disso o texto já diz o horário.

import { getPromotionTiming, isRecurring } from "./schedule.js";

const MAX_MINUTES = 4 * 60;
// "até 20h", "até 20h30", "até as 19:30", "até às 22 h".
const UNTIL_PATTERN = /at[eé]\s+(?:[aà]s\s+)?(\d{1,2})\s*(?:h|:)\s*(\d{2})?/i;

function getDeadlineFromText(text, now) {
  const match = UNTIL_PATTERN.exec(text ?? "");
  if (!match) return null;

  const hour = Number(match[1]);
  const minutes = Number(match[2] ?? 0);
  if (hour > 24 || minutes > 59) return null;

  const deadline = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minutes);
  // "até 2h" de madrugada: é o fim da noite de hoje, ou seja, amanhã cedo.
  if (hour < 6 && now.getHours() >= 12) deadline.setDate(deadline.getDate() + 1);
  return deadline;
}

// Minutos que faltam para a promoção acabar, ou null quando não dá para saber
// (ou quando falta mais de 4 horas, ou já acabou).
export function getPromotionMinutesLeft(promotion, now = new Date()) {
  if (!promotion) return null;
  const candidates = [];

  // Promoção que se repete: só conta enquanto está rolando, até o fim do horário de hoje.
  if (isRecurring(promotion)) {
    const timing = getPromotionTiming(promotion, now);
    if (!timing.isLive) return null;
    candidates.push(timing.endsAt);
  } else if (promotion.endsAt) {
    const endsAt = new Date(promotion.endsAt);
    if (!Number.isNaN(endsAt.getTime())) candidates.push(endsAt);
  }

  const fromText = getDeadlineFromText(`${promotion.title ?? ""} ${promotion.description ?? ""}`, now);
  if (fromText) candidates.push(fromText);

  const minutes = candidates
    .map((date) => Math.ceil((date.getTime() - now.getTime()) / 60000))
    .filter((value) => value > 0 && value <= MAX_MINUTES);

  return minutes.length ? Math.min(...minutes) : null;
}

// "1h20", "2h", "35 min".
export function formatMinutesLeft(minutes) {
  if (!Number.isFinite(minutes) || minutes <= 0) return "";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}h${String(rest).padStart(2, "0")}` : `${hours}h`;
}

// Promoções do bar no formato da lista (bares antigos só têm o texto livre em bar.promotion).
export function getBarPromotions(bar) {
  if (bar.promotions?.length) return bar.promotions;
  return bar.promotion ? [{ id: "promo", title: bar.promotion, description: "" }] : [];
}
