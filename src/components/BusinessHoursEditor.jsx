import { Clock3 } from "lucide-react";
import { useEffect, useState } from "react";
import { parseOpeningDays } from "../utils/openingHours.js";
import { hours as t } from "../texts/dashboard.js";

// Editor de horário (dias + abre/fecha). Usado no painel do dono e no cadastro
// "Tenho um bar". Grava o texto "Seg, Ter: 16h-1h" / "Todos os dias: 18h-2h",
// que utils/openingHours.js lê para calcular "aberto agora".

const WEEK_DAYS = [
  { id: "mon", label: "Seg" },
  { id: "tue", label: "Ter" },
  { id: "wed", label: "Qua" },
  { id: "thu", label: "Qui" },
  { id: "fri", label: "Sex" },
  { id: "sat", label: "Sáb" },
  { id: "sun", label: "Dom" }
];

function toTimeInput(hours, minutes) {
  return `${String(Number(hours)).padStart(2, "0")}:${String(Number(minutes ?? 0)).padStart(2, "0")}`;
}

function toHoursLabel(time, fallback) {
  const [hours, minutes] = (time || fallback).split(":");
  return minutes && minutes !== "00" ? `${hours}h${minutes}` : `${hours}h`;
}

function parseHours(hours) {
  const text = String(hours ?? "");
  const match = text.match(
    /(\d{1,2})(?:h|:)(\d{2})?h?\s*(?:às|as|a|-)\s*(\d{1,2})(?:h|:)(\d{2})?/i
  );
  // Só o primeiro trecho (antes de "|") é editável aqui; dias vêm do mesmo
  // leitor usado para calcular "aberto agora".
  const firstSegment = text.split("|")[0];
  const firstDigit = firstSegment.search(/\d/);
  const dayText =
    firstDigit === -1 ? "" : firstSegment.slice(0, firstDigit).replace(/[:\s]+$/, "");
  const dayIndexes = dayText.trim() ? parseOpeningDays(dayText) : [];
  // WEEK_DAYS começa na segunda; Date.getDay() começa no domingo.
  const selectedDays = WEEK_DAYS.filter((_, index) =>
    dayIndexes.includes((index + 1) % 7)
  ).map((day) => day.id);

  return {
    days: selectedDays.length ? selectedDays : WEEK_DAYS.map((day) => day.id),
    opensAt: match ? toTimeInput(match[1], match[2]) : "16:00",
    closesAt: match ? toTimeInput(match[3], match[4]) : "01:00"
  };
}

function formatBusinessHours({ days, opensAt, closesAt }) {
  if (!days.length) {
    return "Horário a confirmar";
  }

  const dayLabels = WEEK_DAYS.filter((day) => days.includes(day.id)).map(
    (day) => day.label
  );
  const dayText = days.length === WEEK_DAYS.length ? "Todos os dias" : dayLabels.join(", ");
  return `${dayText}: ${toHoursLabel(opensAt, "16:00")}-${toHoursLabel(closesAt, "01:00")}`;
}

export default function BusinessHoursEditor({ value, onChange }) {
  const [schedule, setSchedule] = useState(() => parseHours(value));

  useEffect(() => {
    setSchedule(parseHours(value));
  }, [value]);

  function updateSchedule(patch) {
    setSchedule((currentSchedule) => {
      const nextSchedule = { ...currentSchedule, ...patch };
      onChange(formatBusinessHours(nextSchedule));
      return nextSchedule;
    });
  }

  function toggleDay(dayId) {
    updateSchedule({
      days: schedule.days.includes(dayId)
        ? schedule.days.filter((id) => id !== dayId)
        : [...schedule.days, dayId]
    });
  }

  const allDaysSelected = schedule.days.length === WEEK_DAYS.length;

  return (
    <section className="business-hours-editor">
      <div className="hours-editor-heading">
        <div>
          <span>{t.title}</span>
          <small>{formatBusinessHours(schedule)}</small>
        </div>
        <Clock3 size={20} aria-hidden="true" />
      </div>

      <div className="hours-days" role="group" aria-label={t.daysAria}>
        <button
          className={allDaysSelected ? "is-active" : ""}
          type="button"
          onClick={() =>
            updateSchedule({ days: allDaysSelected ? [] : WEEK_DAYS.map((day) => day.id) })
          }
        >
          {t.all}
        </button>
        {WEEK_DAYS.map((day) => (
          <button
            className={schedule.days.includes(day.id) ? "is-active" : ""}
            type="button"
            key={day.id}
            onClick={() => toggleDay(day.id)}
          >
            {day.label}
          </button>
        ))}
      </div>

      <div className="hours-time-fields">
        <label>
          <span>{t.opens}</span>
          <input
            type="time"
            value={schedule.opensAt}
            onChange={(event) => updateSchedule({ opensAt: event.target.value })}
          />
        </label>
        <label>
          <span>{t.closes}</span>
          <input
            type="time"
            value={schedule.closesAt}
            onChange={(event) => updateSchedule({ closesAt: event.target.value })}
          />
        </label>
      </div>
    </section>
  );
}
