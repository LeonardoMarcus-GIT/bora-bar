// Selos de confiança: "Novo no Bora Bar" (entrou há até 30 dias) e
// "Atualizado hoje/ontem" (última mudança no perfil, cardápio, promoções ou eventos).

const NEW_BAR_DAYS = 30;

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function toDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function isNewBar(bar, now = new Date()) {
  const createdAt = toDate(bar?.createdAt);
  if (!createdAt) return false;
  const days = (now.getTime() - createdAt.getTime()) / 86400000;
  return days >= 0 && days <= NEW_BAR_DAYS;
}

// "today", "yesterday" ou null.
export function getUpdatedWhen(bar, now = new Date()) {
  const updatedAt = toDate(bar?.updatedAt);
  if (!updatedAt) return null;
  const days = Math.round((startOfDay(now) - startOfDay(updatedAt)) / 86400000);
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  return null;
}

// A data mais recente de uma lista de datas do banco (texto ISO), ou null.
export function latestDate(values) {
  const times = values
    .map((value) => toDate(value)?.getTime())
    .filter((time) => Number.isFinite(time));
  return times.length ? new Date(Math.max(...times)).toISOString() : null;
}
