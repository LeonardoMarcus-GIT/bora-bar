// Buscas recentes: ficam só neste celular (localStorage), nunca vão para o servidor.
const KEY = "bora-bar-buscas-recentes";
const LIMIT = 6;

export function readRecentSearches() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(list) ? list.filter((item) => typeof item === "string").slice(0, LIMIT) : [];
  } catch {
    return [];
  }
}

export function saveRecentSearch(term, current) {
  const value = String(term ?? "").trim();
  if (value.length < 2) return current;
  const key = value.toLowerCase();
  const next = [value, ...current.filter((item) => item.toLowerCase() !== key)].slice(0, LIMIT);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Armazenamento bloqueado: só não lembra a busca.
  }
  return next;
}

export function clearRecentSearches() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nada para limpar.
  }
  return [];
}
