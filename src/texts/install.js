// Textos de "instalar o Bora Bar no celular": aviso na tela inicial
// (components/InstallPrompt.jsx) e passo a passo (components/InstallGuide.jsx),
// que também abre pelo Perfil ("Como instalar").

export const installBanner = {
  title: "Instale o Bora Bar no seu celular",
  copy: "Abre direto da tela de início.",
  install: "Instalar",
  howTo: "Ver como",
  later: "Agora não",
  close: "Fechar aviso"
};

export const installGuide = {
  kicker: "Como instalar",
  title: "Bora Bar no celular",
  copy: "Leva menos de um minuto e não ocupa espaço como um app de loja.",
  close: "Fechar",
  tabsLabel: "Escolha o seu celular",
  tabs: { ios: "iPhone", android: "Android" },
  oneTapTitle: "Seu celular instala em um toque",
  oneTap: "Instalar agora",
  orManual: "Ou faça pelo menu:",
  installedTitle: "Tudo certo!",
  installedCopy: "O Bora Bar já está instalado. Procure o ícone na tela de início.",
  done: "Entendi",
  inAppTitle: "Antes, abra no navegador",
  inAppCopy:
    "Você está no navegador de dentro de outro app (Instagram, Facebook...). Toque em ••• no canto de cima e escolha \"Abrir no navegador\". Depois siga os passos abaixo.",
  steps: {
    ios: [
      {
        title: "Toque em Compartilhar",
        copy: "O quadrado com a seta, na barra do Safari (às vezes fica dentro do •••)."
      },
      {
        title: "Toque em \"Adicionar à Tela de Início\"",
        copy: "Se não aparecer, role a lista para baixo."
      },
      {
        title: "Toque em \"Adicionar\"",
        copy: "Pronto: o Bora Bar fica junto dos seus apps."
      }
    ],
    android: [
      {
        title: "Toque nos 3 pontinhos",
        copy: "No canto de cima do Chrome."
      },
      {
        title: "Toque em \"Instalar app\"",
        copy: "Em alguns celulares aparece \"Adicionar à tela inicial\"."
      },
      {
        title: "Toque em \"Instalar\"",
        copy: "Pronto: o Bora Bar fica junto dos seus apps."
      }
    ]
  },
  // Palavras que aparecem nos desenhos dos passos.
  mock: {
    copyLink: "Copiar",
    addToHome: "Adicionar à Tela de Início",
    cancel: "Cancelar",
    add: "Adicionar",
    appName: "Bora Bar",
    newTab: "Nova guia",
    installApp: "Instalar app",
    installQuestion: "Instalar app?",
    install: "Instalar",
    address: "bora-bar-three.vercel.app"
  }
};

export const installEntry = {
  title: "Como instalar",
  copy: "Deixe o Bora Bar na tela de início do celular"
};
