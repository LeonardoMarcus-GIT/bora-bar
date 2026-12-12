// Textos de dias e horários de promoções e eventos (utils/schedule.js).
export const schedule = {
  dayNames: ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"],
  shortDays: ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"],
  everyDay: "Todo dia",
  everyOne: (day, name) => `${day === 0 || day === 6 ? "Todo" : "Toda"} ${name}`,
  dayRun: (first, last) => `${first} a ${last}`,
  dayList: (rest, last) => `${rest} e ${last}`,
  range: (from, to) => `${from} às ${to}`,
  fromOnly: (from) => `a partir das ${from}`,
  untilOnly: (to) => `até ${to}`,
  allDay: "o dia todo",
  recurring: (days, time) => `${days}, ${time}`,
  live: "Rolando agora",
  startsInMinutes: (minutes) => `Começa em ${minutes} min`,
  startsInHours: (hours, rest) => `Começa em ${hours}h${rest ? String(rest).padStart(2, "0") : ""}`
};
