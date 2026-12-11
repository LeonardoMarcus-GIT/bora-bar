// Textos da mensalidade: cartão no painel do dono (components/BillingCard.jsx)
// e aba Financeiro do admin (pages/AdminPage.jsx).
import { formatDay, formatMoney } from "../services/billingService.js";

const days = (n) => (n === 1 ? "1 dia" : `${n} dias`);

export const owner = {
  trialKicker: "Teste grátis",
  trialTitle: (n) => (n <= 0 ? "Último dia grátis" : `Faltam ${days(n)}`),
  trialCopy: (price) =>
    `Depois, ${formatMoney(price)} por mês para o seu bar continuar no Bora Bar. Pix, boleto ou cartão, sem fidelidade.`,
  subscribe: (price) => `Assinar ${formatMoney(price)}/mês`,
  keepFreeDays: (date) => `Assinando agora você não perde os dias grátis: a 1ª cobrança é só em ${formatDay(date)}.`,

  subscribedKicker: "Assinatura feita",
  subscribedTitle: (date) => `Grátis até ${formatDay(date)}`,
  subscribedCopy: (price, date) =>
    `A 1ª cobrança de ${formatMoney(price)} vence em ${formatDay(date)}. O link chega no seu e-mail e fica aqui no painel.`,

  activeKicker: "Mensalidade em dia",
  activeTitle: (date) => (date ? `Próxima cobrança ${formatDay(date)}` : "Tudo certo"),
  activeCopy: (price) => `${formatMoney(price)} por mês. Pague por Pix, boleto ou cartão.`,
  seeInvoice: "Ver fatura",
  payEarly: "Pagar agora",

  canceledKicker: "Assinatura cancelada",
  canceledTitle: (date) => (date ? `No guia até ${formatDay(date)}` : "Assinatura cancelada"),
  canceledCopy: "Para continuar no guia depois disso, assine de novo.",
  subscribeAgain: "Assinar de novo",

  overdueKicker: "Mensalidade atrasada",
  overdueTitle: (date) => `Pague até ${formatDay(date)}`,
  overdueCopy: "Depois disso o bar sai do ar para os clientes: some do guia e a página dele não abre, até o pagamento cair.",
  hiddenTitle: "Seu bar está fora do ar",
  hiddenCopy: "Para os clientes, ele sumiu do guia e a página não abre. Pague a mensalidade e tudo volta sozinho em poucos minutos.",
  payNow: "Pagar agora",

  expiredKicker: "Teste grátis encerrado",
  expiredTitle: "Seu bar está fora do ar",
  expiredTitleNotListed: "O teste grátis acabou",
  expiredCopyNotListed: (price) =>
    `Assine por ${formatMoney(price)}/mês para continuar no Bora Bar. Pix, boleto ou cartão, sem fidelidade.`,
  expiredCopy: (price) =>
    `Para os clientes, ele sumiu do guia e a página não abre. Assine por ${formatMoney(price)}/mês e tudo volta assim que o pagamento cair.`,

  formTitle: "Dados para a cobrança",
  documentLabel: "CPF ou CNPJ do responsável",
  documentHint: "Vai no recibo e na nota fiscal. A cobrança é feita pelo Asaas, com segurança.",
  nameLabel: "Nome ou razão social",
  continue: "Continuar",
  continuing: "Criando assinatura...",
  cancel: "Cancelar",
  paidHint: "Pagou agora? Pode levar alguns minutos para aparecer aqui.",

  done: "Pronto! Até lá você não paga nada.",
  errors: {
    invalid_document: "Confira o CPF ou CNPJ: algum número não bate.",
    billing_not_configured: "A cobrança ainda não está ligada. Fale com o Bora Bar pelo WhatsApp.",
    courtesy: "Seu bar está como cortesia: não precisa pagar agora.",
    login_required: "Sua sessão expirou. Entre de novo e tente outra vez.",
    not_allowed: "Só o dono do bar pode assinar.",
    network: "Sem conexão agora. Tente de novo em instantes.",
    asaas_failed: "Não foi possível criar a assinatura agora. Tente de novo em instantes."
  }
};

export const admin = {
  tab: "Financeiro",
  title: "Mensalidades",
  received: (month) => `Recebido em ${month}`,
  payments: (n) => (n === 1 ? "1 pagamento" : `${n} pagamentos`),
  expected: "Previsto por mês",
  expectedHint: "Assinaturas em dia + atrasadas",
  counts: {
    overdue: "Atrasados",
    trial: "Em teste",
    active: "Em dia",
    expired: "Vencidos",
    courtesy: "Cortesia"
  },
  pill: {
    overdue: "Atrasado",
    trial: "Teste",
    active: "Em dia",
    expired: "Vencido",
    courtesy: "Cortesia"
  },
  detail: {
    trial: (n, subscribed) => `${n <= 0 ? "Último dia grátis" : `Faltam ${days(n)}`}${subscribed ? " · já assinou" : " · ainda não assinou"}`,
    subscribedInTrial: (date) => `Já assinou · grátis até ${formatDay(date)}`,
    active: (date, canceled) => (canceled ? `Cancelou · no guia até ${formatDay(date)}` : date ? `Próxima cobrança ${formatDay(date)}` : "Em dia"),
    overdue: (n, hidden) => (hidden ? `Atrasado há ${days(n)} · fora do ar` : `Atrasado há ${days(n)}`),
    expired: "Teste acabou sem assinar · fora do ar",
    courtesy: "Não paga"
  },
  charge: "Cobrar no WhatsApp",
  chargeMessage: (bar, price, url) =>
    `Olá! Aqui é do Bora Bar. A mensalidade do ${bar} (${formatMoney(price)}) está em aberto.${url ? ` Dá para pagar por Pix, boleto ou cartão neste link: ${url}` : ""} Qualquer dúvida, estou por aqui.`,
  actions: "Ações",
  setCourtesy: "Dar cortesia",
  setTrial: "Dar 30 dias grátis",
  setCharge: "Voltar a cobrar",
  saved: (name) => `${name} atualizado.`,
  empty: "Nenhum bar ainda.",
  notReady: "A cobrança ainda não foi ligada no banco (falta aplicar supabase/billing-migration.sql).",
  sandboxNote: "Pagamentos e notas ficam no painel do Asaas."
};
