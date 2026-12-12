import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { storyPublish as t } from "../texts/dashboard.js";

// Pergunta "Publicar nos stories?" ao salvar uma promoção ou evento que vale
// para hoje (ou evento de amanhã). O story é sempre a foto do bar com as
// informações por cima, então a prévia mostra exatamente isso.
// items: [{ id, kicker, title, line }]. onConfirm(idsParaPublicar). onCancel: volta sem salvar.
export default function StoryPublishSheet({ items, barImage, barName, isSaving, onConfirm, onCancel }) {
  const [selected, setSelected] = useState(() => new Set(items.map((item) => item.id)));
  const firstButtonRef = useRef(null);
  const cancelRef = useRef(onCancel);
  cancelRef.current = onCancel;
  const isSingle = items.length === 1;

  useEffect(() => {
    firstButtonRef.current?.focus();
    const onKey = (event) => {
      if (event.key === "Escape") cancelRef.current();
    };
    window.addEventListener("keydown", onKey);
    document.body.classList.add("is-locked");
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.classList.remove("is-locked");
    };
  }, []);

  function toggle(id) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return createPortal(
    <div className="story-publish-overlay" onClick={(event) => event.target === event.currentTarget && onCancel()}>
      <div className="story-publish-sheet" role="dialog" aria-modal="true" aria-labelledby="story-publish-title">
        <span className="story-publish-grip" aria-hidden="true" />
        <h2 id="story-publish-title">{t.title}</h2>
        <p className="story-publish-copy">{isSingle ? t.copySingle : t.copyMany}</p>

        {isSingle ? (
          <StoryMiniPreview item={items[0]} barImage={barImage} barName={barName} />
        ) : (
          <ul className="story-publish-list">
            {items.map((item) => (
              <li key={item.id}>
                <label className={selected.has(item.id) ? "is-on" : ""}>
                  <span className="story-publish-thumb" aria-hidden="true">
                    {barImage && <img src={barImage} alt="" />}
                  </span>
                  <span className="story-publish-text">
                    <small>{item.kicker}</small>
                    <strong>{item.title}</strong>
                  </span>
                  <input
                    type="checkbox"
                    checked={selected.has(item.id)}
                    onChange={() => toggle(item.id)}
                    aria-label={t.toggleAria(item.title)}
                  />
                </label>
              </li>
            ))}
          </ul>
        )}

        <div className="story-publish-actions">
          <button
            ref={firstButtonRef}
            className="primary-action"
            type="button"
            disabled={isSaving}
            onClick={() => onConfirm(isSingle ? new Set([items[0].id]) : selected)}
          >
            {isSaving ? t.saving : isSingle ? t.yes : t.saveMany(selected.size)}
          </button>
          <button
            className="secondary-action"
            type="button"
            disabled={isSaving}
            onClick={() => onConfirm(new Set())}
          >
            {isSingle ? t.no : t.noneMany}
          </button>
        </div>
        <p className="story-publish-hint">{t.hint}</p>
      </div>
    </div>,
    document.body
  );
}

// Miniatura do story: foto do bar, nome no topo e a informação embaixo.
function StoryMiniPreview({ item, barImage, barName }) {
  return (
    <div className="story-publish-preview" aria-label={t.previewAria}>
      {barImage && <img src={barImage} alt="" />}
      <span className="story-publish-bars" aria-hidden="true"><i /></span>
      <span className="story-publish-name">{barName}</span>
      <span className="story-publish-info">
        <small>{item.kicker}</small>
        <strong>{item.title}</strong>
        {item.line && <em>{item.line}</em>}
      </span>
    </div>
  );
}
