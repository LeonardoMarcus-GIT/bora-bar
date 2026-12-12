import { useEffect, useRef, useState } from "react";
import { BadgePercent, Music } from "lucide-react";
import { formatMinutesLeft, getBarPromotions, getPromotionMinutesLeft } from "../utils/promotionTime.js";
import {
  STARTS_SOON_MINUTES,
  formatStartsIn,
  getEventEnd,
  getPromotionTiming,
  isPromotionForToday,
  isRecurring
} from "../utils/schedule.js";
import { today as t } from "../texts/app.js";

const LIMIT = 10;

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function formatHour(date) {
  const minutes = date.getMinutes();
  return minutes ? `${date.getHours()}h${String(minutes).padStart(2, "0")}` : `${date.getHours()}h`;
}

// O que está rolando hoje: shows de hoje (que ainda não acabaram), promoções no ar
// e promoções que se repetem e ainda começam hoje.
// Primeiro o que está acontecendo ou acaba logo, depois pelo horário.
function buildTodayItems(bars, now) {
  const items = [];

  bars.forEach((bar) => {
    (bar.events ?? []).forEach((event) => {
      const startsAt = new Date(event.startsAt);
      if (Number.isNaN(startsAt.getTime()) || startOfDay(startsAt) !== startOfDay(now)) return;
      // Sem hora de fim, o show conta como rolando por 4 horas.
      const endsAt = getEventEnd(event);
      if (endsAt && endsAt < now) return;
      const isNow = startsAt <= now;
      const minutesToStart = Math.ceil((startsAt.getTime() - now.getTime()) / 60000);
      const isSoon = !isNow && minutesToStart <= STARTS_SOON_MINUTES;
      items.push({
        key: `${bar.id}-e-${event.id}`,
        bar,
        kind: "show",
        image: event.imageUrl || bar.image,
        title: event.title,
        label: isNow
          ? t.happeningNow
          : isSoon
            ? formatStartsIn(minutesToStart)
            : t.at(formatHour(startsAt)),
        isUrgent: isNow || isSoon,
        sortValue: isNow ? 0 : isSoon ? minutesToStart : startsAt.getTime()
      });
    });

    // Promoção de hoje: a que está no ar (só com o bar aberto, para dar para aproveitar)
    // ou a que se repete e ainda começa hoje ("Hoje · 18h", "Começa em 30 min").
    const promotion = getBarPromotions(bar).find((item) =>
      isRecurring(item) ? isPromotionForToday(item, now) : bar.isOpen
    );
    if (!promotion) return;
    const timing = getPromotionTiming(promotion, now);
    if (!timing.isLive && !isRecurring(promotion)) return;
    if (timing.isLive && !bar.isOpen) return;

    let label = t.promotion;
    let isUrgent = false;
    let sortValue = Number.MAX_SAFE_INTEGER - 1;
    if (timing.isLive) {
      const minutesLeft = getPromotionMinutesLeft(promotion, now);
      if (minutesLeft) {
        label = t.endsIn(formatMinutesLeft(minutesLeft));
        isUrgent = true;
        sortValue = minutesLeft;
      } else if (isRecurring(promotion)) {
        label = t.happeningNow;
        isUrgent = true;
        sortValue = 0;
      }
    } else {
      const minutesToStart = Math.ceil((timing.startsAt.getTime() - now.getTime()) / 60000);
      const isSoon = minutesToStart <= STARTS_SOON_MINUTES;
      label = isSoon ? formatStartsIn(minutesToStart) : t.at(formatHour(timing.startsAt));
      isUrgent = isSoon;
      sortValue = isSoon ? minutesToStart : timing.startsAt.getTime();
    }

    items.push({
      key: `${bar.id}-p-${promotion.id}`,
      bar,
      kind: "promo",
      image: promotion.imageUrl || bar.image,
      title: promotion.title,
      label,
      isUrgent,
      sortValue
    });
  });

  return items
    .sort((a, b) => a.sortValue - b.sortValue)
    .slice(0, LIMIT);
}

// Quantos cartões aparecem empilhados atrás do da frente.
const STACK_DEPTH = 3;
// Arrastar mais que isso (fração da largura) ou rápido passa para o próximo.
const SWIPE_FRACTION = 0.2;
const SWIPE_VELOCITY = 0.45; // px por ms
const DRAG_START = 6; // px antes de decidir se é arraste ou toque

// Posição de cada cartão no baralho. f = 0 é o da frente; f > 0 estão atrás
// (menores e levemente girados); f < 0 saiu pela esquerda. side = 1 ou -1: os de
// trás aparecem alternados à direita e à esquerda, para o baralho ficar centrado.
function getCardStyle(f, side = 1) {
  if (f > STACK_DEPTH + 0.5 || f < -1.5) {
    return { visibility: "hidden", transform: `translateX(${f < 0 ? -120 : 0}%)`, zIndex: 0 };
  }
  if (f <= 0) {
    return {
      transform: `translateX(${f * 115}%) rotate(${f * 8}deg)`,
      // Fica inteiro enquanto sai e só some no fim, sem ficar transparente por cima do próximo.
      opacity: f > -0.6 ? 1 : Math.max(0, (1 + f) / 0.4),
      zIndex: 60
    };
  }
  const depth = Math.min(f, STACK_DEPTH);
  return {
    transform: `translateX(${side * depth * 17}px) rotate(${side * depth * 2.5}deg) scale(${1 - depth * 0.08})`,
    zIndex: 50 - Math.round(f * 10),
    "--dim": Math.min(depth * 0.22, 0.6)
  };
}

