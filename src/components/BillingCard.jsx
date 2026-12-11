// Cartão da mensalidade no topo da Visão geral do painel do dono.
// Mostra o teste grátis ("Faltam 12 dias"), o botão de assinar e, depois,
// se a mensalidade está em dia ou atrasada (com o link para pagar).
import { AlertTriangle, CalendarClock, CheckCircle2, CreditCard, ExternalLink } from "lucide-react";
import { useState } from "react";
import { maskCpfCnpj, startSubscription } from "../services/billingService.js";
import { owner as t } from "../texts/billing.js";

const TRIAL_DAYS = 30;

export default function BillingCard({ subscription, barName, onChanged }) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [documentValue, setDocumentValue] = useState("");
  const [name, setName] = useState(barName ?? "");
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState({ text: "", isError: false });

  if (!subscription || subscription.status === "courtesy") return null;

  const sub = subscription;
  const firstChargeDate = sub.isInTrial ? sub.trialEndsAt : new Date();

  async function handleSubmit(event) {
    event.preventDefault();
    setIsBusy(true);
    setMessage({ text: "", isError: false });

    try {
      const result = await startSubscription(sub.barId, { cpfCnpj: documentValue, name });
      // Teste já acabou: a cobrança vence hoje, então já leva para pagar.
      if (!sub.isInTrial && result.invoiceUrl) {
        window.location.assign(result.invoiceUrl);
        return;
      }
      setIsFormOpen(false);
      setMessage({ text: t.done, isError: false });
      onChanged?.();
    } catch (error) {
      setMessage({ text: t.errors[error.message] ?? t.errors.asaas_failed, isError: true });
    } finally {
      setIsBusy(false);
    }
  }

  const form = (
    <form className="bill-form" onSubmit={handleSubmit}>
      <strong>{t.formTitle}</strong>
      <label>
        <span>{t.documentLabel}</span>
        <input
          inputMode="numeric"
          autoComplete="off"
          placeholder="000.000.000-00"
          value={documentValue}
          onChange={(event) => setDocumentValue(maskCpfCnpj(event.target.value))}
          required
        />
        <small>{t.documentHint}</small>
      </label>
      <label>
        <span>{t.nameLabel}</span>
        <input value={name} onChange={(event) => setName(event.target.value)} required maxLength={100} />
      </label>
      <div className="bill-actions">
        <button className="secondary-action" type="button" onClick={() => setIsFormOpen(false)}>
          {t.cancel}
        </button>
        <button className="primary-action" type="submit" disabled={isBusy}>
          {isBusy ? t.continuing : t.continue}
        </button>
      </div>
    </form>
  );

  const subscribeButton = (label) =>
    isFormOpen ? (
      form
    ) : (
      <button className="primary-action bill-cta" type="button" onClick={() => setIsFormOpen(true)}>
        <CreditCard size={18} aria-hidden="true" /> {label}
      </button>
    );

  const invoiceLink = (label, isPrimary = false) =>
    sub.invoiceUrl ? (
      <a
        className={`${isPrimary ? "primary-action" : "secondary-action"} bill-cta`}
        href={sub.invoiceUrl}
        target="_blank"
        rel="noreferrer"
      >
        {label} <ExternalLink size={15} aria-hidden="true" />
      </a>
    ) : null;

  let tone = "";
  let icon = CalendarClock;
  let kicker;
  let title;
  let copy;
  let body = null;
  let progress = null;

  if (sub.status === "overdue") {
    const hidden = sub.isHiddenByBilling;
    tone = "is-alert";
    icon = AlertTriangle;
    kicker = t.overdueKicker;
    title = hidden ? t.hiddenTitle : t.overdueTitle(sub.payUntil);
    copy = hidden ? t.hiddenCopy : t.overdueCopy;
    body = (
      <>
        {invoiceLink(t.payNow, true)}
        <small className="bill-note">{t.paidHint}</small>
      </>
    );
  } else if (sub.status === "expired") {
    tone = "is-alert";
    icon = AlertTriangle;
    kicker = t.expiredKicker;
    // Só diz "saiu do guia" se a cobrança tirou o bar de lá.
    title = sub.isHiddenByBilling ? t.expiredTitle : t.expiredTitleNotListed;
    copy = sub.isHiddenByBilling ? t.expiredCopy(sub.price) : t.expiredCopyNotListed(sub.price);
    body = subscribeButton(t.subscribe(sub.price));
  } else if (sub.status === "active" && sub.isCanceled) {
    kicker = t.canceledKicker;
    title = t.canceledTitle(sub.nextDueDate);
    copy = t.canceledCopy;
    body = subscribeButton(t.subscribeAgain);
  } else if (sub.status === "active" && sub.isInTrial && !sub.lastPaidAt) {
    tone = "is-ok";
    icon = CheckCircle2;
    kicker = t.subscribedKicker;
    title = t.subscribedTitle(sub.trialEndsAt);
    copy = t.subscribedCopy(sub.price, sub.nextDueDate ?? sub.trialEndsAt);
    body = invoiceLink(t.seeInvoice);
  } else if (sub.status === "active") {
    tone = "is-ok";
    icon = CheckCircle2;
    kicker = t.activeKicker;
    title = t.activeTitle(sub.nextDueDate);
    copy = t.activeCopy(sub.price);
    body = invoiceLink(t.seeInvoice);
  } else {
    // Teste grátis, ainda sem assinatura.
    kicker = t.trialKicker;
    title = t.trialTitle(sub.trialDaysLeft);
    copy = t.trialCopy(sub.price);
    const used = Math.min(TRIAL_DAYS, Math.max(0, TRIAL_DAYS - sub.trialDaysLeft));
    progress = (
      <span className="bill-progress" aria-hidden="true">
        <i style={{ width: `${(used / TRIAL_DAYS) * 100}%` }} />
      </span>
    );
    body = (
      <>
        {subscribeButton(t.subscribe(sub.price))}
        {!isFormOpen && <small className="bill-note">{t.keepFreeDays(firstChargeDate)}</small>}
      </>
    );
  }

  const Icon = icon;

  return (
    <section className={`pnl-card bill-card ${tone}`} aria-live="polite">
      <p className="bill-kicker">
        <Icon size={15} aria-hidden="true" /> {kicker}
      </p>
      <h2 className="bill-title">{title}</h2>
      {progress}
      <p className="bill-copy">{copy}</p>
      {body}
      {message.text && (
        <p className={`bill-message ${message.isError ? "is-error" : ""}`} role="status">
          {message.text}
        </p>
      )}
    </section>
  );
}
