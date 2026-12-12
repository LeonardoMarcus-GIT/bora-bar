import { useMemo, useState } from "react";
import { BadgePercent, ChevronRight, Clock3, List, LocateFixed, Map as MapIcon, MapPin, MapPinned, Navigation, Search, Store, TrendingUp, UtensilsCrossed } from "lucide-react";
import QuickFilters from "./QuickFilters.jsx";
import logoSrc from "../assets/bora-bar-icon.png";
import { normalizeText } from "../utils/format.js";
import { parseSearchQuery, textMatchesQuery } from "../utils/search.js";
import { formatDistanceKm } from "../utils/geo.js";
import { header as t } from "../texts/app.js";

export default function AppHeader({
  hasLocation,
  isLoading,
  isUsingProfileLocation,
  locationStatus,
  onRequestLocation,
  searchTerm,
  onSearchChange,
  onSearchSelect,
  resultCount,
  searchSuggestions = [],
  menuMatchCount = 0,
  summaryLabel,
  title,
  hasPromotions = false,
  onPromotions,
  cravingItems = [],
  activeCravingId = "",
  onToggleCraving,
  activeFilters = [],
  onToggleFilter,
  recentSearches = [],
  popularSearches = [],
  onCommitSearch,
  onClearRecent,
  viewMode = "list",
  onViewModeChange
}) {
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);
  const isLoadingLocation = locationStatus === "loading";
  const locationLabel = isLoadingLocation
    ? t.locationLoading
    : hasLocation
      ? t.locationRefresh
      : isUsingProfileLocation
        ? t.locationUseGps
        : t.locationUse;
  const normalizedSearch = normalizeText(searchTerm.trim());
  const visibleSuggestions = useMemo(() => {
    const terms = parseSearchQuery(searchTerm);
    // Itens do cardápio só pelo nome do item; bar, bairro e cidade como antes.
    const matches = terms.length
      ? searchSuggestions.filter((suggestion) =>
          textMatchesQuery(
            suggestion.type === "item"
              ? suggestion.label
              : `${suggestion.label} ${suggestion.detail ?? ""} ${suggestion.typeLabel ?? ""}`,
            terms
          )
        )
      : searchSuggestions;

    // Primeira opção: ver todos os bares que têm o que foi digitado no cardápio.
    const menuQuery =
      menuMatchCount > 0
        ? [{
            type: "menu-query",
            value: searchTerm.trim(),
            label: t.menuQueryLabel(searchTerm.trim()),
            detail: t.menuQueryDetail(menuMatchCount),
            count: menuMatchCount
          }]
        : [];

    return [...menuQuery, ...matches].slice(0, 6);
  }, [menuMatchCount, searchTerm, searchSuggestions]);
  const shouldShowSuggestions =
    isSuggestionsOpen && normalizedSearch.length >= 2 && visibleSuggestions.length > 0;
  // Busca vazia e tocada: buscas recentes e as mais procuradas.
  const shouldShowStarters =
    isSuggestionsOpen &&
    normalizedSearch.length === 0 &&
    (recentSearches.length > 0 || popularSearches.length > 0 || cravingItems.length > 0);
  const isPanelOpen = shouldShowSuggestions || shouldShowStarters;

  function handleSuggestionSelect(suggestion) {
    onSearchSelect?.(suggestion);
    onCommitSearch?.(suggestion.type === "bar" ? "" : suggestion.value);
    setIsSuggestionsOpen(false);
  }

  // Recente ou popular: preenche a busca, guarda e fecha o teclado para mostrar a lista.
  function handleStarterSelect(term) {
    onSearchChange(term);
    onCommitSearch?.(term);
    setIsSuggestionsOpen(false);
    document.activeElement?.blur?.();
  }

  // Vontade (Chopp, Petiscos...) tocada nas sugestões: liga o filtro e fecha.
  function handleCravingSelect(cravingId) {
    if (cravingId !== activeCravingId) onToggleCraving?.(cravingId);
    setIsSuggestionsOpen(false);
    document.activeElement?.blur?.();
  }

  return (
    <header className="app-header">
      <div className="app-topbar">
        <div className="brand-lockup">
          <span className="brand-logo-slot" aria-label={t.logoAria}>
            <img src={logoSrc} alt={t.brandName} />
          </span>
          <div className="brand-copy">
            <h1>{t.brandName}</h1>
            <p className="brand-kicker">{t.kicker}</p>
          </div>
        </div>
        {/* Atalho para as promoções de hoje (o pontinho aparece quando há alguma no ar). */}
        <button
          className={`icon-action promo-shortcut${hasPromotions ? " has-dot" : ""}`}
          type="button"
          onClick={onPromotions}
          aria-label={t.promotionsShortcut}
          title={t.promotionsShortcut}
        >
          <BadgePercent size={19} aria-hidden="true" />
        </button>
      </div>

      <div className="home-hello">
        <p>{t.greeting(new Date().getHours())}</p>
        <h2>{title ?? t.title}</h2>
      </div>

      <form
        className={`search-box ${isPanelOpen ? "has-suggestions" : ""}`}
        role="search"
        onSubmit={(event) => {
          // "Ir" do teclado do celular: guarda a busca e fecha o teclado.
          event.preventDefault();
          onCommitSearch?.(searchTerm);
          setIsSuggestionsOpen(false);
          event.currentTarget.querySelector("input")?.blur();
        }}
      >
        <Search size={20} aria-hidden="true" />
        <input
          type="search"
          value={searchTerm}
          onChange={(event) => {
            onSearchChange(event.target.value);
            setIsSuggestionsOpen(true);
          }}
          onFocus={() => setIsSuggestionsOpen(true)}
          onBlur={() => window.setTimeout(() => setIsSuggestionsOpen(false), 120)}
          placeholder={t.searchPlaceholder}
          aria-label={t.searchAria}
          aria-expanded={shouldShowSuggestions}
          aria-controls="search-suggestions"
          autoComplete="off"
          enterKeyHint="search"
        />
        <button
          className={`search-location-action ${hasLocation ? "is-active" : ""}`}
          type="button"
          onClick={onRequestLocation}
          disabled={isLoadingLocation}
          aria-label={locationLabel}
          title={locationLabel}
        >
          {hasLocation ? (
            <Navigation size={17} aria-hidden="true" />
          ) : (
            <LocateFixed size={17} aria-hidden="true" />
          )}
        </button>

        {shouldShowSuggestions && (
          <div className="search-suggestions" id="search-suggestions" role="listbox">
            {visibleSuggestions.map((suggestion) => (
              <button
                className={`search-suggestion${suggestion.type === "menu-query" ? " is-menu-query" : ""}`}
                type="button"
                key={`${suggestion.type}-${suggestion.value}`}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => handleSuggestionSelect(suggestion)}
                role="option"
              >
                {suggestion.type === "bar" ? (
                  <Store size={16} aria-hidden="true" />
                ) : suggestion.type === "menu-query" ? (
                  <Search size={16} aria-hidden="true" />
                ) : suggestion.type === "item" ? (
                  <UtensilsCrossed size={16} aria-hidden="true" />
                ) : (
                  <MapPinned size={16} aria-hidden="true" />
                )}
                <span>
                  <strong>{suggestion.label}</strong>
                  {suggestion.type === "menu-query" ? (
                    // Número de bares em destaque coral: "5 bares com isso no cardápio".
                    <small>
                      <b className="search-suggestion-count">{suggestion.count}</b>
                      {t.menuQueryDetail(suggestion.count)}
                    </small>
                  ) : (
                    <small>{suggestion.detail}</small>
                  )}
                </span>
                {suggestion.type === "menu-query" ? (
                  <em className="search-suggestion-action">
                    {t.menuQueryAction}
                    <ChevronRight size={15} aria-hidden="true" />
                  </em>
                ) : suggestion.type === "item" ? (
                  // Item do cardápio: o preço à direita; em vários bares, o menor ("a partir de").
                  <em className="search-suggestion-price">
                    {suggestion.count > 1 && suggestion.priceLabel && <small>{t.priceFrom}</small>}
                    {suggestion.priceLabel ||
                      (Number.isFinite(suggestion.distanceKm) ? formatDistanceKm(suggestion.distanceKm) : "")}
                  </em>
                ) : (
                  <em>
                    {Number.isFinite(suggestion.distanceKm)
                      ? formatDistanceKm(suggestion.distanceKm)
                      : suggestion.typeLabel}
                  </em>
                )}
              </button>
            ))}
          </div>
        )}

        {shouldShowStarters && (
          <div className="search-suggestions search-starters" id="search-suggestions">
            {cravingItems.length > 0 && (
              <>
                <div className="search-starters-head">
                  <span>{t.cravingsTitle}</span>
                </div>
                <div className="search-popular search-cravings">
                  {cravingItems.map((craving) => {
                    const Icon = craving.icon;
                    return (
                      <button
                        type="button"
                        key={`craving-${craving.id}`}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => handleCravingSelect(craving.id)}
                      >
                        <Icon size={14} aria-hidden="true" />
                        {craving.label}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
            {recentSearches.length > 0 && (
              <>
                <div className="search-starters-head">
                  <span>{t.recentTitle}</span>
                  <button
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={onClearRecent}
                  >
                    {t.clearRecent}
                  </button>
                </div>
                {recentSearches.map((term) => (
                  <button
                    className="search-suggestion search-recent"
                    type="button"
                    key={`recent-${term}`}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => handleStarterSelect(term)}
                  >
                    <Clock3 size={16} aria-hidden="true" />
                    <span><strong>{term}</strong></span>
                  </button>
                ))}
              </>
            )}
            {popularSearches.length > 0 && (
              <>
                <div className="search-starters-head">
                  <span>{t.popularTitle}</span>
                </div>
                <div className="search-popular">
                  {popularSearches.map((term) => (
                    <button
                      type="button"
                      key={`popular-${term}`}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => handleStarterSelect(term)}
                    >
                      <TrendingUp size={14} aria-hidden="true" />
                      {term}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </form>

      <QuickFilters
        activeFilters={activeFilters}
        onToggleFilter={onToggleFilter}
        cravingItems={cravingItems}
        activeCravingId={activeCravingId}
        onToggleCraving={onToggleCraving}
        resultCount={resultCount}
      />

      <div className="location-summary" aria-live="polite">
        <MapPin size={18} aria-hidden="true" />
        <span>
          {isLoading ? t.loadingBars : summaryLabel ?? t.barsFound(resultCount)}
        </span>
        {onViewModeChange && (
          <div className="view-toggle" role="group" aria-label={t.viewAria}>
            <button
              type="button"
              className={viewMode === "list" ? "is-active" : ""}
              aria-pressed={viewMode === "list"}
              onClick={() => onViewModeChange("list")}
            >
              <List size={15} aria-hidden="true" />
              {t.viewList}
            </button>
            <button
              type="button"
              className={viewMode === "map" ? "is-active" : ""}
              aria-pressed={viewMode === "map"}
              onClick={() => onViewModeChange("map")}
            >
              <MapIcon size={15} aria-hidden="true" />
              {t.viewMap}
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
