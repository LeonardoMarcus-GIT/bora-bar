// "Chips de vontade" abaixo da busca: atalhos de um toque para o que a pessoa
// está com vontade. Cada um filtra os bares e, quando é comida ou bebida,
// mostra no cartão o item do cardápio com o preço (igual à busca por cardápio).
import { Beer, Clock3, Martini, Music, UtensilsCrossed } from "lucide-react";
import { normalizeText } from "./format.js";
import { findMenuMatches, parseSearchQuery } from "./search.js";
import { barMatchesVibe } from "./vibes.js";

function getBarPromotions(bar) {
  if (bar.promotions?.length) return bar.promotions;
  return bar.promotion ? [{ id: "promo", title: bar.promotion, description: "" }] : [];
}

const SNACK_CATEGORY = /^(porc|petisc|tira|entrada|aperitiv|salgad)/;
const SNACK_ITEM = /\b(porcao|petisco|isca|bolinho|pastel|pasteis|batata|frita|mandioca|aipim|dadinho|torresmo|calabresa|frango a passarinho|coxinha|tabua|caldo)/;
const DRINK_CATEGORY = /^drink/;
const HAPPY_PROMO = /happy|dobro|at[eé]\s+(?:[aà]s\s+)?\d{1,2}\s*h|\d{1,2}\s*h\s*(?:[aà]s|-|a)\s*\d{1,2}\s*h/i;

function menuItems(bar, test) {
  const matches = [];
  Object.entries(bar.menu ?? {}).forEach(([category, items]) => {
    const normalizedCategory = normalizeText(category);
    (items ?? []).forEach((item) => {
      if (test(normalizedCategory, normalizeText(item.name ?? ""))) {
        matches.push({ ...item, category });
      }
    });
  });
  return matches.sort((a, b) => (a.price || Infinity) - (b.price || Infinity));
}

const CHOPP_TERMS = parseSearchQuery("chopp");

export const CRAVINGS = [
  {
    id: "chopp",
    label: "Chopp",
    icon: Beer,
    match: (bar) => {
      const menuMatches = findMenuMatches(bar, CHOPP_TERMS);
      return { isMatch: menuMatches.length > 0, menuMatches };
    }
  },
  {
    id: "petiscos",
    label: "Petiscos",
    icon: UtensilsCrossed,
    match: (bar) => {
      const menuMatches = menuItems(
        bar,
        (category, name) => SNACK_CATEGORY.test(category) || SNACK_ITEM.test(name)
      );
      return { isMatch: menuMatches.length > 0, menuMatches };
    }
  },
  {
    id: "musica",
    label: "Música ao vivo",
    icon: Music,
    match: (bar) => ({ isMatch: barMatchesVibe(bar, "musica-ao-vivo"), menuMatches: [] })
  },
  {
    id: "happy-hour",
    label: "Happy hour",
    icon: Clock3,
    match: (bar) => ({
      isMatch: getBarPromotions(bar).some((promotion) =>
        HAPPY_PROMO.test(`${promotion.title} ${promotion.description ?? ""}`)
      ),
      menuMatches: []
    })
  },
  {
    id: "drinks",
    label: "Drinks",
    icon: Martini,
    match: (bar) => {
      const menuMatches = menuItems(bar, (category) => DRINK_CATEGORY.test(category));
      return {
        isMatch: menuMatches.length > 0 || barMatchesVibe(bar, "drinks"),
        menuMatches
      };
    }
  }
];

export function getCraving(cravingId) {
  return CRAVINGS.find((craving) => craving.id === cravingId) ?? null;
}
