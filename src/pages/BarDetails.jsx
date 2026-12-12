import { useEffect } from "react";
import {
  ArrowLeft,
  BadgePercent,
  CalendarDays,
  Clock3,
  Heart,
  MapPin,
  MessageCircle,
  Music,
  Navigation,
  Phone,
  Route,
  Share2,
  Sparkles,
  Timer
} from "lucide-react";
import MenuCategory from "../components/MenuCategory.jsx";
import MenuNav from "../components/MenuNav.jsx";
import Reviews from "../components/Reviews.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import {
  recordBarEvent,
  recordBarViewOnce
} from "../services/analyticsService.js";
import { formatCurrency } from "../utils/format.js";
import { formatDistanceKm } from "../utils/geo.js";
import { barDetails as t } from "../texts/bar.js";
import { getPhoneDigits, getRouteLinks } from "../utils/barLinks.js";
import { getUpdatedWhen, isNewBar } from "../utils/freshness.js";
import { formatMinutesLeft, getPromotionMinutesLeft } from "../utils/promotionTime.js";
import { describeRecurring, getEventBadge, getPromotionBadge } from "../utils/schedule.js";
import TimeBadge from "../components/TimeBadge.jsx";
import { shareBar } from "../utils/share.js";
import { buildTodayItems } from "../utils/today.js";

function formatEventDate(value) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}

