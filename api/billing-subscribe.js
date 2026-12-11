// POST /api/billing-subscribe — o dono do bar assina a mensalidade.
// Corpo: { barId, cpfCnpj, name }. Cabeçalho Authorization: Bearer <login do dono>.
// Cria (uma vez) o cliente e a assinatura mensal no Asaas, com a primeira
// cobrança no fim do teste grátis (ou hoje, se o teste já acabou), e devolve o
// link da fatura, onde o dono paga por Pix, boleto ou cartão.
import {
  asaas,
  isValidCpfCnpj,
  onlyDigits,
  readBody,
  sendJson,
  serviceClient,
  todayInBrazil,
  userClient
} from "./_billing.js";

async function savePayments(db, barId, subscriptionId) {
  const list = await asaas(`/subscriptions/${encodeURIComponent(subscriptionId)}/payments`);
  for (const payment of list?.data ?? []) {
    const { error } = await db.rpc("record_asaas_payment", {
      payment: { ...payment, subscription: payment.subscription ?? subscriptionId, externalReference: barId }
    });
    if (error) throw error;
  }
}

export default async function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    sendJson(response, 405, { error: "method_not_allowed" });
    return;
  }

  const authHeader = request.headers.authorization;
  const asUser = userClient(authHeader);
  const db = serviceClient();

  if (!db || !process.env.ASAAS_API_KEY) {
    sendJson(response, 503, { error: "billing_not_configured" });
    return;
  }

  if (!asUser) {
    sendJson(response, 401, { error: "login_required" });
    return;
  }

  const { barId, cpfCnpj, name } = readBody(request);
  const {
    data: { user },
    error: userError
  } = await asUser.auth.getUser();

  if (userError || !user || !barId) {
    sendJson(response, 401, { error: "login_required" });
    return;
  }

  try {
    // Lido com o login do dono: as regras do banco só mostram a linha para quem
    // administra o bar (ou para o admin do Bora Bar).
    const { data: allowed } = await asUser
      .from("bar_subscriptions")
      .select("bar_id")
      .eq("bar_id", barId)
      .maybeSingle();

    if (!allowed) {
      sendJson(response, 403, { error: "not_allowed" });
      return;
    }

    const { data: sub, error: subError } = await db
      .from("bar_subscriptions")
      .select("*")
      .eq("bar_id", barId)
      .single();
    if (subError) throw subError;

    if (sub.status === "courtesy") {
      sendJson(response, 400, { error: "courtesy" });
      return;
    }

    if (sub.asaas_subscription_id && (sub.asaas_subscription_status ?? "ACTIVE") === "ACTIVE") {
      await savePayments(db, barId, sub.asaas_subscription_id);
      const { data: fresh } = await db.from("bar_subscriptions").select("*").eq("bar_id", barId).single();
      sendJson(response, 200, {
        status: fresh.status,
        invoiceUrl: fresh.current_invoice_url,
        nextDueDate: fresh.next_due_date
      });
      return;
    }

    if (!isValidCpfCnpj(cpfCnpj)) {
      sendJson(response, 400, { error: "invalid_document" });
      return;
    }

    const { data: bar, error: barError } = await db
      .from("bars")
      .select("id, name, phone")
      .eq("id", barId)
      .single();
    if (barError) throw barError;

    let customerId = sub.asaas_customer_id;
    if (!customerId) {
      const phone = onlyDigits(bar.phone);
      const customer = await asaas("/customers", {
        method: "POST",
        body: {
          name: String(name || bar.name).trim().slice(0, 100),
          cpfCnpj: onlyDigits(cpfCnpj),
          email: user.email,
          mobilePhone: phone.length === 10 || phone.length === 11 ? phone : undefined,
          externalReference: barId,
          notificationDisabled: false
        }
      });
      customerId = customer.id;
      // Grava já, para não criar outro cliente se algo falhar daqui para frente.
      await db.from("bar_subscriptions").update({ asaas_customer_id: customerId }).eq("bar_id", barId);
    }

    const today = todayInBrazil();
    const trialEnd = todayInBrazil(new Date(sub.trial_ends_at));
    const nextDueDate = trialEnd > today ? trialEnd : today;

    const subscription = await asaas("/subscriptions", {
      method: "POST",
      body: {
        customer: customerId,
        billingType: "UNDEFINED", // o dono escolhe Pix, boleto ou cartão na fatura
        value: Number(sub.monthly_price),
        nextDueDate,
        cycle: "MONTHLY",
        description: `Bora Bar - mensalidade de ${bar.name}`,
        externalReference: barId
      }
    });

    const { error: updateError } = await db
      .from("bar_subscriptions")
      .update({
        asaas_subscription_id: subscription.id,
        asaas_subscription_status: "ACTIVE",
        next_due_date: subscription.nextDueDate ?? nextDueDate
      })
      .eq("bar_id", barId);
    if (updateError) throw updateError;

    await savePayments(db, barId, subscription.id);
    const { data: status } = await db.rpc("refresh_bar_billing", { target_bar_id: barId });
    const { data: fresh } = await db.from("bar_subscriptions").select("*").eq("bar_id", barId).single();

    sendJson(response, 200, {
      status: status ?? fresh?.status,
      invoiceUrl: fresh?.current_invoice_url ?? null,
      nextDueDate: fresh?.next_due_date ?? nextDueDate
    });
  } catch (error) {
    console.error("Falha ao criar a assinatura.", error);
    const invalidDocument = error.asaasErrors?.some((item) => /cpf|cnpj/i.test(item.description ?? ""));
    sendJson(response, invalidDocument ? 400 : 502, {
      error: invalidDocument ? "invalid_document" : "asaas_failed"
    });
  }
}
