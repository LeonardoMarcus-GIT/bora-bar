import { describeRecurring, formatClock, formatDateClock } from "../utils/schedule.js";
import { timed as t } from "../texts/dashboard.js";

// Campos de data e horário do painel, pensados para o dono no celular:
// botões grandes para os casos comuns (dias da semana, Hoje/Amanhã/Sex/Sáb,
// 18h/19h/20h/22h) e o calendário/relógio do próprio celular para o resto.
// Datas no formato do <input type="datetime-local">: "2026-12-19T20:00".

const SUGGESTED_TIMES = ["18:00", "19:00", "20:00", "22:00"];
// Ordem dos botões: segunda a domingo (0 = domingo).
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

function pad(value) {
  return String(value).padStart(2, "0");
}

function toDateKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function fromDateKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

// Monta início e fim a partir de dia + hora de início + hora de fim (opcional).
// Fim antes do início = termina no dia seguinte (show das 22h às 2h).
export function buildDateRange(dateKey, startTime, endTime) {
  if (!dateKey || !startTime) return { startsAt: "", endsAt: "" };
  const startsAt = `${dateKey}T${startTime}`;
  if (!endTime) return { startsAt, endsAt: "" };
  let endKey = dateKey;
  if (endTime <= startTime) {
    const next = fromDateKey(dateKey);
    next.setDate(next.getDate() + 1);
    endKey = toDateKey(next);
  }
  return { startsAt, endsAt: `${endKey}T${endTime}` };
}

// Atalhos de dia: Hoje, Amanhã e a próxima sexta e o próximo sábado.
function getDayShortcuts(now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const shortcuts = [
    { key: toDateKey(today), label: t.today },
    { key: toDateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)), label: t.tomorrow }
  ];
  [5, 6].forEach((weekday) => {
    const date = new Date(today);
    date.setDate(today.getDate() + ((weekday - today.getDay() + 7) % 7));
    const key = toDateKey(date);
    if (shortcuts.some((item) => item.key === key)) return;
    shortcuts.push({ key, label: `${t.shortDays[weekday]} ${date.getDate()}` });
  });
  return shortcuts;
}

function TimeChoice({ label, value, onChange, optional = false, noneLabel }) {
  return (
    <div className="schedule-group">
      <span className="schedule-label">{label}</span>
      <div className="schedule-chips">
        {SUGGESTED_TIMES.map((time) => (
          <button
            type="button"
            key={time}
            className={`schedule-chip ${value === time ? "is-selected" : ""}`}
            aria-pressed={value === time}
            onClick={() => onChange(time)}
          >
            {formatClock(time)}
          </button>
        ))}
      </div>
      <div className="schedule-row">
        {optional && (
          <button
            type="button"
            className={`schedule-chip ${!value ? "is-selected" : ""}`}
            aria-pressed={!value}
            onClick={() => onChange("")}
          >
            {noneLabel}
          </button>
        )}
        <input
          className="schedule-time"
          type="time"
          step="300"
          value={value}
          aria-label={t.otherTime(label)}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    </div>
  );
}

// "Vai aparecer: Toda terça, 18h às 20h".
function SchedulePreview({ text }) {
  if (!text) return null;
  return (
    <p className="schedule-preview">
      {t.previewLabel} <strong>{text}</strong>
    </p>
  );
}

