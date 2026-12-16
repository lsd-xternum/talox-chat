import { createClient } from "npm:@supabase/supabase-js@2.39.3";

// Seguridad (v26):
// - Solo responde a consultores con sesión iniciada en TaloX y correo de un dominio permitido
//   (talox_config.auth_dominios_permitidos, separado por comas; por defecto xternum.com).
// - La clave de Anthropic sale solo de los secretos de Supabase: no se acepta del pedido.
// - El pedido no puede cambiar el prompt de sistema ni el tope de tokens.
// - CORS limitado a los orígenes de la web de TaloX (secreto TALOX_ORIGENES, separado por comas).
const ORIGENES = (Deno.env.get("TALOX_ORIGENES") || "https://lsd-xternum.github.io")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const corsPara = (req: Request) => {
  const origen = req.headers.get("origin") || "";
  return {
    "Access-Control-Allow-Origin": ORIGENES.includes(origen) ? origen : ORIGENES[0],
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
};

Deno.serve(async (req: Request) => {
  const corsHeaders = corsPara(req);
  const responder = (cuerpo: unknown, status = 200) =>
    new Response(JSON.stringify(cuerpo), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return responder({ error: "Método no permitido." }, 405);
  }

  try {
    // 1. Conexión a Supabase (Service Role para leer metadatos del sistema)
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // 1a. Identidad: token de la sesión del consultor (la clave pública anónima no alcanza).
    const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
    if (!token) {
      return responder({ error: "Iniciá sesión en TaloX para usar el chat.", codigo: "sin_sesion" }, 401);
    }
    const { data: authData, error: authErr } = await supabase.auth.getUser(token);
    const usuario = authData?.user;
    if (authErr || !usuario || !usuario.email) {
      return responder({ error: "Tu sesión no es válida o venció. Volvé a iniciar sesión en TaloX.", codigo: "sesion_invalida" }, 401);
    }

    const { data: filaDominios } = await supabase
      .from("talox_config")
      .select("valor, activo")
      .eq("id", "auth_dominios_permitidos")
      .maybeSingle();
    const dominios = String((filaDominios && filaDominios.activo !== false && filaDominios.valor) || "xternum.com")
      .split(",")
      .map((d) => d.trim().toLowerCase())
      .filter(Boolean);
    const dominioUsuario = usuario.email.split("@").pop()!.toLowerCase();
    const correoConfirmado = Boolean(usuario.email_confirmed_at || (usuario as any).confirmed_at);
    if (!dominios.includes(dominioUsuario) || !correoConfirmado) {
      return responder({ error: "Esta cuenta no tiene acceso a TaloX. Entrá con tu cuenta de XTERNUM.", codigo: "sin_acceso" }, 403);
    }

    // 1b. Clave de Anthropic: solo desde los secretos de Supabase.
    const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
    if (!apiKey) {
      return responder({ error: "Falta ANTHROPIC_API_KEY en Supabase Secrets." }, 500);
    }

    const body = await req.json().catch(() => ({}));

    const safeSelect = async (table: string, columns = "*") => {
      try {
        const res = await supabase.from(table).select(columns);
        return res.data || [];
      } catch (_) {
        return [];
      }
    };

    // 2. Catálogo liviano. Solo columnas necesarias: nunca workflow_json, contratos ni descripciones largas.
    //    Todo encargo se interpreta como un PRODUCTO; el producto trae sus plantillas (entregables) en orden.
    const [
      configData,
      mejorasData,
      flujosData,
      clientesData,
      productosData,
      vinculosData,
      plantillasData,
      tiposPropuestaData
    ] = await Promise.all([
      safeSelect("talox_config"),
      safeSelect("mejoras_talox", "titulo, categoria, prioridad, estado"),
      safeSelect("flujos_n8n_activos", "capacidad_codigo, nombre, lo_que_resuelve_solo"),
      safeSelect("clientes", "nombre, activo"),
      safeSelect("productos", "codigo, nombre, area_codigo, descripcion, activo, tipo, propuesta_tipo"),
      safeSelect("producto_plantillas", "producto_codigo, plantilla_codigo, orden"),
      safeSelect("plantillas", "codigo, nombre, estado, activo, workflow_id, contrato_estado"),
      safeSelect("propuesta_tipos", "codigo, nombre, descripcion, requiere_especifica, orden, activo")
    ]);

    const plantillaPorCodigo = new Map(
      plantillasData.filter((p: any) => p.activo !== false).map((p: any) => [p.codigo, p])
    );
    // Solo servicios: las familias de propuesta comercial (tipo = 'propuesta') van por la línea TaloX-Com.
    const productosActivos = productosData.filter((p: any) => p.activo !== false && p.tipo !== "propuesta");

    const lineaPlantilla = (p: any, n: number) => {
      const avisos: string[] = [];
      if (!p.workflow_id) avisos.push("sin especialista");
      if (!p.contrato_estado) avisos.push("sin contrato");
      return `    ${n}. "${p.codigo}" | ${p.nombre}${avisos.length ? ` (${avisos.join(", ")})` : ""}`;
    };

    const catalogoProductos = productosActivos.map((prod: any) => {
      const vinculos = vinculosData
        .filter((v: any) => v.producto_codigo === prod.codigo && plantillaPorCodigo.has(v.plantilla_codigo))
        .sort((a: any, b: any) => (a.orden ?? 999) - (b.orden ?? 999));
      const cabecera = `- PRODUCTO "${prod.codigo}" | ${prod.nombre} | área: ${prod.area_codigo || "sin área"}${prod.descripcion ? ` | ${String(prod.descripcion).slice(0, 160)}` : ""}`;
      const lineas = vinculos.length
        ? vinculos.map((v: any, i: number) => lineaPlantilla(plantillaPorCodigo.get(v.plantilla_codigo), i + 1)).join("\n")
        : "    (sin plantillas vinculadas todavía)";
      return `${cabecera}\n  Plantillas (entregables, en orden):\n${lineas}`;
    }).join("\n");

    // 3. Prompt base: solo desde talox_config (el pedido no puede reemplazarlo).
    const promptRow = configData.find((r: any) => r.id === "system_prompt");
    const basePrompt = promptRow?.valor || "";
    if (!basePrompt) {
      return responder({ error: "Falta el prompt de sistema (talox_config.system_prompt)." }, 500);
    }

    // Los clientes salen de la tabla clientes (que nace de la lista de cuentas de Asana); las carpetas de Drive cuelgan de ellos.
    const clientes = [...new Set(clientesData.filter((c: any) => c.activo !== false).map((c: any) => c.nombre).filter(Boolean))].sort();
    const mejorasPendientes = mejorasData.filter((m: any) => m.estado === "pendiente" || m.estado === "aprobado");

    // 4. Inyección del contexto dinámico de Supabase
    const contextoSupabase = `
---
CONTEXTO DINÁMICO DE SUPABASE (Leído en tiempo real desde la base de datos):

CATÁLOGO DE PRODUCTOS Y SUS PLANTILLAS:
${catalogoProductos || "Sin productos"}

CLIENTES OFICIALES:
${clientes.map((n: string) => `- ${n}`).join("\n") || "Sin clientes"}

CAPACIDADES Y FLUJOS N8N (solo para encargos internos de XTERNUM):
${flujosData.map((f: any) => `- ${f.capacidad_codigo} (${f.nombre}): ${f.lo_que_resuelve_solo || ""}`).join("\n") || "Sin flujos"}

MEJORAS PENDIENTES DE TALOX (solo título y prioridad; el detalle lo tiene el Arquitecto Jefe):
${mejorasPendientes.map((m: any) => `- [${m.prioridad}] ${m.titulo} (${m.categoria})`).join("\n") || "Sin mejoras pendientes"}

CONFIGURACIÓN OPERATIVA DEL SISTEMA (talox_config):
${
  configData.length > 0
    ? configData
        .filter((c: any) => c.id !== "system_prompt" && !String(c.id).startsWith("system_prompt_previo"))
        .map((c: any) => `- ${c.id}: ${c.valor} (${c.descripcion || c.tipo || ""})`)
        .join("\n")
    : "Sin variables de configuración."
}
---
`;

    // 5. Sanitizar mensajes para Anthropic
    let sanitizedMessages = (Array.isArray(body.messages) ? body.messages : []).filter(
      (m: any) => m && (m.role === "user" || m.role === "assistant")
    );
    while (sanitizedMessages.length > 0 && sanitizedMessages[0].role === "assistant") {
      sanitizedMessages.shift();
    }

    // 5b. Línea TaloX-Com: si el consultor habla de una propuesta comercial, se calculan los leads más probables
    //     (por URL de Asana, cliente y texto) para que el chat los proponga y el consultor los confirme.
    let contextoPropuestas = "";
    try {
      const textoUsuario = sanitizedMessages
        .filter((m: any) => m.role === "user")
        .slice(-3)
        .map((m: any) => (typeof m.content === "string" ? m.content : JSON.stringify(m.content)))
        .join("\n");
      const hablaDePropuesta = /propuest|cotizaci|presupuest|oferta|licitaci/i.test(textoUsuario) || /app\.asana\.com/i.test(textoUsuario);
      if (hablaDePropuesta) {
        const urlAsana = (textoUsuario.match(/https?:\/\/app\.asana\.com\/[^\s)>\]"']+/g) || []).pop() || null;
        const { data: sug } = await supabase.rpc("lead_sugerir", {
          p_cliente: null,
          p_texto: textoUsuario.slice(0, 1500),
          p_url: urlAsana
        });
        const tiposActivos = tiposPropuestaData
          .filter((t: any) => t.activo !== false)
          .sort((a: any, b: any) => (a.orden || 0) - (b.orden || 0));
        const tiposPropuesta = tiposActivos
          .map((t: any) => `- "${t.codigo}" | ${t.nombre} | ${t.descripcion || ""}${t.requiere_especifica ? " | requiere elegir una propuesta específica" : ""}`)
          .join("\n");
        const tiposConEspecifica = new Set(tiposActivos.filter((t: any) => t.requiere_especifica).map((t: any) => t.codigo));
        const especificas = productosData
          .filter((p: any) => p.activo !== false && p.tipo === "propuesta" && tiposConEspecifica.has(p.propuesta_tipo))
          .map((p: any) => `- "${p.codigo}" | ${p.nombre} | tipo: ${p.propuesta_tipo}`)
          .join("\n");
        const leads = ((sug && (sug as any).leads) || []).slice(0, 4);
        const clientesProb = ((sug && (sug as any).clientes) || []).map((c: any) => c.nombre).join(", ");
        contextoPropuestas = `
---
LÍNEA TALOX-COM (PROPUESTAS COMERCIALES). Calculado en tiempo real para este pedido:
Confianza de la sugerencia: ${(sug && (sug as any).confianza) || "ninguna"}${sug && (sug as any).por_url ? " (el lead sale de la URL de Asana que pasó el consultor)" : ""}
Clientes probables: ${clientesProb || "ninguno identificado"}
Leads probables, del más al menos probable:
${leads.map((l: any, i: number) => `${i + 1}. "${l.nombre}" | cuenta: ${l.cuenta || "sin cuenta"} | estado: ${l.estado || "-"} | gid: ${l.gid}`).join("\n") || "(ninguno)"}
Tipos de propuesta (cómo se arma):
${tiposPropuesta || "(sin tipos)"}
Propuestas específicas del catálogo (solo para los tipos que lo requieren):
${especificas || "(ninguna)"}
---
`;
      }
    } catch (_) {
      // la sugerencia es una ayuda: si falla, el chat sigue sin candidatos
    }

    // 5c. Encuadre por datos: el sistema comprueba qué falta (encuadre_campos / encuadre_faltantes) y se lo pasa al modelo.
    //     No aplica a la línea de propuestas comerciales (ya tiene su propio bloque).
    let contextoEncuadre = "";
    try {
      const enc = body.encuadre;
      if (!contextoPropuestas && enc && typeof enc === "object" && enc.clase !== "propuesta") {
        const limpio: Record<string, string> = {};
        for (const k of ["cliente", "clase", "producto", "objetivo"]) {
          limpio[k] = typeof enc[k] === "string" ? enc[k].slice(0, 400) : "";
        }
        const { data: falt, error: faltErr } = await supabase.rpc("encuadre_faltantes", { p_encuadre: limpio });
        if (!faltErr && falt) {
          const lista = ((falt as any).faltan || []) as any[];
          contextoEncuadre = lista.length
            ? `
---
ENCUADRE ACTUAL (comprobado por el sistema ANTES de tu respuesta). Faltan estos datos para habilitar el botón de lanzamiento:
${lista.map((f: any) => `- ${f.etiqueta}: ${f.pregunta}`).join("\n")}
Deduce primero del mensaje del consultor, de la tarea de Asana y del contexto todo lo que puedas. Pregunta, en un solo mensaje breve, únicamente lo que no puedas deducir. No inventes valores.
---
`
            : `
---
ENCUADRE ACTUAL (comprobado por el sistema): no falta ningún dato. Confirma el encuadre en una línea y no hagas más preguntas.
---
`;
        }
      }
    } catch (_) {
      // si la comprobación falla, el chat sigue como antes
    }

    const systemFinal = `${basePrompt}\n\n${contextoSupabase}${contextoPropuestas}${contextoEncuadre}`;

    if (sanitizedMessages.length === 0) {
      return responder({ error: "No hay mensajes de usuario válidos para procesar." }, 400);
    }

    // 6. Modelo: se resuelve desde el registro de roles (rol "conversacional"): modelo principal y respaldo.
    let modelCandidates: string[] = [];
    let registryMaxTokens = 0;
    let origenModelo = "registro";

    try {
      const { data: reg, error: regErr } = await supabase.rpc("resolver_modelos", {
        p_roles: ["conversacional"],
        p_especialista: null,
        p_tier: null
      });
      const conv = reg && (reg as any).conversacional;
      if (!regErr && conv && conv.modelo_id && conv.estado !== "retirado") {
        modelCandidates = [conv.modelo_id, conv.respaldo_modelo_id].filter(Boolean) as string[];
        registryMaxTokens = conv.max_tokens || 0;
      }
    } catch (_) {
      // si el registro no responde, se usa el descubrimiento de modelos como último recurso
    }

    // Último recurso: auto-descubrimiento en Anthropic (solo si el registro no resolvió ningún modelo)
    if (modelCandidates.length === 0) {
      origenModelo = "descubrimiento";
      try {
        const modelsRes = await fetch("https://api.anthropic.com/v1/models", {
          headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01" }
        });
        if (modelsRes.ok) {
          const modelsJson = await modelsRes.json();
          const availableIds: string[] = (modelsJson.data || []).map((m: any) => m.id);
          const haikuFound = availableIds.filter(id => id.includes("haiku"));
          const sonnetFound = availableIds.filter(id => id.includes("sonnet"));
          modelCandidates = [...haikuFound, ...sonnetFound, ...availableIds];
        }
      } catch (_) {}
    }

    const uniqueCandidates = [...new Set(modelCandidates)];
    // El tope de tokens lo fija el registro de roles, no el pedido.
    const maxTokens = registryMaxTokens || 4096;
    const attemptLogs: string[] = [];

    for (const model of uniqueCandidates) {
      try {
        const res = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "x-api-key": apiKey,
            "anthropic-version": "2023-06-01",
            "content-type": "application/json"
          },
          body: JSON.stringify({
            model: model,
            max_tokens: maxTokens,
            system: systemFinal,
            messages: sanitizedMessages
          })
        });

        const data = await res.json();

        if (res.ok) {
          let rawText = "";
          if (Array.isArray(data.content)) {
            rawText = data.content
              .filter((b: any) => b.type === "text" && b.text)
              .map((b: any) => b.text)
              .join("\n")
              .trim();
          }
          if (!rawText && data.content?.[0]?.text) {
            rawText = data.content[0].text;
          }

          const visibleText = rawText.replace(/<!--TALOX_STATE[\s\S]*?TALOX_STATE-->/, "").trim();
          let finalText = rawText;
          if (!visibleText) {
            const fallback = "Hola. Recibido. ¿Qué encargo o análisis metodológico estructuramos hoy?";
            finalText = rawText ? `${fallback}\n\n${rawText}` : fallback;
          }

          return responder({
            ...data,
            content: [{ type: "text", text: finalText }],
            text: finalText,
            reply: finalText,
            active_model: model,
            model_source: origenModelo
          });
        }

        attemptLogs.push(`[${model}: ${data.error?.message || res.status}]`);

        // Errores de modelo inexistente, sobrecarga o límite: se prueba el modelo de respaldo.
        const tipo = data.error?.type;
        const reintentable = tipo === "not_found_error" || tipo === "overloaded_error" || tipo === "rate_limit_error" || tipo === "api_error" || res.status >= 500 || data.error?.message?.includes("model:");
        if (!reintentable) {
          return responder({ error: data.error?.message || "Error en Anthropic", model_tested: model }, res.status);
        }
      } catch (err: any) {
        attemptLogs.push(`[${model}: ${err.message}]`);
      }
    }

    return responder({ error: `Ningún modelo respondió. Intentos: ${attemptLogs.join(" | ")}` }, 500);
  } catch (err: any) {
    return responder({ error: err.message }, 500);
  }
});
