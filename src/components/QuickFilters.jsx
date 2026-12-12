import { SlidersHorizontal, WalletCards, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { filters as t, header as th } from "../texts/app.js";

// Linha de filtros abaixo da busca (12/12/2026, pedido do Marcus): só os três
// mais usados (Aberto agora, Promoção, Perto) e um botão "Filtros", que cabem
// inteiros em 360 px, sem rolar para o lado. "Filtros" abre uma gaveta de baixo
// para cima com o resto: Mais barato e as vontades (Chopp, Petiscos, Música ao
// vivo...). Com algo ligado lá dentro, o botão fica coral e mostra quantos.
// Filtros se somam; vontade é uma por vez (tocar de novo desliga).
// Só texto, sem ícone: fica mais limpo e cabe em 360 px. Em telas estreitas o
// "Filtros" vira só o ícone (com o número quando há algo ligado).
const MAIN_FILTERS = [
  { id: "open", label: t.openShort },
  { id: "promo", label: t.promoShort },
  { id: "near", label: t.nearShort }
];

function Chip({ icon: Icon, label, isActive, onClick, className = "quick-chip" }) {
  return (
    <button
      className={`${className}${isActive ? " is-active" : ""}`}
      type="button"
      aria-pressed={isActive}
      onClick={onClick}
    >
      {Icon && <Icon size={14} aria-hidden="true" />}
      <span>{label}</span>
    </button>
  );
}

function FiltersSheet({
  isCheap,
  onToggleCheap,
  cravingItems,
  activeCravingId,
  onToggleCraving,
  hasExtra,
  onClear,
  resultCount,
  onClose
}) {
  useEffect(() => {
    function onKey(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  return createPortal(
    <div className="filters-overlay" role="presentation" onClick={onClose}>
      <section
        className="filters-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="filters-sheet-title"
        onClick={(event) => event.stopPropagation()}
      >
        <span className="filters-sheet-grip" aria-hidden="true" />
        <header className="filters-sheet-head">
          <h2 id="filters-sheet-title">{t.sheetTitle}</h2>
          <button className="filters-sheet-close" type="button" onClick={onClose} aria-label={t.sheetClose}>
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <h3>{t.sheetPrice}</h3>
        <div className="filters-sheet-chips">
          <Chip
            className="sheet-chip"
            icon={WalletCards}
            label={t.cheap}
            isActive={isCheap}
            onClick={onToggleCheap}
          />
        </div>

        {cravingItems.length > 0 && (
          <>
            <h3>{t.sheetCravings}</h3>
            <div className="filters-sheet-chips">
              {cravingItems.map((craving) => (
                <Chip
                  className="sheet-chip"
                  key={craving.id}
                  icon={craving.icon}
                  label={craving.label}
                  isActive={craving.id === activeCravingId}
                  onClick={() => onToggleCraving(craving.id)}
                />
              ))}
            </div>
          </>
        )}

        <footer className="filters-sheet-foot">
          <button className="filters-sheet-clear" type="button" onClick={onClear} disabled={!hasExtra}>
            {t.sheetClear}
          </button>
          <button className="filters-sheet-show" type="button" onClick={onClose}>
            {t.sheetShow(resultCount)}
          </button>
        </footer>
      </section>
    </div>,
    document.body
  );
}

export default function QuickFilters({
  activeFilters = [],
  onToggleFilter,
  cravingItems = [],
  activeCravingId = "",
  onToggleCraving,
  resultCount = 0
}) {
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  if (!onToggleFilter) return null;

  const isCheap = activeFilters.includes("cheap");
  const extraCount = (isCheap ? 1 : 0) + (activeCravingId ? 1 : 0);

  function clearExtra() {
    if (isCheap) onToggleFilter("cheap");
    if (activeCravingId) onToggleCraving?.(activeCravingId);
  }

  return (
    <div className="quick-filters" role="group" aria-label={th.quickFiltersAria}>
      {MAIN_FILTERS.map((filter) => (
        <Chip
          key={filter.id}
          label={filter.label}
          isActive={activeFilters.includes(filter.id)}
          onClick={() => onToggleFilter(filter.id)}
        />
      ))}
      <button
        className={`quick-more${extraCount ? " is-active" : ""}`}
        type="button"
        aria-haspopup="dialog"
        aria-label={t.moreAria(extraCount)}
        onClick={() => setIsSheetOpen(true)}
      >
        <SlidersHorizontal size={15} aria-hidden="true" />
        <span className="quick-more-label">{t.more}</span>
        {extraCount > 0 && <b>{extraCount}</b>}
      </button>

      {isSheetOpen && (
        <FiltersSheet
          isCheap={isCheap}
          onToggleCheap={() => onToggleFilter("cheap")}
          cravingItems={cravingItems}
          activeCravingId={activeCravingId}
          onToggleCraving={onToggleCraving}
          hasExtra={extraCount > 0}
          onClear={clearExtra}
          resultCount={resultCount}
          onClose={() => setIsSheetOpen(false)}
        />
      )}
    </div>
  );
}