// Página de detalhes do estabelecimento.
// Usada no app (#bar/<id>) e, com isStandalone, na página avulsa /r/<id>
// (mesmo design; sem "Voltar", "Favoritar" e avaliações, que dependem do app).
export default function BarDetails({
  bar,
  isFavorite,
  isStandalone = false,
  locationStatus,
  onBack,
  onRequestLocation,
  onToggleFavorite
}) {
  const phoneDigits = getPhoneDigits(bar.phone);
  const hasPhone = phoneDigits.length >= 12;
  const canAskDistance =
    isStandalone && !bar.hasRealDistance && bar.hasCoordinates && onRequestLocation;
  const distanceLabel = bar.hasCoordinates && (!isStandalone || bar.hasRealDistance)
    ? formatDistanceKm(bar.distanceKm)
    : null;
  const routeLinks = getRouteLinks(bar);
  const isNew = isNewBar(bar);
  const updatedWhen = getUpdatedWhen(bar);
  const now = new Date();
  // "Acaba em 1h20" só com o bar aberto.
  const promoTimeLeft = (promotion) =>
    bar.isOpen ? formatMinutesLeft(getPromotionMinutesLeft(promotion, now)) : "";
  // Faixa "Hoje aqui": show de hoje e promoção do dia, logo abaixo da foto.
  const todayItems = buildTodayItems([bar], now, 3);
  const menuCategories = Object.entries(bar.menu ?? {})
    .filter(([, items]) => items.length > 0)
    .map(([category]) => category);

  useEffect(() => {
    void recordBarViewOnce(bar.id);
  }, [bar.id]);

  function track(eventType) {
    void recordBarEvent(bar.id, eventType);
  }

  return (
    <main className={`details-page ${isStandalone ? "is-standalone-details" : ""}`}>
      {!isStandalone && (
      <div className="details-actions">
        <button className="back-button" type="button" onClick={onBack}>
          <ArrowLeft size={18} aria-hidden="true" />
          {t.back}
        </button>
        <button
          className={`detail-favorite ${isFavorite ? "is-favorite" : ""}`}
          type="button"
          onClick={() => onToggleFavorite(bar.id)}
          aria-label={`${isFavorite ? t.remove : t.favorite} ${bar.name}`}
          aria-pressed={isFavorite}
          title={isFavorite ? t.removeFromFavorites : t.favorite}
        >
          <Heart size={19} aria-hidden="true" />
          {isFavorite ? t.isFavorite : t.favorite}
        </button>
      </div>
      )}

      <section className="details-hero">
        <img src={bar.image} alt={t.heroAlt(bar.name)} />
        <button
          className="details-share"
          type="button"
          onClick={() => shareBar(bar)}
          aria-label={t.shareBar(bar.name)}
          title={t.share}
        >
          <Share2 size={18} aria-hidden="true" />
        </button>
        {isNew && (
          <span className="details-new">
            <Sparkles size={13} aria-hidden="true" />
            {t.newBadge}
          </span>
        )}
        <div className="details-hero-overlay">
          <h1>{bar.name}</h1>
          <p>
            {bar.neighborhood}, {bar.city}
          </p>
          {/* Faixa de preço fica em "Sobre o lugar"; aqui, o status de agora. */}
          <div className="details-hero-facts">
            <StatusBadge
              isOpen={bar.isOpen}
              isClosingSoon={bar.isClosingSoon}
              detail={bar.openStatusDetail}
            />
            {distanceLabel ? (
              <span>{distanceLabel}</span>
            ) : !isStandalone ? (
              <span>{t.distanceUnavailable}</span>
            ) : null}
          </div>
        </div>
      </section>

      {todayItems.length > 0 && (
        <section className="details-today" aria-label={t.todayTitle}>
          <p className="details-today-kicker">
            <i aria-hidden="true" /> {t.todayTitle}
          </p>
          <ul>
            {todayItems.map((item) => {
              const Icon = item.kind === "show" ? Music : BadgePercent;
              const content = (
                <>
                  <Icon size={18} aria-hidden="true" />
                  <strong>{item.title}</strong>
                  <small className={item.isUrgent ? "is-urgent" : ""}>{item.label}</small>
                </>
              );
              return (
                <li key={item.key}>
                  {item.kind === "show" ? (
                    <a href="#agenda" onClick={(event) => {
                      event.preventDefault();
                      document.getElementById("agenda")?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}>
                      {content}
                    </a>
                  ) : (
                    <div>{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="details-quick-actions" aria-label={t.actionsAria}>
        {hasPhone ? (
          <a
            className="is-primary"
            href={`https://wa.me/${phoneDigits}`}
            target="_blank"
            rel="noreferrer"
            onClick={() => track("whatsapp")}
          >
            <MessageCircle size={20} aria-hidden="true" />
            <span>
              <strong>{t.whatsapp}</strong>
              <small className="whatsapp-hint">
                {bar.takesWhatsappOrders ? t.whatsappOrders : t.whatsappQuestions}
              </small>
            </span>
          </a>
        ) : (
          <span className="is-primary is-unavailable" aria-disabled="true">
            <MessageCircle size={20} aria-hidden="true" />
            <span><strong>{t.whatsapp}</strong><small>{t.soon}</small></span>
          </span>
        )}
        {hasPhone ? (
          <a href={`tel:+${phoneDigits}`} onClick={() => track("phone")}>
            <Phone size={20} aria-hidden="true" />
            <span><strong>{t.call}</strong><small>{bar.phone}</small></span>
          </a>
        ) : (
          <span className="is-unavailable" aria-disabled="true">
            <Phone size={20} aria-hidden="true" />
            <span><strong>{t.call}</strong><small>{t.soon}</small></span>
          </span>
        )}
        <a
          href={routeLinks.google}
          target="_blank"
          rel="noreferrer"
          onClick={() => track("route_google")}
        >
          <Navigation size={20} aria-hidden="true" />
          <span><strong>{t.howToGet}</strong><small>{t.googleMaps}</small></span>
        </a>
        <a
          href={routeLinks.waze}
          target="_blank"
          rel="noreferrer"
          onClick={() => track("route_waze")}
        >
          <Route size={20} aria-hidden="true" />
          <span><strong>{t.openWaze}</strong><small>{t.startRoute}</small></span>
        </a>
      </section>

      <section className="details-content">
        <div className="details-main">
          <div className="section-heading">
            <h2>{t.aboutTitle}</h2>
            <span>{bar.priceLevel}</span>
          </div>
          <p className="description">{bar.description}</p>

          <div className="info-list">
            <p>
              <MapPin size={18} aria-hidden="true" />
              <span><strong>{t.address}</strong><small>{bar.address}</small></span>
            </p>
            <p>
              <Clock3 size={18} aria-hidden="true" />
              <span><strong>{t.hours}</strong><small>{bar.hours}</small></span>
            </p>
            <p>
              <Phone size={18} aria-hidden="true" />
              <span><strong>{t.contact}</strong><small>{bar.phone || t.soon}</small></span>
            </p>
          </div>

          {bar.promotions?.length ? (
            <div className="public-feature-list">
              {bar.promotions.map((promotion) => (
                <div className="promo-box" key={promotion.id}>
                  <BadgePercent size={20} aria-hidden="true" />
                  <span>
                    <strong>{promotion.title}</strong>
                    {/* Promoção que se repete: quando ela vale. */}
                    {describeRecurring(promotion) && (
                      <small className="promo-schedule">{describeRecurring(promotion)}</small>
                    )}
                    {promotion.description && <small>{promotion.description}</small>}
                    {promoTimeLeft(promotion) ? (
                      <b className="promo-countdown">
                        <Timer size={13} aria-hidden="true" />
                        {t.endsIn(promoTimeLeft(promotion))}
                      </b>
                    ) : (
                      <TimeBadge badge={getPromotionBadge(promotion, now)} className="promo-time-badge" />
                    )}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            bar.promotion && (
              <div className="promo-box">
                <BadgePercent size={20} aria-hidden="true" />
                <span>
                  {bar.promotion}
                  {promoTimeLeft({ title: bar.promotion }) && (
                    <b className="promo-countdown">
                      <Timer size={13} aria-hidden="true" />
                      {t.endsIn(promoTimeLeft({ title: bar.promotion }))}
                    </b>
                  )}
                </span>
              </div>
            )
          )}
        </div>

        <aside className="details-side">
          <p className="section-kicker">{t.quickKicker}</p>
          <h2>{t.quickTitle}</h2>
          <dl>
            <div>
              <dt>{t.distance}</dt>
              <dd>
                {distanceLabel ??
                  (canAskDistance ? (
                    <button
                      className="distance-request"
                      type="button"
                      onClick={onRequestLocation}
                      disabled={locationStatus === "loading"}
                    >
                      {locationStatus === "loading"
                        ? t.calculating
                        : locationStatus === "denied"
                          ? t.locationBlocked
                          : t.seeDistance}
                    </button>
                  ) : (
                    t.unavailable
                  ))}
              </dd>
            </div>
            <div>
              <dt>{t.statusLabel}</dt>
              <dd>
                {bar.isOpen
                  ? bar.isClosingSoon
                    ? t.closingSoon
                    : t.openNow
                  : t.closedNow}
                {bar.openStatusDetail && <small>{bar.openStatusDetail}</small>}
              </dd>
            </div>
            <div>
              <dt>{t.priceRange}</dt>
              <dd>{bar.priceLevel}</dd>
            </div>
          </dl>
        </aside>
      </section>

      <section className="menu-section">
        <div className="section-heading">
          <div>
            {/* Cardápio mexido hoje/ontem: o selo entra no lugar do "Confira antes de sair". */}
            {updatedWhen ? (
              <p className={`updated-pill${updatedWhen === "today" ? " is-today" : ""}`}>
                {updatedWhen === "today" ? t.updatedToday : t.updatedYesterday}
              </p>
            ) : (
              <p className="section-kicker">{t.menuKicker}</p>
            )}
            <h2>{t.menuTitle}</h2>
          </div>
          <span>{t.itemCount(Object.values(bar.menu).flat().length)}</span>
        </div>
        {menuCategories.length >= 3 && <MenuNav categories={menuCategories} />}
        <div className="menu-grid">
          {Object.entries(bar.menu)
            .filter(([, items]) => items.length > 0)
            .map(([category, items]) => (
              <MenuCategory
                key={category}
                name={category}
                items={items}
              />
            ))}
        </div>
      </section>

      {bar.events?.length > 0 && (
        <section className="events-section" id="agenda">
          <div className="section-heading">
            <h2>{t.eventsTitle}</h2>
            <span>{bar.events.length}</span>
          </div>
          <div className="event-grid">
            {bar.events.map((event) => (
              <article className="event-card" key={event.id}>
                <CalendarDays size={22} aria-hidden="true" />
                <div>
                  <strong>{event.title}</strong>
                  <TimeBadge badge={getEventBadge(event, now)} />
                  <span>{formatEventDate(event.startsAt)}</span>
                  {event.description && <p>{event.description}</p>}
                  {event.price !== null && (
                    <small>{t.entry} {formatCurrency(event.price)}</small>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {!isStandalone && <Reviews barId={bar.id} />}

    </main>
  );
}
