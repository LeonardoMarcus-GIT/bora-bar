// Textos da tela principal do app: cabeçalho e busca (AppHeader), filtros e vontades (QuickFilters),
// lista e card de bares (BarList, BarCard), menu de baixo (BottomNav) e selo aberto/fechado (StatusBadge).

export const header = {
  logoAria: "Logo Bora Bar",
  brandName: "Bora Bar",
  kicker: "Escolha o bar antes de sair",
  greeting: (hour) => (hour < 5 ? "Boa madrugada" : hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite"),
  title: "Qual vai ser hoje?",
  promotionsShortcut: "Promoções de hoje",
  searchPlaceholder: "Bar, bairro, comida ou bebida",
  searchAria: "Buscar por bar, bairro, cidade ou por comida e bebida do cardápio",
  menuQueryLabel: (term) => `Onde tem ${term}`,
  // Vem logo depois do número em coral: "5" + " bares com isso no cardápio".
  menuQueryDetail: (count) => (count === 1 ? " bar com isso no cardápio" : " bares com isso no cardápio"),
  menuQueryAction: "Ver",
  priceFrom: "a partir de",
  locationLoading: "Buscando localização",
  locationRefresh: "Atualizar localização",
  locationUseGps: "Usar GPS em vez do endereço salvo",
  locationUse: "Usar minha localização",
  loadingBars: "Carregando bares",
  // Linha de filtros abaixo da busca (QuickFilters).
  quickFiltersAria: "Filtros",
  // Ao tocar na busca vazia: atalhos de vontade (Chopp, Petiscos...).
  cravingsTitle: "Bateu vontade?",
  // Ao tocar na busca vazia: buscas recentes e as mais procuradas.
  recentTitle: "Buscas recentes",
  clearRecent: "Limpar",
  popularTitle: "Mais procurados",
  viewList: "Lista",
  viewMap: "Mapa",
  viewAria: "Ver como lista ou mapa",
  barsFound: (count) => `${count} ${count === 1 ? "bar encontrado" : "bares encontrados"}`
};

export const filters = {
  ariaLabel: "Filtros",
  open: "Aberto agora",
  cheap: "Mais barato",
  near: "Mais próximo",
  promo: "Com promoção",
  // Linha de filtros abaixo da busca (QuickFilters): 3 fixos + botão "Filtros".
  openShort: "Aberto agora",
  promoShort: "Promoção",
  nearShort: "Perto",
  more: "Filtros",
  moreAria: (count) => (count ? `Mais filtros, ${count} ligado${count > 1 ? "s" : ""}` : "Mais filtros"),
  // Gaveta que sobe ao tocar em "Filtros".
  sheetTitle: "Filtros",
  sheetPrice: "Preço",
  sheetCravings: "Bateu vontade de...",
  sheetClear: "Limpar",
  sheetClose: "Fechar",
  sheetShow: (count) => (count === 1 ? "Ver 1 lugar" : `Ver ${count} lugares`)
};

export const barList = {
  ariaLabel: "Lista de bares",
  noFavoritesTitle: "Nenhum favorito ainda",
  noFavoritesCopy: "Toque no coração de um bar para salvar aqui.",
  noBarsTitle: "Nenhum bar encontrado",
  noBarsCopy: "Tente outro bairro, outra comida ou bebida, ou remova algum filtro.",
  noOpenTitle: "Nenhum bar aberto agora",
  noOpenCopy: "Tire o filtro Aberto agora para ver quem abre mais tarde."
};

export const barCard = {
  remove: "Remover",
  favorite: "Favoritar",
  removeFromFavorites: "Remover dos favoritos",
  openDetails: (name) => `Abrir detalhes de ${name}`,
  distanceUnavailable: "Distância indisponível",
  startingAt: "A partir de",
  menuMatchAria: "Tem no cardápio",
  priceFrom: "a partir de",
  newBadge: "Novo",
  endsIn: (time) => `Acaba em ${time}`
};

// "Hoje em <cidade>" (components/TodayStrip.jsx).
export const today = {
  title: (city) => (city ? `Hoje em ${city}` : "Hoje por aqui"),
  show: "Show",
  promotion: "Promoção",
  happeningNow: "Rolando agora",
  at: (time) => `Hoje · ${time}`,
  endsIn: (time) => `Acaba em ${time}`,
  untilLate: "Hoje",
  position: (current, total) => `${current} de ${total}`,
  swipeHint: "Arraste para o lado para ver o próximo"
};

// Mapa com os bares (components/BarMap.jsx).
export const barMap = {
  ariaLabel: "Mapa dos bares",
  loading: "Carregando o mapa",
  noCoordinates: "Nenhum desses bares tem endereço no mapa ainda.",
  missing: (count) => `${count} ${count === 1 ? "bar sem endereço no mapa" : "bares sem endereço no mapa"}`,
  youAreHere: "Você está aqui",
  seeBar: "Ver o bar",
  close: "Fechar"
};

// Stories de "Hoje nos bares" (components/BarStories.jsx).
export const stories = {
  ariaLabel: "Hoje nos bares",
  promotion: "Promoção de hoje",
  event: "Vem aí",
  eventToday: "Hoje tem",
  dialogAria: (name) => `Story de ${name}`,
  close: "Fechar",
  previous: "Anterior",
  next: "Próximo",
  seeBar: "Ver o bar",
  route: "Como chegar",
  seen: "já visto"
};

// Faixa "Perto de você" (components/NearbyStrip.jsx).
export const nearby = {
  title: "Perto de você",
  titleNoLocation: "Em destaque",
  allTitle: "Todos os lugares"
};

// Tela de Promoções com a agenda (pages/PromotionsPage.jsx).
export const promotionsPage = {
  endsIn: (time) => `Acaba em ${time}`,
  kicker: "Hoje e nos próximos dias",
  title: "Promoções e eventos",
  loading: "Carregando promoções",
  promotionsTitle: "Promoções",
  agendaTitle: "Agenda",
  noPromotions: "Nenhuma promoção no ar agora. Volte mais tarde.",
  noEvents: "Nenhum evento marcado nos próximos dias.",
  today: "Hoje",
  tomorrow: "Amanhã",
  weekdays: ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"],
  shortWeekdays: ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"],
  at: (day, hour) => `${day} às ${hour}`
};

export const bottomNav = {
  ariaLabel: "Navegação principal",
  home: "Início",
  search: "Buscar",
  menu: "Cardápio",
  promotions: "Promoções",
  favorites: "Favoritos",
  profile: "Perfil"
};

export const status = {
  open: "Aberto",
  closed: "Fechado"
};

// Textos da tela inicial do app e da busca (App.jsx).
export const home = {
  suggestionType: { bar: "Estabelecimento", item: "No cardápio", city: "Cidade", neighborhood: "Bairro" },
  // Sugestão de comida/bebida na busca: embaixo do nome do item, onde tem.
  itemInBar: (barName, neighborhood) => (neighborhood ? `${barName} · ${neighborhood}` : barName),
  itemInBars: (count) => `Em ${count} bares`,
  barCount: (count) => `${count} ${count === 1 ? "bar" : "bares"}`,
  suggestionInCity: (typeLabel, city) => `${typeLabel} em ${city}`,
  summaryError: "Bares indisponíveis no momento",
  summaryNear: (count) => `${count} ${count === 1 ? "bar perto de você" : "bares perto de você"}`,
  summaryNearAddress: (count) => `${count} ${count === 1 ? "bar perto do seu endereço" : "bares perto do seu endereço"}`,
  summaryFound: (count) => `${count} ${count === 1 ? "bar encontrado" : "bares encontrados"}`,
  loadingBarTitle: "Carregando bar",
  loadingBarCopy: "Estamos buscando as informações desse lugar.",
  vibeShowing: "Mostrando lugares com clima de",
  seeAll: "Ver todos",
  favoritesTitle: "Seus favoritos",
  loadingTitle: "Carregando bares",
  loadingCopy: "Buscando o que está rolando perto de você.",
  errorTitle: "Não conseguimos carregar os bares agora",
  errorCopy: "Pode ser a conexão ou uma instabilidade rápida. Tente de novo em instantes.",
  retry: "Tentar de novo",
  emptyTitle: "Nenhum bar por aqui ainda",
  emptyCopy: "Os primeiros estabelecimentos estão chegando. Volte em breve.",
  vibeEmptyTitle: (label) => `Nenhum lugar com ${label} por perto ainda`,
  vibeEmptyCopy: "Novos estabelecimentos estão chegando. Enquanto isso, veja todos os lugares."
};