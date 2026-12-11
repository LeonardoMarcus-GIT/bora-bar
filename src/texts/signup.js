// Textos do cadastro "Tenho um bar" (pages/BarSignupPage.jsx).

export const page = {
  back: "Voltar",
  kicker: "Tenho um bar",
  title: "Cadastre seu bar no Bora Bar",
  copy:
    "Preencha uma vez só. A gente confere os dados e libera o seu painel para você cuidar do cardápio, das promoções e dos shows.",
  loading: "Carregando seu cadastro...",
  unavailable: "O cadastro de bares está indisponível agora. Chame a gente no WhatsApp.",
  talkOnWhatsapp: "Chamar no WhatsApp"
};

export const form = {
  barName: "Nome do bar",
  barNamePlaceholder: "Ex: Bar do Zé",
  contactName: "Seu nome (responsável)",
  phone: "WhatsApp do bar",
  phoneHint: "É o número que os clientes vão chamar.",
  photo: "Foto da fachada ou do salão",
  photoHint: "Foto deitada, bem iluminada. Ela vira a capa da sua página.",
  choosePhoto: "Tirar ou escolher foto",
  changePhoto: "Trocar foto",
  sendingPhoto: "Enviando foto...",
  submit: "Enviar cadastro",
  sending: "Enviando...",
  terms: "Sem custo agora. Você só paga se decidir continuar depois dos 30 dias grátis."
};

export const errors = {
  missing: "Preencha o nome do bar, seu nome, o WhatsApp, o bairro, a cidade e a foto.",
  phone: "Confira o WhatsApp: use DDD + número, como (24) 99999-9999.",
  invalidImageType: "Escolha uma foto JPG, PNG ou WebP.",
  imageTooLarge: "A foto deve ter no máximo 8 MB.",
  imageFailed: "Não foi possível enviar a foto agora. Tente de novo.",
  duplicate: "Você já tem um cadastro em análise. Aguarde a nossa resposta.",
  failed: "Não foi possível enviar agora. Confira sua internet e tente de novo."
};

export const status = {
  pendingKicker: "Cadastro enviado",
  pendingTitle: "Em análise",
  pendingCopy: (barName) =>
    `Recebemos o cadastro do ${barName}. Vamos conferir os dados e falar com você pelo WhatsApp. Quando for aprovado, o painel aparece aqui na sua conta.`,
  notifyButton: "Avisar no WhatsApp",
  notifyMessage: (barName, city) =>
    `Olá! Acabei de cadastrar o ${barName}${city ? ` (${city})` : ""} no Bora Bar e quero ativar minha página.`,
  approvedKicker: "Cadastro aprovado",
  approvedTitle: "Seu bar está no ar",
  approvedCopy: "Sua página já existe. Abra o painel para colocar cardápio, preços, promoções e shows.",
  openDashboard: "Abrir meu painel",
  rejectedKicker: "Cadastro não aprovado",
  rejectedTitle: "Precisamos de um ajuste",
  rejectedCopy: "Veja o motivo abaixo, corrija e envie de novo.",
  rejectedNoReason: "Fale com a gente no WhatsApp para saber o que faltou.",
  sendAgain: "Corrigir e enviar de novo",
  sentAt: (date) => `Enviado em ${date}`
};

export const entry = {
  // Cartão na tela "Administre seu bar" (painel sem bar vinculado).
  title: "Seu bar ainda não está no Bora Bar?",
  copy: "Cadastre em 2 minutos: nome, endereço, WhatsApp, horário e uma foto.",
  button: "Cadastrar meu bar",
  claimTitle: "Seu bar já aparece no Bora Bar?",
  claimCopy: "Peça o acesso para cuidar da página dele."
};
