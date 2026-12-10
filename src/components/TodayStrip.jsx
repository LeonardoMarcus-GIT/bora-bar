import { BadgePercent, Music } from "lucide-react";
import { formatMinutesLeft, getBarPromotions, getPromotionMinutesLeft } from "../utils/promotionTime.js";
import { today as t } from "../texts/app.js";

const LIMIT = 10;

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function formatHour(date) {
  const minutes = date.getMinutes();
  return minutes ? `${date.getHours()}h${String(minutes).padStart(2, "0")}` : `${date.getHours()}h`;
}

// O que está rolando hoje: shows de hoje (que ainda não acabaram) e promoções no ar.
// Primeiro o que está acontecendo ou acaba logo, depois pelo horário.
function buildTodayItems(bars, now) {
  const items = [];

  bars.forEach((bar) => {
    (bar.events ?? []).forEach((event) => {
      const startsAt = new Date(event.startsAt);
      if (Number.isNaN(startsAt.getTime()) || startOfDay(startsAt) !== startOfDay(now)) return;
      const endsAt = event.endsAt ? new Date(event.endsAt) : null;
      if (endsAt && endsAt < now) return;
      const isNow = startsAt <= now;
      items.push({
        key: `${bar.id}-e-${event.id}`,
        bar,
        kind: "show",
        image: event.imageUrl || bar.image,
        title: event.title,
        label: isNow ? t.happeningNow : t.at(formatHour(startsAt)),
        isUrgent: isNow,
        sortValue: isNow ? 0 : startsAt.getTime()
      });
    });

    // Promoção só conta com o bar aberto (ou seja, dá para aproveitar agora).
    if (!bar.isOpen) return;
    getBarPromotions(bar).slice(0, 1).forEach((promotion) => {
      const minutesLeft = getPromotionMinutesLeft(promotion, now);
      items.push({
        key: `${bar.id}-p-${promotion.id}`,
        bar,
        kind: "promo",
        image: promotion.imageUrl || bar.image,
        title: promotion.title,
        label: minutesLeft ? t.endsIn(formatMinutesLeft(minutesLeft)) : t.promotion,
        isUrgent: Boolean(minutesLeft),
        // Promoção que acaba logo vem primeiro; as outras depois dos shows.
        sortValue: minutesLeft ? minutesLeft : Number.MAX_SAFE_INTEGER - 1
      });
    });
  });

  return items
    .sort((a, b) => a.sortValue - b.sortValue)
    .slice(0, LIMIT);
}

// Carrossel "Hoje em Volta Redonda" na tela inicial.
export default function TodayStrip({ bars, city, now, onSelectBar }) {
  const items = buildTodayItems(bars, now);
  if (!items.length) return null;

  return (
    <section className="today-strip" aria-label={t.title(city)}>
      <h2 className="home-section-title">
        {t.title(city)} <span>{items.length}</span>
      </h2>
      <div className="today-track">
        {items.map((item) => {
          const Icon = item.kind === "show" ? Music : BadgePercent;
          return (
            <button className="today-card" type="button" key={item.key} onClick={() => onSelectBar(item.bar)}>
              <img src={item.image} alt="" loading="lazy" />
              <span className="today-card-text">
                <em className={`today-card-when${item.isUrgent ? " is-urgent" : ""}`}>
                  <Icon size={12} aria-hidden="true" />
                  {item.label}
                </em>
                <strong>{item.title}</strong>
                <small>{[item.bar.name, item.bar.neighborhood].filter(Boolean).join(" · ")}</small>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
