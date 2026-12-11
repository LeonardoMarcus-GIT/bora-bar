import {
  ArrowLeft,
  Check,
  Clock3,
  ExternalLink,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Store,
  User,
  X
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { onlyDigits } from "../services/addressService.js";
import {
  approveSignup,
  checkIsAdmin,
  fetchAdminOverview,
  rejectSignup,
  reviewClaim,
  setBarListed,
  slugify
} from "../services/adminService.js";
import {
  adminSetBilling,
  fetchBillingOverview,
  formatMoney
} from "../services/billingService.js";
import * as t from "../texts/admin.js";
import { admin as bt } from "../texts/billing.js";

// wa.me precisa do 55 na frente; o dono digita só DDD + número.
function whatsappUrl(phone) {
  const digits = onlyDigits(phone);
  if (!digits) return "";
  return `https://wa.me/${digits.length <= 11 ? `55${digits}` : digits}`;
}

export default function AdminPage({ onBack, onLoginRequired, onBarsChanged }) {
  const { isAuthReady, user } = useAuth();
  const [isAdmin, setIsAdmin] = useState(null);
  const [data, setData] = useState(null);
  // undefined = carregando; null = cobrança ainda não ligada no banco.
  const [billing, setBilling] = useState(undefined);
  const [loadError, setLoadError] = useState(false);
  const [activeTab, setActiveTab] = useState("requests");
  const [busyId, setBusyId] = useState("");
  const [toast, setToast] = useState({ text: "", id: 0 });

  const showToast = useCallback((text) => {
    setToast((current) => ({ text, id: current.id + 1 }));
  }, []);

  const load = useCallback(async () => {
    setLoadError(false);
    fetchBillingOverview()
      .then(setBilling)
      .catch((error) => {
        console.warn("Não foi possível carregar o financeiro.", error);
        setBilling(null);
      });
    try {
      setData(await fetchAdminOverview());
    } catch (error) {
      console.warn("Não foi possível carregar o painel admin.", error);
      setLoadError(true);
    }
  }, []);

  useEffect(() => {
    if (!isAuthReady) return;

    if (!user) {
      onLoginRequired();
      return;
    }

    let isMounted = true;
    checkIsAdmin().then((result) => {
      if (!isMounted) return;
      setIsAdmin(result);
      if (result) load();
    });

    return () => {
      isMounted = false;
    };
  }, [isAuthReady, load, onLoginRequired, user]);

  async function runAction(id, action, successText) {
    setBusyId(id);
    try {
      const result = await action();
      showToast(typeof successText === "function" ? successText(result) : successText);
      await load();
      onBarsChanged?.();
    } catch (error) {
      console.warn("Ação do admin falhou.", error);
      showToast(t.signups.actionFailed);
    } finally {
      setBusyId("");
    }
  }

  async function toggleListed(bar) {
    const listed = !bar.isListed;
    // Muda na hora na tela; volta se o banco recusar.
    setData((current) => ({
      ...current,
      bars: current.bars.map((item) => (item.id === bar.id ? { ...item, isListed: listed } : item))
    }));
    setBusyId(bar.id);

    try {
      await setBarListed(bar.id, listed);
      showToast(listed ? t.bars.listedOn(bar.name) : t.bars.listedOff(bar.name));
      onBarsChanged?.();
    } catch (error) {
      console.warn("Não foi possível mudar o guia.", error);
      setData((current) => ({
        ...current,
        bars: current.bars.map((item) =>
          item.id === bar.id ? { ...item, isListed: !listed } : item
        )
      }));
      showToast(t.signups.actionFailed);
    } finally {
      setBusyId("");
    }
  }

  if (!isAuthReady || (user && (isAdmin === null || (isAdmin && !data && !loadError)))) {
    return (
      <main className="account-page business-page adm-page">
        <section className="empty-state">
          <h2>{t.page.loading}</h2>
        </section>
      </main>
    );
  }

  if (!user) return null;

  if (!isAdmin) {
    return (
      <main className="account-page business-page adm-page">
        <section className="business-panel business-claim-panel">
          <button className="back-button" type="button" onClick={onBack}>
            <ArrowLeft size={18} aria-hidden="true" />
            {t.page.back}
          </button>
          <h1>{t.page.noAccessTitle}</h1>
          <p className="business-muted">{t.page.noAccessCopy}</p>
        </section>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="account-page business-page adm-page">
        <section className="business-panel business-claim-panel">
          <button className="back-button" type="button" onClick={onBack}>
            <ArrowLeft size={18} aria-hidden="true" />
            {t.page.back}
          </button>
          <p className="business-muted">{t.page.loadFailed}</p>
          <button className="primary-action" type="button" onClick={load}>
            {t.page.retry}
          </button>
        </section>
      </main>
    );
  }

  const pendingCount = data.pendingSignups.length + data.pendingClaims.length;

  return (
    <main className="account-page business-page adm-page">
      <section className="business-panel">
        <button className="back-button" type="button" onClick={onBack}>
          <ArrowLeft size={18} aria-hidden="true" />
          {t.page.back}
        </button>

        <div className="business-heading">
          <span className="business-heading-icon">
            <ShieldCheck size={24} aria-hidden="true" />
          </span>
          <div>
            <p className="section-kicker">{t.page.kicker}</p>
            <h1>{t.page.title}</h1>
          </div>
        </div>

        <nav className="business-tabs adm-tabs" aria-label={t.page.kicker}>
          <button
            className={activeTab === "requests" ? "is-active" : ""}
            type="button"
            onClick={() => setActiveTab("requests")}
          >
            {t.tabs.requests}
            {pendingCount > 0 && <b className="adm-count">{pendingCount}</b>}
          </button>
          <button
            className={activeTab === "bars" ? "is-active" : ""}
            type="button"
            onClick={() => setActiveTab("bars")}
          >
            {t.tabs.bars}
            <b className="adm-count is-muted">{data.bars.length}</b>
          </button>
          <button
            className={activeTab === "finance" ? "is-active" : ""}
            type="button"
            onClick={() => setActiveTab("finance")}
          >
            {bt.tab}
            {billing?.bars.some((bar) => bar.status === "overdue") && (
              <b className="adm-count">
                {billing.bars.filter((bar) => bar.status === "overdue").length}
              </b>
            )}
          </button>
        </nav>

        {activeTab === "finance" ? (
          <FinanceTab
            billing={billing}
            busyId={busyId}
            onAction={(bar, action) =>
              runAction(bar.barId, () => adminSetBilling(bar.barId, action), bt.saved(bar.name))
            }
          />
        ) : activeTab === "requests" ? (
          <div className="adm-sections">
            <section className="adm-section">
              <h2>{t.signups.title}</h2>
              {data.pendingSignups.length === 0 ? (
                <p className="adm-empty">{t.signups.empty}</p>
              ) : (
                data.pendingSignups.map((signup) => (
                  <SignupCard
                    key={signup.id}
                    signup={signup}
                    isBusy={busyId === signup.id}
                    onApprove={(barId) =>
                      runAction(signup.id, () => approveSignup(signup.id, barId), (finalId) =>
                        t.signups.approved(signup.barName, finalId)
                      )
                    }
                    onReject={(notes) =>
                      runAction(signup.id, () => rejectSignup(signup.id, notes), t.signups.rejected)
                    }
                  />
                ))
              )}
            </section>

            {data.pendingClaims.length > 0 && (
              <section className="adm-section">
                <h2>{t.claims.title}</h2>
                <p className="adm-empty">{t.claims.copy}</p>
                {data.pendingClaims.map((claim) => (
                  <ClaimCard
                    key={claim.id}
                    claim={claim}
                    isBusy={busyId === claim.id}
                    onApprove={() =>
                      runAction(claim.id, () => reviewClaim(claim.id, true), t.claims.approved)
                    }
                    onReject={(notes) =>
                      runAction(claim.id, () => reviewClaim(claim.id, false, notes), t.claims.rejected)
                    }
                  />
                ))}
              </section>
            )}

            {data.reviewedSignups.length > 0 && (
              <section className="adm-section">
                <h2>{t.signups.history}</h2>
                <ul className="adm-history">
                  {data.reviewedSignups.map((signup) => (
                    <li key={signup.id}>
                      <span className={`adm-pill ${signup.status === "approved" ? "is-ok" : "is-no"}`}>
                        {signup.status === "approved" ? t.signups.statusApproved : t.signups.statusRejected}
                      </span>
                      <strong>{signup.barName}</strong>
                      <small>{t.timeAgo(signup.reviewedAt || signup.createdAt)}</small>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        ) : (
          <section className="adm-section">
            <h2>{t.bars.title}</h2>
            <p className="adm-empty">{t.bars.copy}</p>
            <ul className="adm-bars">
              {data.bars.map((bar) => (
                <li key={bar.id}>
                  <img src={bar.image} alt="" loading="lazy" />
                  <div>
                    <a href={`/r/${encodeURIComponent(bar.id)}`} target="_blank" rel="noreferrer">
                      <strong>{bar.name}</strong>
                      <ExternalLink size={13} aria-hidden="true" />
                    </a>
                    <span>{[bar.neighborhood, bar.city].filter(Boolean).join(", ")}</span>
                    <span className="adm-tags">
                      <em className={bar.isListed ? "is-ok" : ""}>
                        {bar.isListed ? t.bars.listed : t.bars.notListed}
                      </em>
                      {!bar.hasOwner && <em className="is-warn">{t.bars.noOwner}</em>}
                    </span>
                  </div>
                  <label className="adm-switch">
                    <input
                      type="checkbox"
                      role="switch"
                      checked={bar.isListed}
                      disabled={busyId === bar.id}
                      aria-label={t.bars.toggleAria(bar.name)}
                      onChange={() => toggleListed(bar)}
                    />
                    <i aria-hidden="true" />
                  </label>
                </li>
              ))}
            </ul>
          </section>
        )}
      </section>

      {toast.text && (
        <p className="adm-toast" role="status" aria-live="polite" key={toast.id}>
          {toast.text}
        </p>
      )}
    </main>
  );
}

function RejectBox({ isBusy, onConfirm, onCancel }) {
  const [notes, setNotes] = useState("");

  return (
    <div className="adm-reject">
      <label>
        <span>{t.signups.rejectReason}</span>
        <textarea
          rows={3}
          value={notes}
          placeholder={t.signups.rejectPlaceholder}
          onChange={(event) => setNotes(event.target.value)}
        />
      </label>
      <div className="adm-actions">
        <button className="secondary-action" type="button" onClick={onCancel}>
          {t.signups.cancel}
        </button>
        <button
          className="primary-action is-danger"
          type="button"
          disabled={isBusy}
          onClick={() => onConfirm(notes)}
        >
          {t.signups.confirmReject}
        </button>
      </div>
    </div>
  );
}

function SignupCard({ signup, isBusy, onApprove, onReject }) {
  const [barId, setBarId] = useState(() => slugify(signup.barName));
  const [isRejecting, setIsRejecting] = useState(false);
  const phoneLink = whatsappUrl(signup.phone);

  return (
    <article className="adm-card">
      {signup.image && <img className="adm-card-photo" src={signup.image} alt="" />}
      <div className="adm-card-body">
        <div className="adm-card-title">
          <h3>{signup.barName}</h3>
          <small>
            <Clock3 size={13} aria-hidden="true" />
            {t.signups.sentAgo(t.timeAgo(signup.createdAt))}
          </small>
        </div>

        <dl className="adm-facts">
          <div>
            <dt><User size={15} aria-hidden="true" />{t.signups.responsible}</dt>
            <dd>{signup.contactName}</dd>
          </div>
          <div>
            <dt><MessageCircle size={15} aria-hidden="true" />{t.signups.whatsapp}</dt>
            <dd>
              {phoneLink ? (
                <a href={phoneLink} target="_blank" rel="noreferrer">{signup.phone}</a>
              ) : (
                signup.phone
              )}
            </dd>
          </div>
          <div>
            <dt><MapPin size={15} aria-hidden="true" />{t.signups.address}</dt>
            <dd>{signup.address}</dd>
          </div>
          <div>
            <dt><Clock3 size={15} aria-hidden="true" />{t.signups.hours}</dt>
            <dd>{signup.hours}</dd>
          </div>
        </dl>

        {isRejecting ? (
          <RejectBox isBusy={isBusy} onCancel={() => setIsRejecting(false)} onConfirm={onReject} />
        ) : (
          <>
            <label className="adm-slug">
              <span>{t.signups.slugLabel}</span>
              <div>
                <b>/r/</b>
                <input
                  value={barId}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  onChange={(event) =>
                    setBarId(
                      event.target.value
                        .normalize("NFD")
                        .replace(/[\u0300-\u036f]/g, "")
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/^-+/, "")
                        .slice(0, 60)
                    )
                  }
                />
              </div>
              <small>{t.signups.slugHint}</small>
            </label>

            <div className="adm-actions">
              <button className="secondary-action" type="button" onClick={() => setIsRejecting(true)}>
                <X size={17} aria-hidden="true" />
                {t.signups.reject}
              </button>
              <button
                className="primary-action"
                type="button"
                disabled={isBusy || !slugify(barId)}
                onClick={() => onApprove(slugify(barId))}
              >
                <Check size={17} aria-hidden="true" />
                {isBusy ? t.signups.approving : t.signups.approve}
              </button>
            </div>
          </>
        )}
      </div>
    </article>
  );
}

function ClaimCard({ claim, isBusy, onApprove, onReject }) {
  const [isRejecting, setIsRejecting] = useState(false);
  const phoneLink = whatsappUrl(claim.contactPhone);

  return (
    <article className="adm-card">
      <div className="adm-card-body">
        <div className="adm-card-title">
          <h3>
            <Store size={17} aria-hidden="true" />
            {claim.barName}
          </h3>
          <small>
            <Clock3 size={13} aria-hidden="true" />
            {t.signups.sentAgo(t.timeAgo(claim.createdAt))}
          </small>
        </div>

        <dl className="adm-facts">
          <div>
            <dt><User size={15} aria-hidden="true" />{t.signups.responsible}</dt>
            <dd>{claim.contactName}</dd>
          </div>
          <div>
            <dt><MessageCircle size={15} aria-hidden="true" />{t.signups.whatsapp}</dt>
            <dd>
              {phoneLink ? (
                <a href={phoneLink} target="_blank" rel="noreferrer">{claim.contactPhone}</a>
              ) : (
                claim.contactPhone
              )}
            </dd>
          </div>
          {claim.businessDocument && (
            <div>
              <dt>{t.claims.document}</dt>
              <dd>{claim.businessDocument}</dd>
            </div>
          )}
          {claim.message && (
            <div>
              <dt>{t.claims.message}</dt>
              <dd>{claim.message}</dd>
            </div>
          )}
        </dl>

        {isRejecting ? (
          <RejectBox isBusy={isBusy} onCancel={() => setIsRejecting(false)} onConfirm={onReject} />
        ) : (
          <div className="adm-actions">
            <button className="secondary-action" type="button" onClick={() => setIsRejecting(true)}>
              <X size={17} aria-hidden="true" />
              {t.claims.reject}
            </button>
            <button className="primary-action" type="button" disabled={isBusy} onClick={onApprove}>
              <Check size={17} aria-hidden="true" />
              {t.claims.approve}
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

const FINANCE_ORDER = ["overdue", "trial", "expired", "active", "courtesy"];

function FinanceTab({ billing, busyId, onAction }) {
  const [filter, setFilter] = useState("all");

  if (billing === undefined) {
    return <p className="adm-empty">{t.page.loading}</p>;
  }

  if (billing === null) {
    return <p className="adm-empty">{bt.notReady}</p>;
  }

  const month = new Date().toLocaleDateString("pt-BR", { month: "long" });
  const counts = Object.fromEntries(
    FINANCE_ORDER.map((status) => [status, billing.bars.filter((bar) => bar.status === status).length])
  );
  const bars = billing.bars
    .filter((bar) => filter === "all" || bar.status === filter)
    .sort(
      (a, b) =>
        FINANCE_ORDER.indexOf(a.status) - FINANCE_ORDER.indexOf(b.status) ||
        (a.status === "trial" ? a.trialDaysLeft - b.trialDaysLeft : 0) ||
        b.overdueDays - a.overdueDays ||
        a.name.localeCompare(b.name, "pt-BR")
    );

  function detail(bar) {
    if (bar.status === "trial") return bt.detail.trial(bar.trialDaysLeft, bar.hasSubscription);
    if (bar.status === "active" && bar.isInTrial && !bar.lastPaidAt && !bar.isCanceled) {
      return bt.detail.subscribedInTrial(bar.trialEndsAt);
    }
    if (bar.status === "active") return bt.detail.active(bar.nextDueDate, bar.isCanceled);
    if (bar.status === "overdue") return bt.detail.overdue(bar.overdueDays, bar.isHiddenByBilling);
    return bt.detail[bar.status] ?? "";
  }

  return (
    <section className="adm-section">
      <h2>{bt.title}</h2>
      <div className="fin-summary">
        <div className="fin-tile is-main">
          <span>{bt.received(month)}</span>
          <strong>{formatMoney(billing.receivedThisMonth)}</strong>
          <small>{bt.payments(billing.paymentsThisMonth)}</small>
        </div>
        <div className="fin-tile">
          <span>{bt.expected}</span>
          <strong>{formatMoney(billing.expectedMonthly)}</strong>
          <small>{bt.expectedHint}</small>
        </div>
      </div>

      <ul className="fin-counts">
        {FINANCE_ORDER.filter((status) => counts[status] > 0).map((status) => (
          <li key={status}>
            <button
              type="button"
              className={filter === status ? "is-active" : ""}
              aria-pressed={filter === status}
              onClick={() => setFilter(filter === status ? "all" : status)}
            >
              {bt.counts[status]} <b>{counts[status]}</b>
            </button>
          </li>
        ))}
      </ul>

      {bars.length === 0 ? (
        <p className="adm-empty">{bt.empty}</p>
      ) : (
        <ul className="fin-list">
          {bars.map((bar) => {
            const phone = whatsappUrl(bar.phone);
            const canCharge = phone && (bar.status === "overdue" || bar.status === "expired");
            return (
              <li className="fin-row" key={bar.barId}>
                <img src={bar.image} alt="" loading="lazy" />
                <div className="fin-row-main">
                  <strong>{bar.name}</strong>
                  <small>{detail(bar)}</small>
                </div>
                <em className={`fin-pill is-${bar.status}`}>{bt.pill[bar.status]}</em>
                <div className="fin-row-tools">
                  {canCharge && (
                    <a
                      className="is-charge"
                      href={`${phone}?text=${encodeURIComponent(bt.chargeMessage(bar.name, bar.price, bar.invoiceUrl))}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <MessageCircle size={14} aria-hidden="true" /> {bt.charge}
                    </a>
                  )}
                  {bar.status === "courtesy" ? (
                    <button type="button" disabled={busyId === bar.barId} onClick={() => onAction(bar, "charge")}>
                      {bt.setCharge}
                    </button>
                  ) : (
                    <button type="button" disabled={busyId === bar.barId} onClick={() => onAction(bar, "courtesy")}>
                      {bt.setCourtesy}
                    </button>
                  )}
                  {bar.status !== "active" && bar.status !== "overdue" && (
                    <button type="button" disabled={busyId === bar.barId} onClick={() => onAction(bar, "trial")}>
                      {bt.setTrial}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <p className="fin-note">{bt.sandboxNote}</p>
    </section>
  );
}
