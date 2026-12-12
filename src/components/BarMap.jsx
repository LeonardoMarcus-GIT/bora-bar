import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { BadgePercent, ChevronRight, X } from "lucide-react";
import StatusBadge from "./StatusBadge.jsx";
import { formatDistanceKm } from "../utils/geo.js";
import { barMap as t } from "../texts/app.js";

// Mapa do OpenStreetMap (sem chave). Fica escuro, no tom do app, por um filtro no CSS
// (.bar-map-tiles em descoberta.css).
const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}

function pinIcon(bar, isSelected) {
  const state = bar.isOpen ? "is-open" : "is-closed";
  return L.divIcon({
    className: "",
    // Foto como fundo (com <img> o Leaflet distorce o tamanho dentro do pino).
    html: `<span class="map-pin ${state}${isSelected ? " is-selected" : ""}"><i style="background-image:url(&quot;${escapeHtml(encodeURI(bar.image ?? ""))}&quot;)"></i></span>`,
    iconSize: isSelected ? [52, 52] : [40, 40],
    iconAnchor: isSelected ? [26, 26] : [20, 20]
  });
}

const userIcon = L.divIcon({
  className: "",
  html: '<span class="map-user-dot"></span>',
  iconSize: [20, 20],
  iconAnchor: [10, 10]
});

// Mapa com os bares da lista (respeita busca, filtros e chips).
// Tocar no pino mostra um cartão embaixo; o cartão abre a página do bar.
export default function BarMap({ bars, userLocation, onSelectBar }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const [selectedId, setSelectedId] = useState("");
  const mappedBars = useMemo(() => bars.filter((bar) => bar.hasCoordinates), [bars]);
  const selectedBar = mappedBars.find((bar) => bar.id === selectedId) ?? null;
  const missingCount = bars.length - mappedBars.length;

  // Cria o mapa uma vez.
  useEffect(() => {
    const map = L.map(containerRef.current, {
      zoomControl: false,
      attributionControl: true,
      scrollWheelZoom: false
    });
    L.tileLayer(TILE_URL, { attribution: TILE_ATTRIBUTION, maxZoom: 19, className: "bar-map-tiles" }).addTo(map);
    L.control.zoom({ position: "topright" }).addTo(map);
    map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
    map.on("click", () => setSelectedId(""));
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    // O mapa nasce dentro de uma tela que ainda está se ajustando: recalcula o tamanho.
    const timer = window.setTimeout(() => map.invalidateSize(), 120);
    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Enquadra os bares (e a pessoa, se tiver localização) quando a lista muda.
  const barsKey = mappedBars.map((bar) => bar.id).join(",");
  const userKey = userLocation ? `${userLocation.latitude},${userLocation.longitude}` : "";
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const points = mappedBars.map((bar) => [bar.latitude, bar.longitude]);
    if (userLocation) points.push([userLocation.latitude, userLocation.longitude]);
    if (!points.length) {
      map.setView([-22.5202, -44.0996], 13);
    } else if (points.length === 1) {
      map.setView(points[0], 15);
    } else {
      map.fitBounds(points, { padding: [36, 36], maxZoom: 16 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [barsKey, userKey]);

  // Desenha os pinos (o selecionado fica maior e por cima).
  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (userLocation) {
      L.marker([userLocation.latitude, userLocation.longitude], {
        icon: userIcon,
        interactive: false,
        keyboard: false,
        title: t.youAreHere
      }).addTo(layer);
    }
    mappedBars.forEach((bar) => {
      const isSelected = bar.id === selectedId;
      L.marker([bar.latitude, bar.longitude], {
        icon: pinIcon(bar, isSelected),
        title: bar.name,
        alt: bar.name,
        zIndexOffset: isSelected ? 1000 : bar.isOpen ? 100 : 0
      })
        .on("click", () => setSelectedId(bar.id))
        .addTo(layer);
    });
  }, [mappedBars, selectedId, userLocation]);

  return (
    <section className="bar-map-section" aria-label={t.ariaLabel}>
      <div className="bar-map-frame">
        <div className="bar-map" ref={containerRef} />
        {!mappedBars.length && <p className="bar-map-empty">{t.noCoordinates}</p>}
        {selectedBar && (
          <div className="bar-map-card">
            <button className="bar-map-card-main" type="button" onClick={() => onSelectBar(selectedBar)}>
              <img src={selectedBar.image} alt="" data-bar-photo={selectedBar.id} />
              <span className="bar-map-card-text">
                <StatusBadge
                  isOpen={selectedBar.isOpen}
                  isClosingSoon={selectedBar.isClosingSoon}
                  detail={selectedBar.openStatusDetail}
                />
                <strong>{selectedBar.name}</strong>
                <small>
                  {[
                    selectedBar.hasRealDistance ? formatDistanceKm(selectedBar.distanceKm) : null,
                    selectedBar.neighborhood,
                    selectedBar.priceLevel
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </small>
                {selectedBar.promotion && (
                  <em>
                    <BadgePercent size={12} aria-hidden="true" />
                    <span>{selectedBar.promotion}</span>
                  </em>
                )}
              </span>
              <ChevronRight className="bar-map-card-go" size={20} aria-label={t.seeBar} />
            </button>
            <button className="bar-map-card-close" type="button" onClick={() => setSelectedId("")} aria-label={t.close}>
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
      {missingCount > 0 && mappedBars.length > 0 && <p className="bar-map-note">{t.missing(missingCount)}</p>}
    </section>
  );
}
