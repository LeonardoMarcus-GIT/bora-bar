import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  EllipsisVertical,
  Plus,
  Share,
  SquarePlus,
  X
} from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import iconUrl from "../assets/bora-bar-icon.png";
import {
  canPromptInstall,
  getInstallPlatform,
  isInAppBrowser,
  isRunningInstalled,
  promptInstall,
  subscribeInstall
} from "../utils/install.js";
import { installGuide as t } from "../texts/install.js";

// O Android avisa quando dá para instalar em um toque; o componente se atualiza sozinho.
export function useCanPromptInstall() {
  return useSyncExternalStore(subscribeInstall, canPromptInstall, () => false);
}

// Passo a passo para instalar, em folha que sobe de baixo. Abre pelo aviso da tela
// inicial (InstallPrompt) e pelo Perfil ("Como instalar").
export default function InstallGuide({ onClose }) {
  const detected = getInstallPlatform();
  const [platform, setPlatform] = useState(detected === "android" ? "android" : "ios");
  const [isInstalled, setIsInstalled] = useState(isRunningInstalled);
  const canPrompt = useCanPromptInstall();
  const inApp = isInAppBrowser();

  useEffect(() => {
    function onKey(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  async function handleInstall() {
    const accepted = await promptInstall();
    if (accepted) setIsInstalled(true);
  }

  const steps = t.steps[platform];

  return (
    <div className="install-overlay" role="presentation" onClick={onClose}>
      <section
        className="install-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-sheet-title"
        onClick={(event) => event.stopPropagation()}
      >
        <span className="install-sheet-grip" aria-hidden="true" />
        <button className="install-sheet-close" type="button" onClick={onClose} aria-label={t.close}>
          <X size={20} aria-hidden="true" />
        </button>

        <header className="install-sheet-head">
          <img src={iconUrl} alt="" aria-hidden="true" />
          <div>
            <p className="section-kicker">{t.kicker}</p>
            <h2 id="install-sheet-title">
              {isInstalled ? t.installedTitle : t.title}
            </h2>
          </div>
        </header>

        {isInstalled ? (
          <>
            <p className="install-sheet-copy">{t.installedCopy}</p>
            <button className="primary-action install-sheet-done" type="button" onClick={onClose}>
              {t.done}
            </button>
          </>
        ) : (
          <>
            <p className="install-sheet-copy">{t.copy}</p>

            {canPrompt && (
              <div className="install-one-tap">
                <strong>{t.oneTapTitle}</strong>
                <button className="primary-action" type="button" onClick={handleInstall}>
                  <Download size={18} aria-hidden="true" />
                  {t.oneTap}
                </button>
                <small>{t.orManual}</small>
              </div>
            )}

            {inApp && (
              <div className="install-inapp" role="note">
                <strong>{t.inAppTitle}</strong>
                <p>{t.inAppCopy}</p>
              </div>
            )}

            <div className="install-tabs" role="tablist" aria-label={t.tabsLabel}>
              {["ios", "android"].map((key) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={platform === key}
                  className={platform === key ? "is-active" : ""}
                  onClick={() => setPlatform(key)}
                >
                  {t.tabs[key]}
                </button>
              ))}
            </div>

            <ol className="install-steps">
              {steps.map((step, index) => (
                <li key={step.title}>
                  <span className="install-step-number" aria-hidden="true">
                    {index + 1}
                  </span>
                  <div className="install-step-text">
                    <strong>{step.title}</strong>
                    <small>{step.copy}</small>
                  </div>
                  <StepDrawing platform={platform} index={index} />
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
    </div>
  );
}

// Desenhos simples de cada passo, imitando a tela do celular. O ponto a tocar
// fica em coral, pulsando.
function StepDrawing({ platform, index }) {
  const m = t.mock;

  if (platform === "ios") {
    if (index === 0) {
      return (
        <div className="install-mock install-mock-bar" aria-hidden="true">
          <ChevronLeft size={16} />
          <ChevronRight size={16} />
          <span className="install-tap">
            <Share size={16} />
          </span>
          <BookOpen size={16} />
          <Copy size={16} />
        </div>
      );
    }
    if (index === 1) {
      return (
        <div className="install-mock install-mock-list" aria-hidden="true">
          <span>
            {m.copyLink} <Copy size={13} />
          </span>
          <span className="install-tap-row">
            {m.addToHome} <SquarePlus size={13} />
          </span>
        </div>
      );
    }
    return (
      <div className="install-mock install-mock-confirm" aria-hidden="true">
        <div className="install-mock-top">
          <span>{m.cancel}</span>
          <span className="install-tap-text">{m.add}</span>
        </div>
        <div className="install-mock-app">
          <img src={iconUrl} alt="" />
          <span>{m.appName}</span>
        </div>
      </div>
    );
  }

  if (index === 0) {
    return (
      <div className="install-mock install-mock-bar is-top" aria-hidden="true">
        <span className="install-mock-url">{m.address}</span>
        <span className="install-tap">
          <EllipsisVertical size={16} />
        </span>
      </div>
    );
  }
  if (index === 1) {
    return (
      <div className="install-mock install-mock-list is-icon-first" aria-hidden="true">
        <span>
          <Plus size={13} /> {m.newTab}
        </span>
        <span className="install-tap-row">
          <Download size={13} /> {m.installApp}
        </span>
      </div>
    );
  }
  return (
    <div className="install-mock install-mock-dialog" aria-hidden="true">
      <div className="install-mock-app">
        <img src={iconUrl} alt="" />
        <span>{m.installQuestion}</span>
      </div>
      <div className="install-mock-actions">
        <span>{m.cancel}</span>
        <span className="install-tap-text">{m.install}</span>
      </div>
    </div>
  );
}