// Carrossel "Hoje em Volta Redonda" na tela inicial: baralho de cartões.
// Passar o dedo para a esquerda tira o da frente e traz o próximo; para a direita volta.
export default function TodayStrip({ bars, city, now, onSelectBar }) {
  const items = buildTodayItems(bars, now);
  const [index, setIndex] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const deckRef = useRef(null);
  const gesture = useRef(null);
  const suppressClick = useRef(false);

  const total = items.length;
  const current = Math.min(index, Math.max(total - 1, 0));

  // A lista muda com busca e filtros: não deixar o índice apontar para fora.
  useEffect(() => {
    if (index > total - 1) setIndex(Math.max(total - 1, 0));
  }, [index, total]);

  if (!total) return null;

  const width = deckRef.current?.offsetWidth || 300;

  function go(step) {
    setIndex((value) => Math.min(Math.max(value + step, 0), total - 1));
  }

  function handlePointerDown(event) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    gesture.current = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      velocity: 0,
      mode: "pending"
    };
    suppressClick.current = false;
  }

  function handlePointerMove(event) {
    const g = gesture.current;
    if (!g || g.id !== event.pointerId || g.mode === "scroll") return;
    const dx = event.clientX - g.startX;
    const dy = event.clientY - g.startY;

    if (g.mode === "pending") {
      if (Math.abs(dx) < DRAG_START && Math.abs(dy) < DRAG_START) return;
      // Movimento mais vertical: é rolagem da página, não do baralho.
      if (Math.abs(dy) > Math.abs(dx)) {
        g.mode = "scroll";
        return;
      }
      g.mode = "drag";
      suppressClick.current = true;
      setIsDragging(true);
      try {
        deckRef.current?.setPointerCapture(event.pointerId);
      } catch {
        // sem captura o arraste continua funcionando dentro do baralho
      }
    }

    const elapsed = event.timeStamp - g.lastTime;
    if (elapsed > 0) g.velocity = (event.clientX - g.lastX) / elapsed;
    g.lastX = event.clientX;
    g.lastTime = event.timeStamp;

    // Nas pontas (primeiro/último) o cartão resiste, como um elástico.
    const atEdge = (dx > 0 && current === 0) || (dx < 0 && current === total - 1);
    setDragX(atEdge ? dx * 0.25 : dx);
  }

  function handlePointerEnd(event) {
    const g = gesture.current;
    gesture.current = null;
    if (!g || g.id !== event.pointerId || g.mode !== "drag") return;

    const dx = event.clientX - g.startX;
    const passed = Math.abs(dx) > width * SWIPE_FRACTION || Math.abs(g.velocity) > SWIPE_VELOCITY;
    if (passed) go(dx < 0 ? 1 : -1);
    setDragX(0);
    setIsDragging(false);
  }

  function handleCardClick(item, offset, event) {
    if (suppressClick.current) {
      event.preventDefault();
      suppressClick.current = false;
      return;
    }
    // Tocar num cartão de trás traz ele para frente; no da frente abre o bar.
    if (offset !== 0) {
      setIndex((value) => Math.min(Math.max(value + offset, 0), total - 1));
      return;
    }
    onSelectBar(item.bar);
  }

  function handleKeyDown(event) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      go(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      go(-1);
    }
  }

  const progress = dragX / width;

  return (
    <section className="today-strip" aria-label={t.title(city)}>
      <h2 className="home-section-title">
        {t.title(city)} <span>{total}</span>
      </h2>
      <div
        className={`today-deck${isDragging ? " is-dragging" : ""}${total === 1 ? " is-single" : ""}`}
        ref={deckRef}
        role="group"
        aria-roledescription="carrossel"
        aria-label={t.swipeHint}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onKeyDown={handleKeyDown}
      >
        {items.map((item, i) => {
          const Icon = item.kind === "show" ? Music : BadgePercent;
          const offset = i - current;
          // Cada cartão fica sempre do mesmo lado da pilha (alterna pelo índice).
          const style = getCardStyle(offset + progress, i % 2 === 0 ? 1 : -1);
          const isFront = offset === 0;
          const isHidden = style.visibility === "hidden";
          return (
            <button
              className="today-card"
              type="button"
              key={item.key}
              style={style}
              tabIndex={isFront ? 0 : -1}
              aria-hidden={isFront ? undefined : true}
              aria-label={isFront ? undefined : item.title}
              disabled={isHidden}
              onClick={(event) => handleCardClick(item, offset, event)}
              onDragStart={(event) => event.preventDefault()}
            >
              <img src={item.image} alt="" loading={i - current <= STACK_DEPTH ? "eager" : "lazy"} draggable="false" />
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
      {total > 1 && (
        <div className="today-dots" aria-live="polite">
          <span className="sr-only">{t.position(current + 1, total)}</span>
          {items.map((item, i) => (
            <i key={item.key} className={i === current ? "is-active" : ""} aria-hidden="true" />
          ))}
        </div>
      )}
    </section>
  );
}
