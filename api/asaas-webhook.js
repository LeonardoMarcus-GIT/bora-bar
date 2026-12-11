// POST /api/asaas-webhook — o Asaas avisa aqui cada mudança de cobrança e de
// assinatura. Confere a senha (cabeçalho asaas-access-token = ASAAS_WEBHOOK_TOKEN),
// grava a cobrança em bar_payments e recalcula a situação do bar (em dia,
// atrasado, fora do guia). Responde 200 mesmo para eventos que não usa: se o
// Asaas receber erro muitas vezes seguidas, ele pausa a fila de avisos.
import { readBody, sendJson, serviceClient } from "./_billing.js";

export default async function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    sendJson(response, 405, { error: "method_not_allowed" });
    return;
  }

  const expectedToken = process.env.ASAAS_WEBHOOK_TOKEN;
  const db = serviceClient();

  if (!expectedToken || !db) {
    sendJson(response, 503, { error: "billing_not_configured" });
    return;
  }

  if (request.headers["asaas-access-token"] !== expectedToken) {
    sendJson(response, 401, { error: "invalid_token" });
    return;
  }

  const body = readBody(request);
  const event = String(body.event ?? "");

  try {
    if (event.startsWith("PAYMENT_") && body.payment?.id) {
      const payment = { ...body.payment };
      if (event === "PAYMENT_DELETED") payment.deleted = true;

      const { data: barId, error } = await db.rpc("record_asaas_payment", { payment });
      if (error) throw error;
      sendJson(response, 200, { ok: true, barId: barId ?? null });
      return;
    }

    if (event.startsWith("SUBSCRIPTION_") && body.subscription?.id) {
      const subscription = body.subscription;
      const isOff = event === "SUBSCRIPTION_DELETED" || event === "SUBSCRIPTION_INACTIVATED" ||
        subscription.deleted === true || (subscription.status && subscription.status !== "ACTIVE");

      const { data: rows, error } = await db
        .from("bar_subscriptions")
        .update({
          asaas_subscription_status: isOff ? "INACTIVE" : "ACTIVE",
          ...(subscription.nextDueDate ? { next_due_date: subscription.nextDueDate } : {})
        })
        .eq("asaas_subscription_id", subscription.id)
        .select("bar_id");
      if (error) throw error;

      for (const row of rows ?? []) {
        const { error: refreshError } = await db.rpc("refresh_bar_billing", { target_bar_id: row.bar_id });
        if (refreshError) throw refreshError;
      }
      sendJson(response, 200, { ok: true });
      return;
    }

    sendJson(response, 200, { ok: true, ignored: event || "unknown" });
  } catch (error) {
    console.error("Falha ao gravar aviso do Asaas.", event, error);
    sendJson(response, 500, { error: "save_failed" });
  }
}
