// Busca da tela principal: encontra bares pelo nome, bairro, cidade e também
// pelo que tem no cardápio ("bolinho de camarão", "caipirinha", "drinks").
import { normalizeText } from "./format.js";

// Palavras que não ajudam a achar nada ("porção DE peixe").
const STOPWORDS = new Set([
  "a", "o", "as", "os", "e", "de", "da", "do", "das", "dos", "com", "sem",
  "em", "no", "na", "nos", "nas", "um", "uma", "para", "pra", "pro", "ao"
]);

// Grafias diferentes da mesma coisa: "chope" acha "Chopp", "drinque" acha "Drink".
const SPELLINGS = {
  chopp: "chope",
  choppe: "chope",
  chopps: "chopes",
  drinque: "drink",
  drinques: "drinks",
  uisque: "whisky",
  wisky: "whisky",
  whiskey: "whisky"
};

function splitWords(text) {
  return normalizeText(text ?? "")
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((word) => SPELLINGS[word] ?? word);
}

// Palavras genéricas de cardápio: se vierem junto de algo mais específico, não
// são exigidas ("porção de peixe" acha "Isca de peixe"; "um drink, martini" acha "Martini").
const GENERIC_WORDS = new Set([
  "porcao", "prato", "petisco", "drink", "dose", "copo", "garrafa",
  "bebida", "comida", "lanche", "quero", "tomar", "comer", "beber"
]);

// Plural simples: "caipirinhas" → "caipirinha", "porções" → "porcao", "pastéis" → "pastel".
function stem(word) {
  if (word.length <= 3) return word;
  if (word.endsWith("oes") || word.endsWith("aes")) return `${word.slice(0, -3)}ao`;
  if (word.endsWith("ais")) return `${word.slice(0, -3)}al`;
  if (word.endsWith("eis")) return `${word.slice(0, -3)}el`;
  if (word.endsWith("s")) return word.slice(0, -1);
  return word;
}

// Transforma o que a pessoa digitou na lista de termos a procurar.
export function parseSearchQuery(query) {
  const words = splitWords(query);
  const meaningful = words.filter((word) => !STOPWORDS.has(word));
  const terms = (meaningful.length ? meaningful : words).map(stem);
  const specific = terms.filter((term) => !GENERIC_WORDS.has(term));
  return specific.length ? specific : terms;
}

// Cada termo precisa ser o começo de alguma palavra do texto (aceita digitação pela metade).
export function textMatchesQuery(text, terms) {
  if (!terms.length) return true;
  const words = splitWords(text).flatMap((word) => [word, stem(word)]);
  return terms.every((term) => words.some((word) => word.startsWith(term)));
}

// Itens do cardápio do bar que combinam com a busca, mais baratos primeiro.
// O nome da categoria entra no texto: "drink" acha tudo da categoria Drinks.
export function findMenuMatches(bar, terms) {
  if (!terms.length) return [];
  const matches = [];

  Object.entries(bar.menu ?? {}).forEach(([category, items]) => {
    (items ?? []).forEach((item) => {
      if (textMatchesQuery(`${category} ${item.name} ${item.description ?? ""}`, terms)) {
        matches.push({ ...item, category });
      }
    });
  });

  return matches.sort((a, b) => (a.price || Infinity) - (b.price || Infinity));
}
