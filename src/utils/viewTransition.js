// Transição entre a lista e a página do bar: a foto tocada "cresce" até virar a capa da página
// (e volta ao voltar). Usa a View Transitions API do navegador; onde ela não existe (ou quem pede
// menos movimento), a troca de tela acontece direto, como antes.
import { flushSync } from "react-dom";

const SHARED_NAME = "bar-hero";

function canAnimate() {
  try {
    return (
      typeof document.startViewTransition === "function" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  } catch {
    return false;
  }
}

// Telas com fotos de bar que abrem a página do bar (e para onde se volta).
const LIST_ROUTES = new Set(["home", "promotions"]);

// Foto tocada por último (12/12/2026): a transição sai da foto que a pessoa tocou,
// seja o cartão da lista, o "Hoje em…", o "Perto de você", a tela de Promoções ou
// o cartão do mapa. Cada uma dessas fotos tem data-bar-photo="<id do bar>".
let lastTapped = null;

if (typeof document !== "undefined") {
  document.addEventListener(
    "pointerdown",
    (event) => {
      const holder = event.target?.closest?.("[data-bar-photo]");
      lastTapped = holder
        ? { barId: holder.getAttribute("data-bar-photo"), element: holder }
        : null;
    },
    { capture: true, passive: true }
  );
}

function isVisible(element) {
  if (!element?.isConnected) return false;
  const rect = element.getBoundingClientRect();
  return rect.width > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
}

function findBarPhoto(barId) {
  if (lastTapped?.barId === barId && isVisible(lastTapped.element)) {
    return lastTapped.element;
  }
  const candidates = document.querySelectorAll(`[data-bar-photo="${CSS.escape(barId)}"]`);
  return [...candidates].find(isVisible) ?? null;
}

function tagCardImage(barId) {
  const image = findBarPhoto(barId);

  if (image) {
    image.style.viewTransitionName = SHARED_NAME;
  }

  return image;
}

// `update` troca a rota (setRoute). `previous` e `next` são as rotas de src/App.jsx.
export function transitionRoute(update, previous, next) {
  const goingToBar = LIST_ROUTES.has(previous.name) && next.name === "bar";
  const comingBack = previous.name === "bar" && LIST_ROUTES.has(next.name);

  if (!canAnimate() || (!goingToBar && !comingBack)) {
    update();
    return;
  }

  const root = document.documentElement;
  let taggedImage = goingToBar ? tagCardImage(next.barId) : null;

  root.classList.add("vt-running");

  const transition = document.startViewTransition(() => {
    if (taggedImage) {
      taggedImage.style.viewTransitionName = "";
    }

    flushSync(update);

    if (comingBack) {
      taggedImage = tagCardImage(previous.barId);
    }
  });

  // Uma transição pulada (aba em segundo plano, troca rápida) não é erro.
  transition.ready.catch(() => {});
  transition.finished.catch(() => {}).finally(() => {
    if (taggedImage) {
      taggedImage.style.viewTransitionName = "";
    }

    root.classList.remove("vt-running");
  });
}
