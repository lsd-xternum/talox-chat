// Utilidades compartidas de talox-chat (v46)
export const MIME_SHEET = "application/vnd.google-apps.spreadsheet";
export const MIME_DOC = "application/vnd.google-apps.document";
// Menciones de la empresa que van en negrita: XTERNUM o xternum sueltos (no dentro de correos, links ni palabras).
export const XT_RE = /(?<![@.\/\w-])xternum(?![\w-]|\.[a-z])/gi;

export function idDeArchivo(txt: string): string | null {
  const t = String(txt || "").trim();
  const m = t.match(/\/d\/([A-Za-z0-9_-]{15,})/) || t.match(/[?&]id=([A-Za-z0-9_-]{15,})/) || t.match(/\/folders\/([A-Za-z0-9_-]{15,})/);
  if (m) return m[1];
  return /^[A-Za-z0-9_-]{15,}$/.test(t) ? t : null;
}

export async function gfetch(token: string, url: string, init: RequestInit = {}) {
  const r = await fetch(url, { ...init, headers: { authorization: `Bearer ${token}`, "content-type": "application/json", ...((init.headers as any) || {}) } });
  const txt = await r.text();
  let json: any = null;
  try { json = txt ? JSON.parse(txt) : null; } catch (_) {}
  return { ok: r.ok, status: r.status, json, txt };
}

// Reglas de estilo de XTERNUM que no dependen del modelo: sin punto y coma y la empresa siempre en mayúsculas.
export function limpiarTexto(t: unknown, max = 8000): string {
  return String(t ?? "").replace(/;/g, ",").replace(/\bXternum\b/g, "XTERNUM").slice(0, max);
}
