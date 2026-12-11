// Textos do painel admin do Bora Bar (pages/AdminPage.jsx). Só o dono do
// projeto (conta em public.app_admins) vê esta tela.

export const page = {
  back: "Voltar",
  kicker: "Admin do Bora Bar",
  title: "Pedidos e bares",
  loading: "Carregando pedidos...",
  noAccessTitle: "Área restrita",
  noAccessCopy: "Esta tela é só para a administração do Bora Bar.",
  loadFailed: "Não foi possível carregar os pedidos. Tente de novo.",
  retry: "Tentar de novo"
};

export const tabs = {
  requests: "Pedidos",
  bars: "Bares"
};

export const signups = {
  title: "Cadastros novos",
  empty: "Nenhum cadastro esperando. Quando um dono enviar, aparece aqui.",
  responsible: "Responsável",
  whatsapp: "WhatsApp",
  address: "Endereço",
  hours: "Horário",
  sentAgo: (text) => `Enviado ${text}`,
  slugLabel: "Endereço da página",
  slugHint: "Só letras sem acento, números e hífen.",
  approve: "Aprovar e criar o bar",
  approving: "Criando...",
  reject: "Recusar",
  rejectReason: "Motivo (o dono vai ver)",
  rejectPlaceholder: "Ex: a foto não mostra o bar. Envie uma da fachada.",
  confirmReject: "Recusar cadastro",
  cancel: "Cancelar",
  callOwner: "Chamar no WhatsApp",
  approved: (name, id) => `${name} criado. Página: /r/${id}. O dono já pode entrar no painel.`,
  rejected: "Cadastro recusado. O dono vai ver o motivo na conta dele.",
  actionFailed: "Não foi possível concluir. Recarregue e tente de novo.",
  history: "Últimas decisões",
  statusApproved: "Aprovado",
  statusRejected: "Recusado"
};

export const claims = {
  title: "Pedidos de acesso a bar existente",
  copy: "Alguém disse que é dono de um bar que já está no Bora Bar.",
  document: "Documento",
  message: "Mensagem",
  approve: "Aprovar acesso",
  reject: "Recusar",
  approved: "Acesso aprovado. A pessoa já vê o painel do bar.",
  rejected: "Pedido recusado."
};

export const bars = {
  title: "Todos os bares",
  copy: "Ligado = aparece no guia. Desligado = só a página /r/ do bar.",
  listed: "No guia",
  notListed: "Só página",
  noOwner: "Sem dono",
  openPage: "Abrir página",
  listedOn: (name) => `${name} agora aparece no guia.`,
  listedOff: (name) => `${name} saiu do guia (a página /r/ continua no ar).`,
  toggleAria: (name) => `Mostrar ${name} no guia`
};

export const entry = {
  // Botão na tela de perfil, só para o admin.
  title: "Admin do Bora Bar",
  copy: "Aprovar cadastros, escolher quem aparece no guia e ver as mensalidades",
  pending: (count) => (count === 1 ? "1 pedido" : `${count} pedidos`)
};

// "há 5 min", "há 3 h", "há 2 dias".
export function timeAgo(isoDate) {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(isoDate).getTime()) / 60000));
  if (minutes < 1) return "agora";
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.round(hours / 24);
  return days === 1 ? "há 1 dia" : `há ${days} dias`;
}
