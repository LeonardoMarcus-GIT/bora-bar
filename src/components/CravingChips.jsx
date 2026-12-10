import { header as t } from "../texts/app.js";

// Chips de vontade logo abaixo da busca: um toque filtra os bares
// (Chopp, Petiscos, Música ao vivo, Happy hour, Drinks). Tocar de novo desliga.
// Só aparecem os chips que têm pelo menos um bar.
export default function CravingChips({ items, activeId, onToggle }) {
  if (!items.length) return null;

  return (
    <div className="craving-strip" role="group" aria-label={t.cravingsAria}>
      {items.map((craving) => {
        const Icon = craving.icon;
        const isActive = craving.id === activeId;
        return (
          <button
            className={`craving-chip${isActive ? " is-active" : ""}`}
            type="button"
            key={craving.id}
            aria-pressed={isActive}
            onClick={() => onToggle(craving.id)}
          >
            <Icon size={15} aria-hidden="true" />
            <span>{craving.label}</span>
          </button>
        );
      })}
    </div>
  );
}
