// Instalar o Bora Bar no celular (PWA).
// - Guarda o evento "beforeinstallprompt" do Android/Chrome para o botão "Instalar"
//   funcionar com um toque (o evento chega cedo, por isso o ouvinte é ligado em main.jsx).
// - Diz em que aparelho/navegador a pessoa está (iPhone, Android, app do Instagram...).
// - Conta as visitas e lembra quando o aviso foi fechado (só no aparelho, em localStorage).

const VISITS_KEY = "bora-bar-install-visits";
const DISMISSED_KEY = "bora-bar-install-dismissed-at";
const INSTALLED_KEY = "bora-bar-installed";
const SESSION_KEY = "bora-bar-install-visit-counted";

// O aviso aparece a partir da 2ª visita e, se fechado, volta só depois de 14 dias.
export const MIN_VISITS = 2;
const SNOOZE_MS = 14 * 24 * 60 * 60 * 1000;

let deferredPrompt = null;
const listeners = new Set();

function notify() {
  listeners.forEach((listener) => listener());
}

function readStorage(storage, key) {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(storage, key, value) {
  try {
    storage.setItem(key, value);
  } catch {
    // Armazenamento bloqueado: o aviso só não lembra da escolha.
  }
}

// Chamado uma vez em main.jsx.
export function setupInstall() {
  if (typeof window === "undefined") return;

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event;
    notify();
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    writeStorage(localStorage, INSTALLED_KEY, "1");
    notify();
  });

  countVisit();

  if ("serviceWorker" in navigator && import.meta.env.PROD) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    });
  }
}

// Uma visita = uma sessão do navegador (não conta cada recarga).
function countVisit() {
  if (readStorage(sessionStorage, SESSION_KEY)) return;
  writeStorage(sessionStorage, SESSION_KEY, "1");
  const visits = Number(readStorage(localStorage, VISITS_KEY)) || 0;
  writeStorage(localStorage, VISITS_KEY, String(visits + 1));
}

export function subscribeInstall(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function canPromptInstall() {
  return Boolean(deferredPrompt);
}

// Abre a janela "Instalar app" do Android. Devolve true se a pessoa aceitou.
export async function promptInstall() {
  if (!deferredPrompt) return false;
  const event = deferredPrompt;
  deferredPrompt = null;
  notify();
  try {
    await event.prompt();
    const choice = await event.userChoice;
    if (choice?.outcome === "accepted") {
      writeStorage(localStorage, INSTALLED_KEY, "1");
      return true;
    }
  } catch {
    // Alguns navegadores recusam abrir duas vezes; a pessoa vê os passos manuais.
  }
  return false;
}

// Já está aberto como app (pela tela de início)?
export function isRunningInstalled() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.matchMedia?.("(display-mode: fullscreen)").matches ||
    window.navigator.standalone === true
  );
}

// "ios" | "android" | "desktop"
export function getInstallPlatform() {
  if (typeof navigator === "undefined") return "desktop";
  const ua = navigator.userAgent || "";
  const isIos =
    /iPhone|iPad|iPod/i.test(ua) ||
    (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  if (isIos) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "desktop";
}

// Navegador de dentro do Instagram, Facebook, TikTok... Lá não dá para instalar:
// primeiro é preciso abrir no Safari ou no Chrome.
export function isInAppBrowser() {
  if (typeof navigator === "undefined") return false;
  return /Instagram|FBAN|FBAV|FB_IAB|Line\/|TikTok|musical_ly|Snapchat/i.test(navigator.userAgent || "");
}

// O aviso automático: só no celular, a partir da 2ª visita, nunca para quem já instalou,
// e some por 14 dias depois de fechado.
export function shouldShowInstallBanner() {
  if (isRunningInstalled()) return false;
  if (getInstallPlatform() === "desktop") return false;
  if (readStorage(localStorage, INSTALLED_KEY)) return false;
  const visits = Number(readStorage(localStorage, VISITS_KEY)) || 0;
  if (visits < MIN_VISITS) return false;
  const dismissedAt = Number(readStorage(localStorage, DISMISSED_KEY)) || 0;
  return Date.now() - dismissedAt > SNOOZE_MS;
}

export function dismissInstallBanner() {
  writeStorage(localStorage, DISMISSED_KEY, String(Date.now()));
}