// Promoção que se repete: dias da semana + horário do dia.
export function WeekdayScheduleFields({ weekdays, dailyStart, dailyEnd, onChange }) {
  const selected = new Set(weekdays ?? []);

  function toggleDay(day) {
    const next = new Set(selected);
    if (next.has(day)) next.delete(day);
    else next.add(day);
    onChange({ weekdays: [...next].sort((a, b) => a - b) });
  }

  return (
    <div className="schedule-fields">
      <div className="schedule-group">
        <span className="schedule-label">{t.whichDays}</span>
        <div className="schedule-days" role="group" aria-label={t.whichDays}>
          {WEEK_ORDER.map((day) => (
            <button
              type="button"
              key={day}
              className={`schedule-day ${selected.has(day) ? "is-selected" : ""}`}
              aria-pressed={selected.has(day)}
              aria-label={t.dayNames[day]}
              onClick={() => toggleDay(day)}
            >
              {t.shortDays[day]}
            </button>
          ))}
        </div>
      </div>
      <TimeChoice
        label={t.startsAt}
        value={dailyStart}
        optional
        noneLabel={t.allDay}
        onChange={(value) => onChange({ dailyStart: value })}
      />
      <TimeChoice
        label={t.endsAt}
        value={dailyEnd}
        optional
        noneLabel={t.untilClose}
        onChange={(value) => onChange({ dailyEnd: value })}
      />
      <SchedulePreview
        text={selected.size ? describeRecurring({ weekdays: [...selected], dailyStart, dailyEnd }) : ""}
      />
      {!selected.size && <p className="schedule-warning">{t.pickDays}</p>}
      <p className="pnl-hint">{t.recurringHint}</p>
    </div>
  );
}

// "Sáb 19/12, 20h às 23h" / "Hoje, a partir das 20h".
function describeOneTime(startsAt, endsAt, now = new Date()) {
  const start = startsAt ? new Date(startsAt) : null;
  if (!start || Number.isNaN(start.getTime())) return "";
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(start) - startOfDay(now)) / 86400000);
  const day =
    days === 0
      ? t.today
      : days === 1
        ? t.tomorrow
        : `${t.shortDays[start.getDay()]} ${pad(start.getDate())}/${pad(start.getMonth() + 1)}`;
  const end = endsAt ? new Date(endsAt) : null;
  const time = end && !Number.isNaN(end.getTime())
    ? t.range(formatDateClock(start), formatDateClock(end))
    : t.fromOnly(formatDateClock(start));
  return `${day}, ${time}`;
}

// Data única (evento ou promoção de um dia): dia + início + fim opcional.
export function DateTimeFields({ startsAt, endsAt, onChange, noEndLabel, hint }) {
  const now = new Date();
  const dateKey = (startsAt ?? "").slice(0, 10);
  const startTime = (startsAt ?? "").slice(11, 16);
  const endTime = (endsAt ?? "").slice(11, 16);
  const shortcuts = getDayShortcuts(now);
  const isPast = dateKey && dateKey < toDateKey(now);

  function update(next) {
    onChange(
      buildDateRange(
        next.dateKey ?? dateKey,
        next.startTime ?? (startTime || "20:00"),
        next.endTime ?? endTime
      )
    );
  }

  return (
    <div className="schedule-fields">
      <div className="schedule-group">
        <span className="schedule-label">{t.whichDay}</span>
        <div className="schedule-chips">
          {shortcuts.map((item) => (
            <button
              type="button"
              key={item.key}
              className={`schedule-chip ${dateKey === item.key ? "is-selected" : ""}`}
              aria-pressed={dateKey === item.key}
              onClick={() => update({ dateKey: item.key })}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="schedule-row">
          <input
            className="schedule-date"
            type="date"
            value={dateKey}
            min={toDateKey(now)}
            aria-label={t.otherDay}
            onChange={(event) => event.target.value && update({ dateKey: event.target.value })}
          />
        </div>
      </div>
      <TimeChoice
        label={t.startsAt}
        value={startTime}
        onChange={(value) => value && update({ startTime: value })}
      />
      <TimeChoice
        label={t.endsAt}
        value={endTime}
        optional
        noneLabel={noEndLabel}
        onChange={(value) => update({ endTime: value })}
      />
      <SchedulePreview text={describeOneTime(startsAt, endsAt, now)} />
      {isPast && <p className="schedule-warning">{t.pastDate}</p>}
      {hint && <p className="pnl-hint">{hint}</p>}
    </div>
  );
}
