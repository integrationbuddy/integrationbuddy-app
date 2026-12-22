import { useEffect, useRef, useState } from "react";
import Icon from "../common/Icon";
import { isTauri, invokeCommand } from "../../lib/tauri";
import { attachmentLabel } from "../../lib/attachmentList";
import type { ChatAttachment } from "../../types";

export interface LightboxItem {
  attachment: ChatAttachment;
  /** Data-URL des Originals (bereits geladen) oder null, dann wird geladen. */
  src: string | null;
  /** Alle Bilder derselben Antwort, zum Blättern. Fehlt bei einzeln geöffneten Bildern. */
  list?: ChatAttachment[];
  /** Weder Original noch Vorschau ließen sich laden. */
  failed?: boolean;
}

interface LightboxProps {
  item: LightboxItem | null;
  onClose: () => void;
  onNavigate?: (attachment: ChatAttachment, list: ChatAttachment[]) => void;
}

/** Großansicht eines Bildanhangs als natives <dialog>: Esc, Klick daneben und der Knopf schließen. */
export default function Lightbox({ item, onClose, onNavigate }: LightboxProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [saved, setSaved] = useState<"idle" | "busy" | "done" | "error">("idle");

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (item && !d.open) d.showModal();
    if (!item && d.open) d.close();
    setSaved("idle");
  }, [item]);

  const list = item?.list ?? [];
  const index = item ? list.findIndex((a) => a.url === item.attachment.url) : -1;
  const canPage = Boolean(onNavigate) && list.length > 1 && index >= 0;
  const go = (step: number) => {
    if (!canPage || !onNavigate) return;
    const next = list[(index + step + list.length) % list.length];
    onNavigate(next, list);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!canPage) return;
    if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
  };

  const save = async () => {
    if (!item?.src) return;
    setSaved("busy");
    try {
      const base = item.attachment.file.replace(/\.[^.]+$/, "");
      const fileName = item.src.startsWith("data:image/png") ? `${base}.png` : item.attachment.file;
      if (isTauri()) {
        await invokeCommand("save_base64_file", { base64Data: item.src.split(",")[1], fileName });
      } else {
        const a = document.createElement("a");
        a.href = item.src;
        a.download = fileName;
        a.click();
      }
      setSaved("done");
    } catch {
      setSaved("error");
    }
  };

  return (
    <dialog ref={ref} className="lightbox" onClose={onClose} onCancel={onClose} aria-label="Bild in Großansicht" onKeyDown={onKeyDown}>
      {item && (
        <div className="lightbox__stage">
          <div className="lightbox__bar">
            <Icon name="image" size={18} />
            <div className="min-w-0">
              <div className="lightbox__title">{attachmentLabel(item.attachment)}</div>
              <div className="lightbox__file">{item.attachment.file}</div>
            </div>
            <span className="chat__bar-spacer" />
            {canPage && (
              <>
                <button type="button" className="btn btn--inverse btn--sm btn--icon" aria-label="Vorheriges Bild" onClick={() => go(-1)}>
                  <Icon name="back" />
                </button>
                <span className="lightbox__count" aria-live="polite">{index + 1} / {list.length}</span>
                <button type="button" className="btn btn--inverse btn--sm btn--icon" aria-label="Nächstes Bild" onClick={() => go(1)}>
                  <Icon name="chevron" />
                </button>
              </>
            )}
            <button type="button" className="btn btn--inverse btn--sm" onClick={save} disabled={!item.src || saved === "busy"}>
              <Icon name="download" />
              {saved === "done" ? "Gespeichert" : saved === "error" ? "Speichern fehlgeschlagen" : "Speichern"}
            </button>
            <button type="button" className="btn btn--inverse btn--sm btn--icon" aria-label="Schließen" onClick={onClose}>
              <Icon name="close" />
            </button>
          </div>
          <div className="lightbox__body" onClick={onClose}>
            {item.src ? (
              <img key={item.attachment.url} src={item.src} alt={attachmentLabel(item.attachment)} onClick={(e) => e.stopPropagation()} draggable={false} />
            ) : item.failed ? (
              <span className="lightbox__msg">Bild nicht verfügbar.</span>
            ) : (
              <span className="spinner" style={{ width: 28, height: 28, borderWidth: 3 }} />
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
