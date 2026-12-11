import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Clock3,
  LayoutDashboard,
  MessageCircle,
  Send,
  Store,
  XCircle
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import BarAddressFields from "../components/BarAddressFields.jsx";
import BusinessHoursEditor from "../components/BusinessHoursEditor.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { geocodeAddress, normalizeAddress, onlyDigits } from "../services/addressService.js";
import {
  createBarSignup,
  fetchMySignups,
  uploadSignupImage
} from "../services/signupService.js";
import { isSupabaseConfigured } from "../services/supabaseClient.js";
import { SALES_WHATSAPP, SALES_WHATSAPP_URL } from "../texts/contact.js";
import * as t from "../texts/signup.js";

const DEFAULT_HOURS = "Todos os dias: 18h-00h";

function emptyForm(user) {
  return {
    barName: "",
    contactName: user?.user_metadata?.display_name || "",
    phone: "",
    address: normalizeAddress({}),
    hours: DEFAULT_HOURS,
    image: ""
  };
}

// "24999998888" -> "(24) 99999-8888" enquanto digita.
function formatPhone(value) {
  const digits = onlyDigits(value).slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

function formatDate(isoDate) {
  try {
    return new Date(isoDate).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch {
    return "";
  }
}

function notifyUrl(signup) {
  const text = t.status.notifyMessage(signup.barName, signup.city);
  return `https://wa.me/${SALES_WHATSAPP}?text=${encodeURIComponent(text)}`;
}

export default function BarSignupPage({ onBack, onLoginRequired, onOpenDashboard }) {
  const { isAuthReady, session, user } = useAuth();
  const [signups, setSignups] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState(() => emptyForm(null));
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState("");
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!isAuthReady) return;

    if (!user) {
      onLoginRequired();
      return;
    }

    let isMounted = true;
    setForm((current) => ({
      ...current,
      contactName: current.contactName || user.user_metadata?.display_name || ""
    }));

    fetchMySignups(user.id)
      .then((items) => {
        if (isMounted) setSignups(items);
      })
      .catch((error) => {
        console.warn("Não foi possível carregar o cadastro.", error);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isAuthReady, onLoginRequired, user]);

  function updateForm(patch) {
    setForm((current) => ({ ...current, ...patch }));
    setFeedback("");
  }

  async function handlePhoto(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !user) return;

    setIsUploading(true);
    setFeedback("");

    try {
      const image = await uploadSignupImage(user.id, file);
      updateForm({ image });
    } catch (error) {
      setFeedback(
        error.message === "INVALID_IMAGE_TYPE"
          ? t.errors.invalidImageType
          : error.message === "IMAGE_TOO_LARGE"
            ? t.errors.imageTooLarge
            : t.errors.imageFailed
      );
    } finally {
      setIsUploading(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const address = normalizeAddress(form.address);

    if (
      form.barName.trim().length < 2 ||
      form.contactName.trim().length < 2 ||
      !address.neighborhood.trim() ||
      !address.city.trim() ||
      !form.image
    ) {
      setFeedback(t.errors.missing);
      return;
    }

    if (onlyDigits(form.phone).length < 10) {
      setFeedback(t.errors.phone);
      return;
    }

    setIsSaving(true);
    setFeedback("");

    let addressToSave = address;
    try {
      const { location } = await geocodeAddress(address, session?.access_token, {
        saveProfile: false
      });
      if (location) {
        addressToSave = { ...address, latitude: location.latitude, longitude: location.longitude };
      }
    } catch {
      // Sem coordenadas o cadastro segue; o dono ajusta o endereço depois no painel.
    }

    try {
      const signup = await createBarSignup(user.id, { ...form, address: addressToSave });
      setSignups((current) => [signup, ...current]);
      setIsEditing(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      setFeedback(error?.code === "23505" ? t.errors.duplicate : t.errors.failed);
    } finally {
      setIsSaving(false);
    }
  }

  function editRejected(signup) {
    setForm({
      ...emptyForm(user),
      barName: signup.barName,
      contactName: signup.contactName,
      phone: signup.phone,
      address: normalizeAddress({
        postalCode: signup.postalCode,
        street: signup.street,
        addressNumber: signup.addressNumber,
        addressComplement: signup.addressComplement,
        neighborhood: signup.neighborhood,
        city: signup.city,
        state: signup.state,
        stateCode: signup.stateCode
      }),
      hours: signup.hours || DEFAULT_HOURS,
      image: signup.image
    });
    setIsEditing(true);
  }

  if (!isAuthReady || (user && isLoading)) {
    return (
      <main className="account-page business-page signup-page">
        <section className="empty-state">
          <h2>{t.page.loading}</h2>
        </section>
      </main>
    );
  }

  if (!user) return null;

  const latest = signups[0];
  const showStatus = latest && !isEditing;

  return (
    <main className="account-page business-page signup-page">
      <section className="business-panel business-claim-panel">
        <button className="back-button" type="button" onClick={onBack}>
          <ArrowLeft size={18} aria-hidden="true" />
          {t.page.back}
        </button>

        {showStatus ? (
          <SignupStatus
            signup={latest}
            onEdit={() => editRejected(latest)}
            onOpenDashboard={onOpenDashboard}
          />
        ) : !isSupabaseConfigured ? (
          <div className="signup-status">
            <p className="business-muted">{t.page.unavailable}</p>
            <a className="primary-action" href={SALES_WHATSAPP_URL} target="_blank" rel="noreferrer">
              <MessageCircle size={18} aria-hidden="true" />
              {t.page.talkOnWhatsapp}
            </a>
          </div>
        ) : (
          <>
            <div className="business-heading">
              <span className="business-heading-icon">
                <Store size={24} aria-hidden="true" />
              </span>
              <div>
                <p className="section-kicker">{t.page.kicker}</p>
                <h1>{t.page.title}</h1>
                <p>{t.page.copy}</p>
              </div>
            </div>

            <form className="business-form signup-form" onSubmit={handleSubmit} noValidate>
              <label>
                <span>{t.form.barName}</span>
                <input
                  value={form.barName}
                  maxLength={80}
                  autoComplete="organization"
                  placeholder={t.form.barNamePlaceholder}
                  onChange={(event) => updateForm({ barName: event.target.value })}
                />
              </label>

              <div className="profile-grid">
                <label>
                  <span>{t.form.contactName}</span>
                  <input
                    value={form.contactName}
                    maxLength={80}
                    autoComplete="name"
                    onChange={(event) => updateForm({ contactName: event.target.value })}
                  />
                </label>
                <label>
                  <span>{t.form.phone}</span>
                  <input
                    value={form.phone}
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="(24) 99999-9999"
                    onChange={(event) => updateForm({ phone: formatPhone(event.target.value) })}
                  />
                  <small className="form-hint">{t.form.phoneHint}</small>
                </label>
              </div>

              <section className="signup-photo">
                <div>
                  <span>{t.form.photo}</span>
                  <small>{t.form.photoHint}</small>
                </div>
                <button
                  className={`signup-photo-preview${form.image ? " has-image" : ""}`}
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                >
                  {form.image ? (
                    <img src={form.image} alt="" />
                  ) : (
                    <span>
                      <Camera size={26} aria-hidden="true" />
                      {isUploading ? t.form.sendingPhoto : t.form.choosePhoto}
                    </span>
                  )}
                  {form.image && (
                    <em>
                      <Camera size={15} aria-hidden="true" />
                      {isUploading ? t.form.sendingPhoto : t.form.changePhoto}
                    </em>
                  )}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  hidden
                  onChange={handlePhoto}
                />
              </section>

              <BarAddressFields
                address={form.address}
                onChange={(address) => updateForm({ address })}
              />

              <BusinessHoursEditor value={form.hours} onChange={(hours) => updateForm({ hours })} />

              {feedback && <p className="form-feedback">{feedback}</p>}

              <button
                className="primary-action signup-submit"
                type="submit"
                disabled={isSaving || isUploading}
              >
                <Send size={18} aria-hidden="true" />
                {isSaving ? t.form.sending : t.form.submit}
              </button>
              <p className="form-hint signup-terms">{t.form.terms}</p>
            </form>
          </>
        )}
      </section>
    </main>
  );
}

function SignupStatus({ signup, onEdit, onOpenDashboard }) {
  if (signup.status === "approved") {
    return (
      <div className="signup-status is-approved">
        <CheckCircle2 size={44} aria-hidden="true" />
        <p className="section-kicker">{t.status.approvedKicker}</p>
        <h1>{t.status.approvedTitle}</h1>
        <p className="business-muted">{t.status.approvedCopy}</p>
        <button className="primary-action" type="button" onClick={onOpenDashboard}>
          <LayoutDashboard size={18} aria-hidden="true" />
          {t.status.openDashboard}
        </button>
      </div>
    );
  }

  if (signup.status === "rejected") {
    return (
      <div className="signup-status is-rejected">
        <XCircle size={44} aria-hidden="true" />
        <p className="section-kicker">{t.status.rejectedKicker}</p>
        <h1>{t.status.rejectedTitle}</h1>
        <p className="business-muted">{t.status.rejectedCopy}</p>
        <blockquote>{signup.reviewNotes || t.status.rejectedNoReason}</blockquote>
        <button className="primary-action" type="button" onClick={onEdit}>
          {t.status.sendAgain}
        </button>
        <a className="secondary-action" href={SALES_WHATSAPP_URL} target="_blank" rel="noreferrer">
          <MessageCircle size={18} aria-hidden="true" />
          {t.page.talkOnWhatsapp}
        </a>
      </div>
    );
  }

  return (
    <div className="signup-status is-pending">
      <Clock3 size={44} aria-hidden="true" />
      <p className="section-kicker">{t.status.pendingKicker}</p>
      <h1>{t.status.pendingTitle}</h1>
      <p className="business-muted">{t.status.pendingCopy(signup.barName)}</p>

      <article className="signup-summary">
        {signup.image && <img src={signup.image} alt="" />}
        <div>
          <strong>{signup.barName}</strong>
          <span>{[signup.neighborhood, signup.city].filter(Boolean).join(", ")}</span>
          <small>{t.status.sentAt(formatDate(signup.createdAt))}</small>
        </div>
      </article>

      <a className="primary-action" href={notifyUrl(signup)} target="_blank" rel="noreferrer">
        <MessageCircle size={18} aria-hidden="true" />
        {t.status.notifyButton}
      </a>
    </div>
  );
}
