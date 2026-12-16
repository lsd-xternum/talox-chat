import { createClient } from "npm:@supabase/supabase-js@2.39.3";

// talox-pase: emite un pase de corta duración para abrir una pantalla de decisión servida por n8n.
// Lo pide la web de TaloX (acceso/ir.html) con la sesión del consultor en Authorization.
// n8n entrega sus páginas aisladas (sin cookies ni sesión propia), así que la identidad viaja
// en el pase (?tx=...) y la función talox-autorizar la verifica.

const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const ORIGENES = (Deno.env.get("TALOX_ORIGENES") || "https://lsd-xternum.github.io").split(",").map((o) => o.trim());
const HORAS = 12;

const cors = (req: Request) => {
  const o = req.headers.get("origin") || "";
  return {
    "Access-Control-Allow-Origin": ORIGENES.includes(o) ? o : ORIGENES[0],
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
};

const nuevoPase = () => {
  const b = new Uint8Array(32);
  crypto.getRandomValues(b);
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

Deno.serve(async (req: Request) => {
  const h = cors(req);
  const json = (c: unknown, s = 200) => new Response(JSON.stringify(c), { status: s, headers: { ...h, "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (req.method !== "POST") return json({ ok: false, motivo: "metodo_no_permitido" }, 405);

  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return json({ ok: false, motivo: "sin_sesion" }, 401);

  const supabase = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await supabase.auth.getUser(token);
  const usuario = data?.user;
  if (error || !usuario || !usuario.email) return json({ ok: false, motivo: "sesion_invalida" }, 401);

  const { data: fila } = await supabase.from("talox_config").select("valor, activo").eq("id", "auth_dominios_permitidos").maybeSingle();
  const dominios = String((fila && fila.activo !== false && fila.valor) || "xternum.com").split(",").map((d) => d.trim().toLowerCase()).filter(Boolean);
  const dominio = usuario.email.split("@").pop()!.toLowerCase();
  const confirmado = Boolean(usuario.email_confirmed_at || (usuario as any).confirmed_at);
  if (!dominios.includes(dominio) || !confirmado) return json({ ok: false, motivo: "sin_acceso" }, 403);

  const meta = (usuario.user_metadata || {}) as Record<string, unknown>;
  const pase = nuevoPase();
  const vence = new Date(Date.now() + HORAS * 3600 * 1000).toISOString();
  // Limpieza: los pases vencidos no sirven para nada.
  await supabase.from("pases_pantalla").delete().lt("vence_el", new Date().toISOString());
  const { error: insErr } = await supabase.from("pases_pantalla").insert({
    pase,
    email: usuario.email,
    nombre: String(meta.full_name || meta.name || usuario.email.split("@")[0]),
    user_id: usuario.id,
    vence_el: vence,
  });
  if (insErr) return json({ ok: false, motivo: "no_se_pudo_emitir" }, 500);
  return json({ ok: true, pase, vence_el: vence });
});
