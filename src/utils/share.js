// Compartilhar um bar ou um item do cardápio ("Bora no Esquina 77? Chopp a R$ 9,90").
// No celular abre a janela de compartilhar do próprio aparelho (WhatsApp, Instagram...);
// no computador, ou se o aparelho não tiver essa janela, abre o WhatsApp direto.
// O link é o da página do bar (/r/<id>), que mostra foto e nome na prévia do WhatsApp.
import { formatCurrency } from "./format.js";
import { share as t } from "../texts/bar.js";

export function getBarShareUrl(bar) {
  return `${window.location.origin}/r/${encodeURIComponent(bar.id)}`;
}

export function getShareText(bar, item) {
  if (item) {
    return item.price > 0
      ? t.itemText(bar.name, item.name, formatCurrency(item.price))
      : t.itemTextNoPrice(bar.name, item.name);
  }
  return bar.promotion ? t.barTextPromo(bar.name, bar.promotion) : t.barText(bar.name);
}

export async function shareBar(bar, item) {
  const url = getBarShareUrl(bar);
  const text = getShareText(bar, item);

  if (typeof navigator !== "undefined" && navigator.share && window.matchMedia?.("(pointer: coarse)").matches) {
    try {
      await navigator.share({ title: bar.name, text, url });
      return;
    } catch (error) {
      // Fechou a janela sem escolher: não faz nada.
      if (error?.name === "AbortError") return;
    }
  }

  window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, "_blank", "noopener");
}
