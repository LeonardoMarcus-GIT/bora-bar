import { Share2 } from "lucide-react";
import { formatCurrency } from "../utils/format.js";
import { barDetails as t } from "../texts/bar.js";

export const categoryLabels = {
  cervejas: "Cervejas",
  drinks: "Drinks",
  porcoes: "Porções",
  combos: "Combos"
};

export function getCategoryLabel(name) {
  return categoryLabels[name] ?? name;
}

// id estável para os atalhos do cardápio (#menu-<categoria>).
export function getCategoryAnchor(name) {
  return `menu-${String(name)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")}`;
}

// onShareItem: botão discreto para mandar o item ("Bora no X? Chopp a R$ 8,90").
export default function MenuCategory({ name, items, onShareItem }) {
  return (
    <section className="menu-category" id={getCategoryAnchor(name)}>
      <h3>{getCategoryLabel(name)}</h3>
      <div className="menu-items">
        {items.map((item) => (
          <div className="menu-item" key={item.name}>
            <span>
              {item.name}
              {item.description && (
                <small className="menu-item-description">{item.description}</small>
              )}
            </span>
            <strong>{formatCurrency(item.price)}</strong>
            {onShareItem && (
              <button
                className="menu-item-share"
                type="button"
                onClick={() => onShareItem(item)}
                aria-label={t.shareItem(item.name)}
                title={t.share}
              >
                <Share2 size={15} aria-hidden="true" />
              </button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
