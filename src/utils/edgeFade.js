// Bordas suaves nas listas que rolam para o lado (stories, "Perto de você",
// abas do cardápio, abas do painel...). Em vez de o cartão ser cortado seco na
// borda, ele vai sumindo num degradê. A ponta só esmaece quando ainda há conteúdo
// daquele lado: no começo da lista o primeiro item fica inteiro, no fim o último.
//
// Funciona sozinho para qualquer elemento da lista abaixo, sem mexer nos
// componentes: marca o elemento com data-fade="start" | "end" | "both" e o CSS
// (src/styles/edge-fade.css) desenha o degradê. Lista que cabe inteira na tela
// não ganha degradê nenhum.

const SELECTOR = [
  ".bar-stories",
  ".nearby-track",
  ".menu-nav",
  ".business-tabs",
  ".lpb-vibes",
  ".landing-stories-row",
].join(",");

// Folga em px para arredondamentos do navegador (scrollLeft fracionado).
const SLACK = 2;

function fadeFor(el) {
  const max = el.scrollWidth - el.clientWidth;
  if (max <= SLACK) return "";
  const left = Math.abs(el.scrollLeft);
  if (left <= SLACK) return "end";
  if (left >= max - SLACK) return "start";
  return "both";
}

function update(el) {
  const fade = fadeFor(el);
  if ((el.dataset.fade || "") === fade) return;
  if (fade) el.dataset.fade = fade;
  else delete el.dataset.fade;
}

export function setupEdgeFade() {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  let scanQueued = false;
  const scanAll = () => {
    if (scanQueued) return;
    scanQueued = true;
    requestAnimationFrame(() => {
      scanQueued = false;
      document.querySelectorAll(SELECTOR).forEach(update);
    });
  };

  // Rolagem não sobe pela árvore, mas é vista na fase de captura.
  const pending = new Set();
  let scrollQueued = false;
  document.addEventListener(
    "scroll",
    (event) => {
      const el = event.target;
      if (!(el instanceof Element) || !el.matches(SELECTOR)) return;
      pending.add(el);
      if (scrollQueued) return;
      scrollQueued = true;
      requestAnimationFrame(() => {
        scrollQueued = false;
        pending.forEach(update);
        pending.clear();
      });
    },
    { capture: true, passive: true },
  );

  // Listas que aparecem, mudam de tamanho ou terminam de carregar fotos.
  new MutationObserver(scanAll).observe(document.body, { childList: true, subtree: true });
  window.addEventListener("resize", scanAll, { passive: true });
  document.addEventListener("load", scanAll, { capture: true, passive: true });
  scanAll();
}
