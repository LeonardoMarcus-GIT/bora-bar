// Mensalidade do bar (tabelas bar_subscriptions e bar_payments). O navegador só
// lê; quem cria a assinatura no Asaas é a função /api/billing-subscribe e quem
// atualiza os pagamentos é o webhook /api/asaas-webhook.
import { isSupabaseConfigured, supabase } from "./supabaseClient.js";
import { isMissingTableError } from "./signupService.js";

export const GRACE_DAYS = 5; // igual a grace_days em refresh_bar_billing()
const PAID = new Set(["RECEIVED", "CONFIRMED", "RECEIVED_IN_CASH"]);

// "2026-12-31" -> data local (sem pular um dia por causa do fuso).
export function parseDay(value) {
  if (!value) return null;
  const [year, month, day] = String(value).slice(0, 10).split("-").map(Number);
  return new Date(year, month - 1, day);
}

function startOfToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function daysUntil(date) {
  if (!date) return 0;
  const target = new Date(date);
  const day = new Date(target.getFullYear(), target.getMonth(), target.getDate());
  return Math.round((day - startOfToday()) / 86400000);
}

export function mapSubscription(row) {
  if (!row) return null;
  const trialEndsAt = row.trial_ends_at ? new Date(row.trial_ends_at) : null;
  const overdueSince = parseDay(row.overdue_since);
  const payUntil = overdueSince ? new Date(overdueSince.getTime() + GRACE_DAYS * 86400000) : null;

  return {
    barId: row.bar_id,
    status: row.status,
    price: Number(row.monthly_price ?? 99.9),
    trialEndsAt,
    trialDaysLeft: trialEndsAt ? Math.max(0, daysUntil(trialEndsAt)) : 0,
    isInTrial: Boolean(trialEndsAt && trialEndsAt > new Date()),
    hasSubscription: Boolean(row.asaas_subscription_id),
    isCanceled: Boolean(row.asaas_subscription_id) && (row.asaas_subscription_status ?? "ACTIVE") !== "ACTIVE",
    nextDueDate: parseDay(row.next_due_date),
    invoiceUrl: row.current_invoice_url ?? "",
    overdueSince,
    overdueDays: overdueSince ? Math.max(0, -daysUntil(overdueSince)) : 0,
    payUntil,
    lastPaidAt: parseDay(row.last_paid_at),
    // Pausado: para o público o bar some do guia e a página /r/ não abre.
    isHiddenByBilling: Boolean(row.bars?.billing_paused)
  };
}

// null = cobrança ainda não ligada no banco (o painel segue sem o cartão).
export async function fetchBarSubscription(barId) {
  if (!isSupabaseConfigured || !barId) return null;
  const { data, error } = await supabase
    .from("bar_subscriptions")
    .select("*, bars(billing_paused)")
    .eq("bar_id", barId)
    .maybeSingle();

  if (error) {
    if (!isMissingTableError(error)) console.warn("Não foi possível ler a mensalidade.", error);
    return null;
  }
  return mapSubscription(data);
}

// Cria a assinatura (ou devolve a que já existe). Erros: login_required,
// not_allowed, invalid_document, courtesy, billing_not_configured, asaas_failed.
export async function startSubscription(barId, { cpfCnpj, name }) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  let response;

  try {
    response = await fetch("/api/billing-subscribe", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify({ barId, cpfCnpj, name })
    });
  } catch {
    throw new Error("network");
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || "asaas_failed");
  return payload;
}

// Painel admin, aba Financeiro.
export async function fetchBillingOverview() {
  const now = new Date();
  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
  const [subsResult, paymentsResult] = await Promise.all([
    supabase
      .from("bar_subscriptions")
      .select("*, bars(name, image_url, phone, is_listed, billing_paused)"),
    supabase
      .from("bar_payments")
      .select("id, bar_id, value, net_value, status, paid_at")
      .gte("paid_at", monthStart)
  ]);

  for (const result of [subsResult, paymentsResult]) {
    if (result.error) {
      if (isMissingTableError(result.error)) return null;
      throw result.error;
    }
  }

  const paidThisMonth = (paymentsResult.data ?? []).filter((payment) => PAID.has(payment.status));
  const bars = (subsResult.data ?? []).map((row) => ({
    ...mapSubscription(row),
    name: row.bars?.name ?? row.bar_id,
    image: row.bars?.image_url ?? "",
    phone: row.bars?.phone ?? "",
    isListed: row.bars?.is_listed ?? false
  }));

  return {
    bars,
    receivedThisMonth: paidThisMonth.reduce((sum, payment) => sum + Number(payment.value ?? 0), 0),
    paymentsThisMonth: paidThisMonth.length,
    expectedMonthly: bars
      .filter((bar) => bar.status === "active" || bar.status === "overdue")
      .reduce((sum, bar) => sum + bar.price, 0)
  };
}

// action: "courtesy" | "trial" | "charge" (ver admin_set_bar_billing no banco).
export async function adminSetBilling(barId, action) {
  const { data, error } = await supabase.rpc("admin_set_bar_billing", {
    target_bar_id: barId,
    action
  });
  if (error) throw error;
  return data;
}

export function formatMoney(value) {
  return Number(value ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function formatDay(date) {
  if (!date) return "";
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

// 529.982.247-25 / 11.222.333/0001-81 enquanto digita.
export function maskCpfCnpj(value) {
  const digits = String(value ?? "").replace(/\D/g, "").slice(0, 14);
  if (digits.length <= 11) {
    return digits
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  }
  return digits
    .replace(/(\d{2})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1/$2")
    .replace(/(\d{4})(\d{1,2})$/, "$1-$2");
}
