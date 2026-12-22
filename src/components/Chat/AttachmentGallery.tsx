import { useCallback, useMemo, useState } from "react";
import AttachmentPreview from "./AttachmentPreview";
import { useAppStore } from "../../store/appStore";
import type { ChatAttachment } from "../../types";

interface AttachmentGalleryProps {
  attachments: ChatAttachment[];
  onOpen: (attachment: ChatAttachment, src: string | null, list: ChatAttachment[]) => void;
}

/**
 * Bilder unter einer Antwort als Reihe. Bilder, die nicht laden, fallen still weg;
 * fallen alle weg, verschwindet der ganze Bereich. Nach neuer Anmeldung (anderes
 * Token) wird erneut versucht.
 */
export default function AttachmentGallery({ attachments, onOpen }: AttachmentGalleryProps) {
  const authToken = useAppStore((s) => s.authToken);
  const [failed, setFailed] = useState<{ token: string | null; urls: string[] }>({ token: authToken, urls: [] });
  const failedUrls = failed.token === authToken ? failed.urls : [];

  const onFailed = useCallback((a: ChatAttachment) => {
    setFailed((cur) => {
      const urls = cur.token === authToken ? cur.urls : [];
      return urls.includes(a.url) ? cur : { token: authToken, urls: [...urls, a.url] };
    });
  }, [authToken]);

  const visible = useMemo(() => attachments.filter((a) => !failedUrls.includes(a.url)), [attachments, failedUrls]);

  if (visible.length === 0) return null;

  return (
    <div className={`msg__row attach-row${visible.length > 1 ? " attach-row--multi" : ""}`} aria-label="Bilder zur Antwort">
      {visible.map((a) => (
        <AttachmentPreview
          key={a.url}
          attachment={a}
          onFailed={onFailed}
          onOpen={(att, src) => onOpen(att, src, visible)}
        />
      ))}
    </div>
  );
}
