const leido = $('Supabase: Leer Pedido').first().json || {};
const cat = $('Supabase: Catalogo de Pedido').first().json || { productos: [], plantillas: [] };
const proy = (($('Supabase: Proyectos del Cliente').first() || { json: {} }).json || {}).proyectos || [];

const ASSETS = 'https://lsd-xternum.github.io/talox-chat/pedido';
const V = '7';
const WEBHOOK = 'https://inteligencia-xternum.app.n8n.cloud/webhook';
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const simple = (t, c) => `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${esc(t)} · XTERNUM</title><style>body{font-family:Lato,Arial,sans-serif;background:#F4F6F2;color:#1D1D1B;padding:60px 20px;text-align:center}</style></head><body><h2>${esc(t)}</h2><p>${esc(c)}</p></body></html>`;

if (!leido.pedido || !leido.pedido.pedido_id) {
  return [{ json: { htmlPage: simple('Pedido no encontrado', 'No existe ningún pedido con ese identificador. Revisa el enlace.') } }];
}

const ped = leido.pedido;
const mandato = ped.mandato_operativo || {};
const DATOS = {
  webhook: WEBHOOK,
  pedido: { pedido_id: ped.pedido_id, estado: ped.estado, producto_codigo: ped.producto_codigo, propuesta_producto: ped.propuesta_producto || null, solicitante_nombre: ped.solicitante_nombre || '', proyecto_asana: ped.proyecto_asana || mandato.proyecto_asana || '', proyectos_seleccionados: Array.isArray(mandato.proyectos_seleccionados) ? mandato.proyectos_seleccionados : null },
  entregables: leido.entregables || [],
  proyectos: proy,
  catalogo: { productos: cat.productos || [], plantillas: cat.plantillas || [], etapas: cat.etapas || {} }
};
const datosJson = JSON.stringify(DATOS).split('<').join('\\u003c').split(String.fromCharCode(8232)).join('\\u2028').split(String.fromCharCode(8233)).join('\\u2029');

const titulo = mandato.tarea_titulo || 'Pedido';
const desc = mandato.tarea_descripcion || '';
const asana = ped.asana_task_url ? `<a href="${esc(ped.asana_task_url)}" target="_blank">Abrir tarea en Asana ↗</a>` : '';

const htmlPage = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Pedido · XTERNUM</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Lato:wght@400;700&family=Montserrat:wght@600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${ASSETS}/pedido.css?v=${V}">
</head>
<body>
<div class="pagina"><div class="tarjeta"><div class="franja"></div>
<header class="cabecera"><div><div class="paso" id="titulo-paso">Paso 0 · Validar producto y entregables</div><h1>${esc(titulo)}</h1><div class="sub">Cliente: <strong>${esc(ped.cliente_oficial || '')}</strong>${ped.proyecto_asana ? ' · Proyecto: ' + esc(ped.proyecto_asana) : ''} ${asana}</div></div><img class="logo" src="${ASSETS}/../revisor/logo.svg" alt="XTERNUM"></header>
<main class="cuerpo">
<section class="seccion"><h2><span class="num">1</span>Encargo</h2><div class="mandato">${esc(desc) || 'Sin descripción.'}</div></section>
<section class="seccion" id="zona-producto"><h2><span class="num">2</span>Producto</h2><p class="ayuda">Cada pedido es un producto; sus entregables se producen uno después del otro y cada uno aprobado alimenta al siguiente.</p><select id="producto"></select></section>
<section class="seccion"><h2><span class="num">3</span>Entregables, en orden</h2><p class="ayuda">Reordena arrastrando o con las flechas, quita lo que no haga falta o agrega otras plantillas.</p><div id="lista-zona"><ul class="lista" id="entregables"></ul><div id="avisos"></div><div class="cambios" id="cambios"></div></div></section>
<section class="seccion" id="zona-proyectos"><h2><span class="num">4</span>Proyecto de Drive</h2><p class="ayuda">TaloX buscará insumos en los documentos generales del cliente y en los proyectos que valides aquí, y nada más.</p><div id="proyectos"></div></section>
<section class="seccion" id="zona-picker"><h2><span class="num">5</span>Agregar entregable</h2><div class="buscador"><input type="text" id="buscar" placeholder="Buscar por nombre, área o tema…" autocomplete="off"><div class="resultados" id="resultados"></div></div></section>
</main></div></div>
<div class="pie" id="pie"><div class="pie-interior"><div class="quien"><label for="por">Tu nombre:</label><input type="text" id="por" placeholder="tu nombre"><span class="msg" id="progreso"></span><span class="msg" id="estado"></span></div><button type="button" class="boton" id="confirmar">✓ Confirmar pedido</button></div></div>
<script>window.__DATOS__ = ${datosJson};</script>
<script src="${ASSETS}/../revisor/textos.js?v=${V}"></script>
<script src="${ASSETS}/pedido.js?v=${V}"></script>
</body>
</html>`;

return [{ json: { htmlPage } }];