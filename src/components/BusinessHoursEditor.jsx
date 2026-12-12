import { Clock3, Plus, X } from "lucide-react";
import { useEffect, useState } from "react";
import { parseOpeningDays } from "../utils/openingHours.js";
import { hours as t } from "../texts/dashboard.js";

// Editor de horário. Usado no painel do dono e no cadastro "Tenho um bar".
// Aceita horários diferentes por dia (12/12/2026): cada "horário" tem os seus dias
// e abre/fecha, e o texto gravado junta tudo com "|":
// "Seg a Qui: 17h-0h | Sex e Sáb: 17h-2h". utils/openingHours.js lê esse texto
// para calcular "aberto agora". Dia sem horário = fechado.

const WEEK_DAYS = [
  { id: "mon", label: "Seg" },
  { id: "tue", label: "Ter" },
  { id: "wed", label: "Qua" },
  { id: "thu", label: "Qui" },
  { id: "fri", label: "Sex" },
  { id: "sat", label: "Sáb" },
  { id: "sun", label: "Dom" }
];
const ALL_DAY_IDS = WEEK_DAYS.map((day) => day.id);
const MAX_SEGMENTS = 4;

function toTimeInput(hours, minutes) {
  return `${String(Number(hours)).padStart(2, "0")}:${String(Number(minutes ?? 0)).padStart(2, "0")}`;
}

function toHoursLabel(time, fallback) {
  const [hours, minutes] = (time || fallback).split(":");
  return minutes && minutes !== "00" ? `${Number(hours)}h${minutes}` : `${Number(hours)}h`;
}

function parseSegment(text) {
  const match = text.match(
    /(\d{1,2})(?:h|:)(\d{2})?h?\s*(?:às|as|a|-|–)\s*(\d{1,2})(?:h|:)?(\d{2})?/i
  );
  const firstDigit = text.search(/\d/);
  const dayText = firstDigit === -1 ? text : text.slice(0, firstDigit).replace(/[:\s]+$/, "");
  const dayIndexes = dayText.trim() ? parseOpeningDays(dayText) : [];
  // WEEK_DAYS começa na segunda; Date.getDay() começa no domingo.
  const days = WEEK_DAYS.filter((_, index) => dayIndexes.includes((index + 1) % 7)).map(
    (day) => day.id
  );

  return {
    days: days.length ? days : ALL_DAY_IDS,
    opensAt: match ? toTimeInput(match[1], match[2]) : "16:00",
    closesAt: match ? toTimeInput(match[3], match[4]) : "01:00"
  };
}

function parseHours(hours) {
  const parts = String(hours ?? "")
    .split("|")
    .map((part) => part.trim())
    .filter((part) => /\d/.test(part));
  if (!parts.length) return [{ days: ALL_DAY_IDS, opensAt: "16:00", closesAt: "01:00" }];

  // Um dia só pode estar em um horário: se repetir, vale o primeiro.
  const used = new Set();
  return parts.map((part) => {
    const segment = parseSegment(part);
    const days = segment.days.filter((day) => !used.has(day));
    days.forEach((day) => used.add(day));
    return { ...segment, days };
  });
}

// "Seg a Qui", "Sex e Sáb", "Seg, Qua e Sex", "Todos os dias".
function formatDays(days) {
  if (days.length === WEEK_DAYS.length) return "Todos os dias";
  const indexes = WEEK_DAYS.map((day, index) => (days.includes(day.id) ? index : -1)).filter(
    (index) => index >= 0
  );
  const runs = [];
  indexes.forEach((index) => {
    const last = runs[runs.length - 1];
    if (last && index === last[1] + 1) last[1] = index;
    else runs.push([index, index]);
  });
  const parts = runs.flatMap(([start, end]) =>
    end - start >= 2
      ? [`${WEEK_DAYS[start].label} a ${WEEK_DAYS[end].label}`]
      : WEEK_DAYS.slice(start, end + 1).map((day) => day.label)
  );
  if (parts.length === 1) return parts[0];
  return `${parts.slice(0, -1).join(", ")} e ${parts[parts.length - 1]}`;
}

function formatSegment({ days, opensAt, closesAt }) {
  return `${formatDays(days)}: ${toHoursLabel(opensAt, "16:00")}-${toHoursLabel(closesAt, "01:00")}`;
}

function formatBusinessHours(segments) {
  const filled = segments.filter((segment) => segment.days.length);
  if (!filled.length) return "Horário a confirmar";
  return filled.map(formatSegment).join(" | ");
}

