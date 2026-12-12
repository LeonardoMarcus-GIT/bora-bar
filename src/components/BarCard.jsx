import { BadgePercent, CalendarClock, Heart, Music, Timer, UtensilsCrossed } from "lucide-react";
import StatusBadge from "./StatusBadge.jsx";
import { formatDistanceKm } from "../utils/geo.js";
import { formatCurrency, formatEventWhen } from "../utils/format.js";
import { isNewBar } from "../utils/freshness.js";
import { formatMinutesLeft, getBarPromotions } from "../utils/promotionTime.js";
import {
  describeRecurring,
  formatBadge,
  getEventBadge,
  getPromotionBadge,
  getPromotionTiming,
  isRecurring
} from "../utils/schedule.js";
import { barCard as t } from "../texts/app.js";

// Cartão da lista: foto à esquerda, status, nome, distância/bairro/preço e,
// em etiquetas, a promoção de hoje e o próximo evento. Na busca por comida/bebida,
// a primeira etiqueta é o item encontrado no cardápio com o preço, ou, se houver
// várias opções (tamanhos, sabores), "a partir de R$ 8,90". Fora da busca o cartão
// não mostra preço solto ("desde R$ X" era o item mais barato de qualquer coisa e confundia).
export default function BarCard({ bar, isFavorite, onSelect, onToggleFavorite }) {
  const nextEvent = bar.events?.[0];
  const menuMatch = bar.menuMatches?.[0];
  const matchCount = bar.menuMatches?.length ?? 0;
  const isNew = isNewBar(bar);
  const promoTimeLeft = formatMinutesLeft(bar.promoMinutesLeft);
  // Promoção que se repete: "Rolando agora", "Começa em 30 min" ou, fora do horário,
  // quando ela vale ("Toda terça, 18h às 20h").
  const mainPromotion = getBarPromotions(bar)[0];
  const promoBadge = getPromotionBadge(mainPromotion);
  const promoSchedule =
    isRecurring(mainPromotion) && !getPromotionTiming(mainPromotion).isLive
      ? describeRecurring(mainPromotion)
      : "";
  const eventBadge = nextEvent ? getEventBadge(nextEvent) : null;
  const meta = [
    bar.hasCoordinates ? formatDistanceKm(bar.distanceKm) : null,
    bar.neighborhood || bar.city,
    bar.priceLevel
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <article className="bar-card" data-flip-id={bar.id}>
      <button
        className={`favorite-toggle ${isFavorite ? "is-favorite" : ""}`}
        type="button"
        onClick={() => onToggleFavorite(bar.id)}
        aria-label={`${isFavorite ? t.remove : t.favorite} ${bar.name}`}
        aria-pressed={isFavorite}
        title={isFavorite ? t.removeFromFavorites : t.favorite}
      >
        <Heart size={18} aria-hidden="true" />
      </button>
      <button
        className="bar-card-button"
        type="button"
        onClick={() => onSelect(bar)}
        aria-label={t.openDetails(bar.name)}
      >
        <div className="bar-card-media">
          <img className="bar-card-image" src={bar.image} alt="" loading="lazy" data-bar-photo={bar.id} />
          {isNew && <span className="new-pill">{t.newBadge}</span>}
        </div>
        <div className="bar-card-body">
          <StatusBadge
            isOpen={bar.isOpen}
            isClosingSoon={bar.isClosingSoon}
            detail={bar.openStatusDetail}
          />
          <h2>{bar.name}</h2>
          <p className="bar-card-meta">{meta}</p>
          {menuMatch && (
            <p className="bar-tag bar-tag-menu" aria-label={`${t.menuMatchAria}: ${menuMatch.name}`}>
              <UtensilsCrossed size={13} aria-hidden="true" />
              {/* Um item: nome e preço. Vários (chope 300 ml, 600 ml...): "a partir de" o menor preço. */}
              {matchCount > 1 && menuMatch.price > 0 ? (
                <>
                  <em>{t.priceFrom}</em>
                  <strong>{formatCurrency(menuMatch.price)}</strong>
                </>
              ) : (
                <>
                  <span>{menuMatch.name}</span>
                  {menuMatch.price > 0 && <strong>{formatCurrency(menuMatch.price)}</strong>}
                </>
              )}
            </p>
          )}
          {bar.promotion && (
            <p className="bar-tag bar-tag-promo">
              <BadgePercent size={13} aria-hidden="true" />
              <span>{bar.promotion}</span>
            </p>
          )}
          {/* Contagem regressiva quando falta pouco: "Acaba em 1h20". */}
          {bar.promotion && promoTimeLeft ? (
            <p className="bar-tag bar-tag-countdown">
              <Timer size={13} aria-hidden="true" />
              <span>{t.endsIn(promoTimeLeft)}</span>
            </p>
          ) : bar.promotion && (promoBadge || promoSchedule) ? (
            <p className={`bar-tag ${promoBadge ? "bar-tag-countdown" : "bar-tag-schedule"}`}>
              <CalendarClock size={13} aria-hidden="true" />
              <span>{promoBadge ? formatBadge(promoBadge) : promoSchedule}</span>
            </p>
          ) : null}
          {nextEvent && (
            <p className="bar-tag bar-tag-event">
              <Music size={13} aria-hidden="true" />
              <span>
                {nextEvent.title} · {eventBadge ? formatBadge(eventBadge) : formatEventWhen(nextEvent.startsAt)}
              </span>
            </p>
          )}
        </div>
      </button>
    </article>
  );
}
