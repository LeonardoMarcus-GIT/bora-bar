// Textos da página do bar (pages/BarDetails.jsx) e das avaliações (components/Reviews.jsx).

export const barDetails = {
  back: "Voltar",
  remove: "Remover",
  favorite: "Favoritar",
  removeFromFavorites: "Remover dos favoritos",
  isFavorite: "Favorito",
  heroAlt: (name) => `Ambiente do ${name}`,
  distanceUnavailable: "Distância indisponível",
  actionsAria: "Ações do estabelecimento",
  soon: "Em breve",
  whatsapp: "WhatsApp",
  whatsappOrders: "Peça por aqui",
  whatsappQuestions: "Tire suas dúvidas",
  call: "Ligar",
  howToGet: "Como chegar",
  googleMaps: "Google Maps",
  openWaze: "Abrir no Waze",
  startRoute: "Iniciar rota",
  aboutTitle: "Sobre o lugar",
  address: "Endereço",
  hours: "Funcionamento",
  contact: "Contato",
  quickKicker: "Antes de sair",
  quickTitle: "Resumo rápido",
  distance: "Distância",
  calculating: "Calculando...",
  locationBlocked: "Localização bloqueada",
  seeDistance: "Ver distância",
  unavailable: "Indisponível",
  statusLabel: "Status",
  closingSoon: "Fechando em breve",
  openNow: "Aberto agora",
  closedNow: "Fechado no momento",
  priceRange: "Faixa de preço",
  menuKicker: "Confira antes de sair",
  menuTitle: "Cardápio",
  itemCount: (count) => `${count} ${count === 1 ? "item" : "itens"}`,
  eventsTitle: "Próximos eventos",
  entry: "Entrada:",
  share: "Compartilhar",
  shareBar: (name) => `Compartilhar ${name}`,
  shareItem: (name) => `Compartilhar ${name}`,
  endsIn: (time) => `Acaba em ${time}`
};

// Mensagem de compartilhar (utils/share.js).
export const share = {
  barText: (name) => `Bora no ${name}?`,
  barTextPromo: (name, promotion) => `Bora no ${name}? ${promotion}`,
  itemText: (name, item, price) => `Bora no ${name}? ${item} a ${price}`,
  itemTextNoPrice: (name, item) => `Bora no ${name}? Tem ${item}`
};

export const reviews = {
  anonymous: "sua conta",
  sendFailed: "Não foi possível enviar agora. Tente novamente em instantes.",
  removeFailed: "Não foi possível remover agora. Tente novamente em instantes.",
  kicker: "Opinião da galera",
  title: "Avaliações",
  noRatings: "Sem notas",
  reviewingAs: "Avaliando como:",
  rating: "Nota",
  stars: (value) => `${value} estrela${value > 1 ? "s" : ""}`,
  comment: "Comentário",
  commentPlaceholder: "O que você achou do bar?",
  sending: "Enviando...",
  send: "Enviar avaliação",
  loginTitle: "Entre para deixar sua avaliação",
  loginCopy:
    "As opiniões ficam visíveis para todo mundo, mas só quem tem conta consegue comentar e dar nota.",
  loginButton: "Entrar para avaliar",
  removeReviewOf: (author) => `Remover avaliação de ${author}`,
  removeReview: "Remover avaliação",
  outOfFive: (rating) => `${rating} de 5`,
  empty: "Ainda não há avaliações para este bar."
};
