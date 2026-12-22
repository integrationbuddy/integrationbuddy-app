import { useEffect, useState } from "react";
import Icon from "../common/Icon";
import { loadProtectedImage } from "../../lib/attachments";
import { attachmentLabel } from "../../lib/attachmentList";
import { useAppStore } from "../../store/appStore";
import type { ChatAttachment } from "../../types";

interface AttachmentPreviewProps {
  attachment: ChatAttachment;
  onOpen: (attachment: ChatAttachment, src: string | null) => void;
  /** Bild lädt nicht (401/403/404/Netz): die Kachel verschwindet still. */
  onFailed: (attachment: ChatAttachment) => void;
}

/** Vorschau eines Bildanhangs: Miniatur laden (mit Token), Klick öffnet die Großansicht. */
export default function AttachmentPreview({ attachment, onOpen, onFailed }: AttachmentPreviewProps) {
  const authToken = useAppStore((s) => s.authToken);
  const [thumb, setThumb] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);
  const label = attachmentLabel(attachment);

  useEffect(() => {
    let alive = true;
    setThumb(null);
    loadProtectedImage(attachment.thumb_url || attachment.url, authToken)
      .then((src) => { if (alive) setThumb(src); })
      .catch(() => { if (alive) onFailed(attachment); });
    return () => { alive = false; };
    // onFailed absichtlich nicht als Abhängigkeit: neue Funktion je Render darf nicht neu laden.
  }, [attachment.url, attachment.thumb_url, authToken]);

  const open = async () => {
    if (!thumb || opening) return;
    setOpening(true);
    try {
      const full = await loadProtectedImage(attachment.url, authToken);
      onOpen(attachment, full);
    } catch {
      onOpen(attachment, thumb);
    } finally {
      setOpening(false);
    }
  };

  return (
    <figure className="attach">
      <button
        type="button"
        className="attach__frame"
        onClick={open}
        disabled={!thumb}
        aria-label={`${label} vergrößern`}
      >
        {thumb ? (
          <img src={thumb} alt={label} draggable={false} />
        ) : (
          <span className="attach__loading"><span className="spinner" /></span>
        )}
        {thumb && (
          <span className="attach__zoom" aria-hidden="true">
            {opening ? <span className="spinner" style={{ borderColor: "rgba(255,255,255,0.35)", borderTopColor: "#fff", width: 14, height: 14 }} /> : <Icon name="zoom" />}
          </span>
        )}
      </button>
      <figcaption className="attach__cap" title={attachment.title || attachment.file}>
        <Icon name="image" />
        <span>{label}</span>
      </figcaption>
    </figure>
  );
}
