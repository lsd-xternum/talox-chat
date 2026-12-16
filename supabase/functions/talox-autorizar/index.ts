import { createClient } from "npm:@supabase/supabase-js@2.39.3";

// talox-autorizar: verificación común para las entradas de n8n (webhooks).
// Solo la llaman los flujos de n8n con la credencial de servicio de Supabase.
// Recibe { sesion: "<Authorization>" } o { pase: "<?tx= de la pantalla>" } y responde
// { autorizado: true, email, nombre, user_id } o { autorizado: false, motivo }.
// Un consultor autorizado tiene sesión válida de TaloX y correo confirmado de un dominio
// de talox_config.auth_dominios_permitidos (la misma regla que el chat y las tablas).

const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";

const json = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ autorizado: false, motivo: "metodo_no_permitido" }, 405);

  // 1. Quien pregunta tiene que ser n8n (o el sistema) con una clave de servicio.
  //    Se acepta la clave heredada o una clave secreta nueva: se comprueba leyendo una fila
  //    que solo la cuenta de servicio puede ver.
  const apikey = (req.headers.get("apikey") || "").trim();
  const bearer = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  const presentada = apikey || bearer;
  let esServicio = Boolean(SERVICE_KEY) && (apikey === SERVICE_KEY || bearer === SERVICE_KEY);
  if (!esServicio && presentada) {
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/talox_config?select=id&id=eq.auth_dominios_permitidos`, {
        // Las claves heredadas (JWT) necesitan también el encabezado Authorization para que cuente su rol.
        headers: presentada.startsWith("eyJ") ? { apikey: presentada, Authorization: `Bearer ${presentada}` } : { apikey: presentada },
      });
      const filas = r.ok ? await r.json() : [];
      esServicio = Array.isArray(filas) && filas.length === 1;
    } catch (_) {
      esServicio = false;
    }
  }
  if (!esServicio) {
    return json({ autorizado: false, motivo: "llamador_no_autorizado" }, 401);
  }

  const body = await req.json().catch(() => ({}));
  // La sesión llega en el encabezado Authorization (web de TaloX). Las pantallas servidas por n8n
  // mandan en su lugar el pase (?tx=) que emitió talox-pase.
  const sesion = String(body?.sesion || "").replace(/^Bearer\s+/i, "").trim();
  const pase = String(body?.pase || "").trim();

  const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Pantallas servidas por n8n: la identidad llega en un pase emitido por talox-pase a partir
  // de la sesión del consultor (las páginas de n8n están aisladas y no tienen sesión propia).
  if (!sesion && pase) {
    const { data: p } = await supabase
      .from("pases_pantalla")
      .select("email, nombre, user_id, vence_el")
      .eq("pase", pase)
      .maybeSingle();
    if (!p || new Date(p.vence_el).getTime() < Date.now()) return json({ autorizado: false, motivo: "pase_vencido" });
    return json({ autorizado: true, email: p.email, nombre: p.nombre, user_id: p.user_id, via: "pase" });
  }
  if (!sesion) return json({ autorizado: false, motivo: "sin_sesion" });

  // 2. La sesión tiene que ser válida.
  const { data, error } = await supabase.auth.getUser(sesion);
  const usuario = data?.user;
  if (error || !usuario || !usuario.email) return json({ autorizado: false, motivo: "sesion_invalida" });

  // 3. Correo confirmado y de un dominio permitido.
  const { data: fila } = await supabase
    .from("talox_config")
    .select("valor, activo")
    .eq("id", "auth_dominios_permitidos")
    .maybeSingle();
  const dominios = String((fila && fila.activo !== false && fila.valor) || "xternum.com")
    .split(",")
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
  const dominio = usuario.email.split("@").pop()!.toLowerCase();
  const confirmado = Boolean(usuario.email_confirmed_at || (usuario as any).confirmed_at);
  if (!dominios.includes(dominio) || !confirmado) return json({ autorizado: false, motivo: "sin_acceso" });

  const meta = (usuario.user_metadata || {}) as Record<string, unknown>;
  return json({
    autorizado: true,
    email: usuario.email,
    nombre: String(meta.full_name || meta.name || usuario.email.split("@")[0]),
    user_id: usuario.id,
  });
});
