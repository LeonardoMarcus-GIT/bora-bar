import { BadgePercent, Heart, Music, Timer, UtensilsCrossed } from "lucide-react";
import StatusBadge from "./StatusBadge.jsx";
import { formatDistanceKm } from "../utils/geo.js";
import { formatCurrency, formatEventWhen, getStartingPrice } from "../utils/format.js";
import { isNewBar } from "../utils/freshness.js";
import { formatMinutesLeft } from "../utils/promotionTime.js";
import { barCard as t } from "../texts/app.js";

// Cartão da lista: foto à esquerda, status, nome, distância/bairro/preço e,
// em etiquetas, a promoção de hoje e o próximo evento. Na busca por comida/bebida,
// a primeira etiqueta é o item encontrado no cardápio com o preço, ou, se houver
// várias opções (tamanhos, sabores), "a partir de R$ 8,90"; o "desde R$" da linha
// de cima some para não mostrar dois preços.
export default function BarCard({ bar, isFavorite, onSelect, onToggleFavorite }) {
  const startingPrice = getStartingPrice(bar);
  const nextEvent = bar.events?.[0];
  const menuMatch = bar.menuMatches?.[0];
  const matchCount = bar.menuMatches?.length ?? 0;
  const isNew = isNewBar(bar);
  const promoTimeLeft = formatMinutesLeft(bar.promoMinutesLeft);
  const meta = [
    bar.hasCoordinates ? formatDistanceKm(bar.distanceKm) : null,
    bar.neighborhood || bar.city,
    bar.priceLevel,
    startingPrice && !menuMatch ? `${t.since} ${formatCurrency(startingPrice)}` : null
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
          <img className="bar-card-image" src={bar.image} alt="" loading="lazy" />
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
          {bar.promotion && promoTimeLeft && (
            <p className="bar-tag bar-tag-countdown">
              <Timer size={13} aria-hidden="true" />
              <span>{t.endsIn(promoTimeLeft)}</span>
            </p>
          )}
          {nextEvent && (
            <p className="bar-tag bar-tag-event">
              <Music size={13} aria-hidden="true" />
              <span>
                {nextEvent.title} · {formatEventWhen(nextEvent.startsAt)}
              </span>
            </p>
          )}
        </div>
      </button>
    </article>
  );
}