export default function BusinessHoursEditor({ value, onChange }) {
  const [segments, setSegments] = useState(() => parseHours(value));

  useEffect(() => {
    // Só relê quando o texto vem de fora (outro bar, dados recarregados).
    setSegments((current) =>
      formatBusinessHours(current) === value ? current : parseHours(value)
    );
  }, [value]);

  function commit(nextSegments) {
    setSegments(nextSegments);
    onChange(formatBusinessHours(nextSegments));
  }

  function updateSegment(index, patch) {
    commit(segments.map((segment, i) => (i === index ? { ...segment, ...patch } : segment)));
  }

  // Tocar num dia que está em outro horário traz o dia para este.
  function toggleDay(index, dayId) {
    const isMine = segments[index].days.includes(dayId);
    commit(
      segments.map((segment, i) => {
        if (i === index) {
          return {
            ...segment,
            days: isMine ? segment.days.filter((id) => id !== dayId) : [...segment.days, dayId]
          };
        }
        return isMine ? segment : { ...segment, days: segment.days.filter((id) => id !== dayId) };
      })
    );
  }

  function toggleAll(index) {
    const othersDays = segments.flatMap((segment, i) => (i === index ? [] : segment.days));
    const free = ALL_DAY_IDS.filter((day) => !othersDays.includes(day));
    const hasAllFree = free.every((day) => segments[index].days.includes(day));
    updateSegment(index, { days: hasAllFree ? [] : free });
  }

  function addSegment() {
    const usedDays = segments.flatMap((segment) => segment.days);
    const last = segments[segments.length - 1];
    // Sugestão comum: sexta e sábado até mais tarde.
    const suggestion = ALL_DAY_IDS.filter((day) => !usedDays.includes(day));
    const nextSegment = {
      days: suggestion,
      opensAt: last.opensAt,
      closesAt: "02:00"
    };
    if (!suggestion.length) {
      // Tudo já tem horário: leva sexta e sábado para o novo.
      commit([
        ...segments.map((segment) => ({
          ...segment,
          days: segment.days.filter((day) => day !== "fri" && day !== "sat")
        })),
        { ...nextSegment, days: ["fri", "sat"] }
      ]);
      return;
    }
    commit([...segments, nextSegment]);
  }

  function removeSegment(index) {
    commit(segments.filter((_, i) => i !== index));
  }

  const closedDays = ALL_DAY_IDS.filter(
    (day) => !segments.some((segment) => segment.days.includes(day))
  );

  return (
    <section className="business-hours-editor">
      <div className="hours-editor-heading">
        <div>
          <span>{t.title}</span>
          <small>{formatBusinessHours(segments)}</small>
          {closedDays.length > 0 && closedDays.length < WEEK_DAYS.length && (
            <small className="hours-closed">{t.closedOn(formatDays(closedDays))}</small>
          )}
        </div>
        <Clock3 size={20} aria-hidden="true" />
      </div>

      {segments.map((segment, index) => {
        const othersDays = segments.flatMap((other, i) => (i === index ? [] : other.days));
        const free = ALL_DAY_IDS.filter((day) => !othersDays.includes(day));
        const allSelected = free.length > 0 && free.every((day) => segment.days.includes(day));
        return (
          <div
            className={`hours-segment ${segments.length > 1 ? "is-multiple" : ""}`}
            key={index}
          >
            {segments.length > 1 && (
              <div className="hours-segment-title">
                <strong>{t.segmentTitle(index + 1)}</strong>
                <button type="button" onClick={() => removeSegment(index)} aria-label={t.removeSegment}>
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            )}
            <div className="hours-days" role="group" aria-label={t.daysAria}>
              <button
                className={allSelected ? "is-active" : ""}
                type="button"
                onClick={() => toggleAll(index)}
              >
                {t.all}
              </button>
              {WEEK_DAYS.map((day) => {
                const isActive = segment.days.includes(day.id);
                const isTaken = !isActive && othersDays.includes(day.id);
                return (
                  <button
                    className={isActive ? "is-active" : isTaken ? "is-taken" : ""}
                    type="button"
                    key={day.id}
                    aria-pressed={isActive}
                    title={isTaken ? t.dayTaken : undefined}
                    onClick={() => toggleDay(index, day.id)}
                  >
                    {day.label}
                  </button>
                );
              })}
            </div>

            <div className="hours-time-fields">
              <label>
                <span>{t.opens}</span>
                <input
                  type="time"
                  value={segment.opensAt}
                  onChange={(event) => updateSegment(index, { opensAt: event.target.value })}
                />
              </label>
              <label>
                <span>{t.closes}</span>
                <input
                  type="time"
                  value={segment.closesAt}
                  onChange={(event) => updateSegment(index, { closesAt: event.target.value })}
                />
              </label>
            </div>
          </div>
        );
      })}

      {segments.length < MAX_SEGMENTS && (
        <button className="hours-add" type="button" onClick={addSegment}>
          <Plus size={16} aria-hidden="true" />
          {segments.length === 1 ? t.addFirstSegment : t.addSegment}
        </button>
      )}
    </section>
  );
}
