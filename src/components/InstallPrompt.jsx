import { Download, X } from "lucide-react";
import { useEffect, useState } from "react";
import iconUrl from "../assets/bora-bar-icon.png";
import InstallGuide, { useCanPromptInstall } from "./InstallGuide.jsx";
import {
  dismissInstallBanner,
  promptInstall,
  shouldShowInstallBanner
} from "../utils/install.js";
import { installBanner as t } from "../texts/install.js";

// Aviso "Instale o Bora Bar no seu celular", em cima da barra de baixo da tela inicial.
// Regras em utils/install.js: só no celular, a partir da 2ª visita, nunca para quem
// já instalou e some por 14 dias ao fechar. Aparece alguns segundos depois de abrir,
// para não cobrir a primeira olhada nos bares.
const SHOW_DELAY_MS = 6000;

export default function InstallPrompt() {
  const [isVisible, setIsVisible] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const canPrompt = useCanPromptInstall();

  useEffect(() => {
    if (!shouldShowInstallBanner()) return undefined;
    const timerId = window.setTimeout(() => {
      if (shouldShowInstallBanner()) setIsVisible(true);
    }, SHOW_DELAY_MS);
    return () => window.clearTimeout(timerId);
  }, []);

  function close() {
    dismissInstallBanner();
    setIsVisible(false);
  }

  async function handleMain() {
    if (canPrompt) {
      await promptInstall();
      // Aceitou ou recusou na janela do Android: o aviso não precisa voltar agora.
      close();
      return;
    }
    setIsGuideOpen(true);
  }

  function closeGuide() {
    setIsGuideOpen(false);
    close();
  }

  if (!isVisible && !isGuideOpen) return null;

  return (
    <>
      {isVisible && !isGuideOpen && (
        <aside className="install-banner" aria-label={t.title}>
          <img src={iconUrl} alt="" aria-hidden="true" />
          <div className="install-banner-text">
            <strong>{t.title}</strong>
            <small>{t.copy}</small>
            <div className="install-banner-actions">
              <button className="install-banner-main" type="button" onClick={handleMain}>
                {canPrompt && <Download size={16} aria-hidden="true" />}
                {canPrompt ? t.install : t.howTo}
              </button>
              <button className="install-banner-later" type="button" onClick={close}>
                {t.later}
              </button>
            </div>
          </div>
          <button className="install-banner-close" type="button" onClick={close} aria-label={t.close}>
            <X size={18} aria-hidden="true" />
          </button>
        </aside>
      )}
      {isGuideOpen && <InstallGuide onClose={closeGuide} />}
    </>
  );
}
