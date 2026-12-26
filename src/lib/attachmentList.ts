import type { ChatAttachment } from "../types";

/** So viele Bilder zeigt die App höchstens unter einer Antwort (Chat-Workflow liefert 0 bis 4). */
export const MAX_ATTACHMENTS = 4;

const isHttps = (v: unknown): v is string => typeof v === "string" && /^https:\/\//.test(v);
const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);

/** Aus Word extrahierte Bilder heißen „<Dokument>__bild_<nr>.<ext>“. */
const WORD_IMAGE = /^(.+)__bild_(\d+)\.[a-z0-9]+$/i;

/**
 * Bringt die Anhänge einer Antwort in eine feste Form: nur Bilder mit https-URL,
 * ohne doppelte URLs, höchstens MAX_ATTACHMENTS. `source`/`bild` sind optional
 * (ältere Antworten haben sie nicht). Wird beim Empfang und beim Anzeigen
 * gespeicherter Antworten benutzt.
 */
export function normalizeAttachments(list: unknown): ChatAttachment[] | undefined {
  if (!Array.isArray(list)) return undefined;
  const seen = new Set<string>();
  const out: ChatAttachment[] = [];
  for (const raw of list) {
    if (!raw || typeof raw !== "object") continue;
    const a = raw as Record<string, unknown>;
    if (!isHttps(a.url) || seen.has(a.url)) continue;
    if ((a.type ?? "image") !== "image") continue;
    seen.add(a.url);
    const bild = typeof a.bild === "number" ? a.bild : typeof a.bild === "string" && /^\d+$/.test(a.bild) ? Number(a.bild) : null;
    out.push({
      type: "image",
      file: str(a.file) ?? a.url.split("/").pop()?.split("?")[0] ?? "Bild",
      title: str(a.title),
      mime: str(a.mime),
      url: a.url,
      thumb_url: isHttps(a.thumb_url) ? a.thumb_url : null,
      source: str(a.source),
      bild: bild && bild > 0 ? bild : null,
    });
    if (out.length >= MAX_ATTACHMENTS) break;
  }
  return out.length ? out : undefined;
}

const stripExt = (name: string) => name.replace(/\.[a-z0-9]{1,5}$/i, "");

/** Kurze Beschriftung unter dem Vorschaubild, bei Word-Bildern z. B. „Bild 3 · Handbuch“. */
export function attachmentLabel(a: ChatAttachment): string {
  let bild = a.bild ?? null;
  let source = a.source ?? null;
  if (!bild || !source) {
    const m = WORD_IMAGE.exec(a.file);
    if (m) {
      bild = bild ?? Number(m[2]);
      source = source ?? m[1];
    }
  }
  if (bild && source && source !== a.file) return `Bild ${bild} · ${stripExt(source)}`;
  return a.title || stripExt(a.file);
}
