// Puerta de datos del motor de rutas (HITL 1). Diseño, estructura y textos de la pantalla original
// "TaloX - 02 HITL 1 (Encuadre y Selección Web)", adaptados a los datos de puerta_datos_leer y a la decisión por ruta-decidir.
// Los scripts del repo talox-chat (hitl1/archivos.js, revisor/*) se cargan igual que en la pantalla original.
const d = $('Leer datos de la puerta').first().json || {};
const archivos = ((($input.first().json) || {}).archivos) || [];
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const R = 'https://lsd-xternum.github.io/talox-chat/';
const LOGO = '<img class="logo" src="' + R + 'revisor/logo.svg?v=8" alt="XTERNUM">';
const SCRIPTS = '<script src="' + R + 'hitl1/archivos.js?v=2"></script><script src="' + R + 'revisor/textos.js?v=1"></script><script src="' + R + 'revisor/dialogos.js?v=1"></script><script src="' + R + 'revisor/hitl-dialogos.js?v=4"></script><script src="' + R + 'revisor/avisos-hitl.js?v=3"></script>';

const cabeza = titulo => '<!DOCTYPE html>\n<html lang="es">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>' + titulo + '</title>\n  <link rel="preconnect" href="https://fonts.googleapis.com">\n  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n  <link href="https://fonts.googleapis.com/css2?family=Lato:wght@400;700&family=Montserrat:wght@600;700&display=swap" rel="stylesheet">\n  <link rel="stylesheet" href="' + R + 'hitl/hitl1.css?v=1">\n  <style>' + EXTRA + '</style>\n</head>\n';
const EXTRA = '.selector-plantilla{width:100%;font:inherit;font-size:14px;font-weight:700;padding:9px 12px;border-radius:8px;border:1.5px solid var(--borde);background:#fff;color:var(--negro);cursor:pointer}.selector-plantilla:focus{outline:2px solid var(--verde);outline-offset:1px;border-color:var(--verde)}.nota-celda{font-size:12.5px;color:var(--suave);margin-top:6px}.pregunta-campo{display:block;font-size:12.5px;color:var(--suave);margin-bottom:6px}@media (max-width:768px){.pie{position:static;box-shadow:none}.pagina{padding-bottom:16px}}';

if (!d || d.ok !== true) {
  const motivo = (d && d.motivo) || 'El enlace no es válido o ya venció.';
  const html = cabeza('XTERNUM · Validación de Encuadre') + '<body><div class="pagina"><div class="tarjeta"><div class="franja"></div><header class="cabecera"><div class="textos"><div class="paso">Triage y Encuadre · Validación Metodológica</div><h1>Esta pantalla ya no está activa</h1></div>' + LOGO + '</header><main id="contenido"><div class="confirmacion"><div class="cruz">✕</div><h2>' + esc(motivo) + '</h2><p>Si el pedido sigue en curso, abrilo de nuevo desde el muro de TaloX.</p></div></main></div></div></body></html>';
  return [{ json: { html } }];
}

const preguntas = Array.isArray(d.preguntas) ? d.preguntas : [];
const plantillas = Array.isArray(d.plantillas) ? d.plantillas : [];
const pPlantilla = preguntas.find(p => p.tipo === 'plantilla');
const pArchivos = preguntas.find(p => p.tipo === 'archivos_drive');
const pTexto = preguntas.find(p => p.tipo === 'texto_largo');

const alertas = [];
if (pPlantilla && !plantillas.length) alertas.push('No hay plantillas aprobadas para este producto. Sin plantilla TaloX no puede redactar: cancelá el pedido o pedí que se habilite una plantilla.');
const sinValidar = plantillas.filter(p => !p.validada).length;
if (sinValidar) alertas.push(sinValidar === 1 ? 'Una de las plantillas tiene el contrato sin validar por una persona: TaloX puede usarla, pero el resultado es menos predecible.' : sinValidar + ' plantillas tienen el contrato sin validar por una persona: TaloX puede usarlas, pero el resultado es menos predecible.');
if (pArchivos && !archivos.length) alertas.push('No se encontraron archivos en las carpetas de Drive de este cliente.');

const alertasHtml = alertas.length > 0
  ? '<div class="aviso-caja"><h4>⚠️ Diagnóstico y Observaciones de Triage (' + alertas.length + ')</h4><ul>' + alertas.map(a => '<li>' + esc(a) + '</li>').join('') + '</ul></div>'
  : '<div class="aviso-caja limpio"><h4>✓ Encuadre Metodológico Inicial Óptimo</h4><p style="margin:0;font-size:13.5px;color:var(--verde-texto);">La solicitud cuenta con los elementos necesarios para activar la redacción técnica sin discrepancias detectadas.</p></div>';

const opciones = plantillas.map(p => '<option value="' + esc(p.codigo) + '"' + (plantillas.length === 1 ? ' selected' : '') + '>' + esc(p.nombre) + (p.validada ? '' : ' (contrato sin validar)') + '</option>').join('');
const filaPlantilla = pPlantilla
  ? '<tr><th class="col-label">Plantilla</th><td><select class="selector-plantilla" id="plantilla">' + (plantillas.length === 1 ? '' : '<option value="">Elegí una plantilla</option>') + opciones + '</select><div class="nota-celda">' + esc(pPlantilla.pregunta || '') + '</div></td></tr>'
  : '';

let insumosHtml = '';
if (pArchivos) {
  if (!archivos.length) {
    insumosHtml = '<div class="aviso-caja" style="margin-top:8px;"><h4>📂 Sin documentos localizados en Google Drive</h4><p style="margin:0;font-size:13.5px;color:var(--texto);">No hay archivos en las carpetas de este cliente o proyecto. Podés seguir con el material que pegues en la sección 5, o subir los documentos a Drive y volver a abrir esta pantalla desde el muro.</p></div>';
  } else {
    const cards = archivos.map(f => '<div class="card-archivo" style="flex-direction:column; gap:8px;"><div class="card-archivo-info" style="width:100%;"><div class="tit"><span>' + esc(f.nombre) + '</span><a href="https://drive.google.com/open?id=' + esc(f.id) + '" target="_blank" title="Abrir archivo en Google Drive">↗ Abrir</a></div><div class="meta">Carpeta: <span class="insignia">' + esc(f.carpeta || 'Proyecto') + '</span>' + (f.modificado ? ' · ' + esc(f.modificado) : '') + '</div><p class="criterio">Criterio IA: Disponible en carpeta</p></div><div style="width:100%; border-top:1px dashed var(--borde); padding-top:8px; display:flex; align-items:center; justify-content:space-between; gap:10px;"><span style="font-size:11.5px; font-weight:700; color:var(--suave); text-transform:uppercase;">Clasificación:</span><select class="selector-rol-archivo" data-file-id="' + esc(f.id) + '" style="font-family:inherit; font-size:12px; font-weight:700; padding:5px 8px; border-radius:6px; border:1.5px solid var(--borde); background:#fff; color:var(--negro); cursor:pointer;"><option value="omitir" selected>❌ No incluir</option><option value="principal">🎯 Documento Principal</option><option value="contexto">📚 Doc de Contexto</option></select></div></div>').join('');
    insumosHtml = '<div class="grid-archivos">' + cards + '</div>';
  }
}

const docTxt = d.documentos > 1 && d.documento ? ' · Documento <strong>' + esc(d.documento) + ' de ' + esc(d.documentos) + '</strong>' : '';
const D = { ejecucion_id: d.ejecucion_id, token: d.token, objetivo: d.objetivo || '', preguntas, plantillas, archivos: archivos.map(a => ({ id: a.id, nombre: a.nombre, mimeType: a.mimeType })) };
const datosJs = JSON.stringify(D).replace(/</g, '\\u003c');

let n = 0;
const sec = (titulo, ayuda, cuerpo) => '<section class="seccion"><h2><span class="num">' + (++n) + '</span>' + titulo + '</h2>' + (ayuda ? '<p class="ayuda">' + ayuda + '</p>' : '') + cuerpo + '</section>';

let cuerpo = '';
cuerpo += sec('Diagnóstico y Resumen del Encargo', 'Lo que TaloX entendió del pedido.', alertasHtml + '<div class="resumen-box"><span class="lbl">Resumen Ejecutivo para el Consultor</span><p>' + esc(d.objetivo || 'Sin descripción del pedido.') + '</p></div>');
cuerpo += sec('Enrutamiento Técnico del Especialista', 'Qué servicio del catálogo se aplica y con qué plantilla se redacta.', '<table class="doc-table"><tr><th class="col-label">Servicio Oficial</th><td><strong>' + esc(d.producto_nombre || 'Servicio General') + '</strong></td></tr>' + filaPlantilla + '<tr><th class="col-label">Objetivo Concreto</th><td><textarea id="objetivo_concreto" rows="3">' + esc(d.objetivo || '') + '</textarea></td></tr></table>');
if (pArchivos) cuerpo += sec('Insumos y Materia Prima (Google Drive)', 'Clasifica cada archivo como Documento Principal, Documento de Contexto, o descártalo si no aplica:', insumosHtml);
cuerpo += sec('Esquema y Variables de Trabajo', 'Parámetros clave identificados para la matriz o entregable final:', '<table class="doc-table" id="tablaCampos"></table>');
if (pTexto) cuerpo += sec(pTexto.opcional ? 'Instrucciones Adicionales para el Especialista (Opcional)' : 'Material para el especialista', esc(pTexto.pregunta || ''), '<textarea id="instrucciones_especialista" rows="4"' + (pTexto.opcional ? '' : ' data-requerido') + ' placeholder="' + (pTexto.opcional ? 'Ej: Poner especial énfasis en los ejes de regulación de cara al directorio de fin de mes...' : 'Pegá acá la transcripción, las notas o el material a procesar.') + '"></textarea>');

const CLIENTE = String.raw`
var D = __DATOS__;
function $(id) { return document.getElementById(id); }
function e(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function autoAlto(t) { t.style.height = 'auto'; t.style.height = (t.scrollHeight + 4) + 'px'; }
function inicializarAlturas() { document.querySelectorAll('textarea').forEach(function (el) { autoAlto(el); if (!el.__alto) { el.__alto = 1; el.addEventListener('input', function () { autoAlto(el); }); } }); }
window.addEventListener('DOMContentLoaded', inicializarAlturas);
window.addEventListener('load', inicializarAlturas);
window.addEventListener('resize', inicializarAlturas);

var plantillaElegida = function () { var s = $('plantilla'); return s ? s.value : ''; };
function pide() { var c = plantillaElegida(); var p = D.plantillas.filter(function (x) { return x.codigo === c; })[0]; return (p && p.pide) || []; }
function pintarCampos() {
  var previos = {};
  document.querySelectorAll('[data-esquema-campo]').forEach(function (i) { previos[i.getAttribute('data-esquema-campo')] = i.value; });
  var campos = pide(), t = $('tablaCampos');
  if (!t) return;
  if (!plantillaElegida() && $('plantilla')) { t.innerHTML = '<tr><td colspan="2" style="text-align:center;color:var(--suave);">Elegí la plantilla en la sección 2 para ver los datos que necesita.</td></tr>'; return; }
  if (!campos.length) { t.innerHTML = '<tr><td colspan="2" style="text-align:center;color:var(--suave);">No se requieren variables fijas adicionales para este servicio.</td></tr>'; return; }
  t.innerHTML = campos.map(function (q) {
    return '<tr><th class="col-label">' + e(q.etiqueta || q.id) + '</th><td>' + (q.pregunta ? '<span class="pregunta-campo">' + e(q.pregunta) + '</span>' : '') +
      '<textarea rows="2" data-esquema-campo="' + e(q.id) + '">' + e(previos[q.id] || '') + '</textarea></td></tr>';
  }).join('');
  inicializarAlturas();
}
if ($('plantilla')) $('plantilla').addEventListener('change', pintarCampos);
pintarCampos();

function bloquearBotones(mensaje) {
  document.querySelectorAll('.boton, .boton-rechazo, .boton-iterar').forEach(function (b) { b.disabled = true; b.style.opacity = '0.5'; b.style.cursor = 'not-allowed'; });
  if (mensaje) { var b = $('btnAprobar'); if (b) b.textContent = mensaje; }
}
function desbloquearBotones() {
  document.querySelectorAll('.boton, .boton-rechazo, .boton-iterar').forEach(function (b) { b.disabled = false; b.style.opacity = '1'; b.style.cursor = 'pointer'; });
  var b = $('btnAprobar'); if (b) b.textContent = '✓ Aprobar y Lanzar Especialistas';
}
function confirmar(titulo, mensaje, esExito) {
  var cuerpo = $('contenido');
  cuerpo.innerHTML = '<div class="confirmacion">' + (esExito ? '<div class="tilde">✓</div>' : '<div class="cruz">✕</div>') + '<h2>' + titulo + '</h2><p>' + mensaje + '</p></div>';
  var pie = document.querySelector('.pie'); if (pie) pie.remove();
  window.scrollTo(0, 0);
}
function decidir(cuerpo) {
  return fetch(location.origin + '/webhook/ruta-decidir', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) })
    .then(function (r) { return r.json().catch(function () { return {}; }); });
}

function elegidos() {
  var out = [];
  document.querySelectorAll('.selector-rol-archivo').forEach(function (sel) {
    if (sel.value !== 'omitir') {
      var id = sel.getAttribute('data-file-id');
      var a = D.archivos.filter(function (x) { return x.id === id; })[0] || { id: id };
      out.push({ id: a.id, nombre: a.nombre, mimeType: a.mimeType, rol: sel.value });
    }
  });
  return out;
}
// Lo obligatorio se valida antes que la pregunta por los archivos (hitl-dialogos.js la llama primero).
function validarAntesDeAprobar() {
  var pPl = D.preguntas.filter(function (p) { return p.tipo === 'plantilla'; })[0];
  var pTx = D.preguntas.filter(function (p) { return p.tipo === 'texto_largo'; })[0];
  if (pPl && !plantillaElegida()) { alert('Elegí la plantilla del documento en la sección 2.'); if ($('plantilla')) $('plantilla').focus(); return false; }
  var vacio = null;
  document.querySelectorAll('[data-esquema-campo]').forEach(function (i) { if (!vacio && !i.value.trim()) vacio = i; });
  if (vacio) { alert('Completá los datos del entregable: sin ellos la plantilla queda con huecos.'); vacio.focus(); return false; }
  var material = $('instrucciones_especialista') ? $('instrucciones_especialista').value.trim() : '';
  if (pTx && !pTx.opcional && !material && !elegidos().length) { alert('Pegá el material o elegí al menos un archivo de Drive: el especialista necesita algo para trabajar.'); return false; }
  return true;
}

function enviarAprobacion() {
  var pPl = D.preguntas.filter(function (p) { return p.tipo === 'plantilla'; })[0];
  var pAr = D.preguntas.filter(function (p) { return p.tipo === 'archivos_drive'; })[0];
  var pTx = D.preguntas.filter(function (p) { return p.tipo === 'texto_largo'; })[0];
  if (!validarAntesDeAprobar()) return;
  var datosEncargo = {};
  document.querySelectorAll('[data-esquema-campo]').forEach(function (i) { datosEncargo[i.getAttribute('data-esquema-campo')] = i.value.trim(); });

  var clasificados = elegidos();
  var total = document.querySelectorAll('.selector-rol-archivo').length;
  var material = $('instrucciones_especialista') ? $('instrucciones_especialista').value.trim() : '';
  if (total > 0 && clasificados.length === 0) {
    if (!confirm('⚠️ Advertencia: No has seleccionado ningún archivo de Google Drive.\n¿Deseas continuar sin insumos del cliente (investigación y redacción autónoma)?')) return;
  }

  bloquearBotones('Enviando aprobación...');
  var datos = {};
  if (pPl) datos[pPl.id] = plantillaElegida();
  if (pAr) datos[pAr.id] = clasificados;
  if (pTx) datos[pTx.id] = material;
  if (Object.keys(datosEncargo).length) datos.datos_encargo = datosEncargo;
  var obj = $('objetivo_concreto') ? $('objetivo_concreto').value.trim() : '';
  if (obj && obj !== D.objetivo) datos.objetivo_concreto = obj;

  decidir({ ejecucion_id: D.ejecucion_id, token: D.token, decision: 'aprobado', datos: datos }).then(function (j) {
    if (j && j.ok) confirmar('¡Encuadre Aprobado!', 'La configuración metodológica ha sido validada y se ha notificado al orquestador para activar el pipeline de especialistas.', true);
    else { alert((j && (j.motivo || j.mensaje)) || 'No se pudo registrar tu respuesta.'); desbloquearBotones(); }
  }).catch(function (err) { alert('Error en el envío: ' + err.message); desbloquearBotones(); });
}

function cancelarEncargo() {
  var motivo = prompt('Describe brevemente el motivo de cancelación de esta solicitud:');
  if (motivo === null) return;
  if (!motivo.trim()) motivo = 'Cancelada por el consultor sin motivo especificado.';
  bloquearBotones('Cancelando solicitud...');
  decidir({ ejecucion_id: D.ejecucion_id, token: D.token, decision: 'cancelado', comentario: motivo.trim(), datos: { motivo_cancelacion: motivo.trim() } }).then(function (j) {
    if (j && j.ok) confirmar('Solicitud Cancelada', 'El encargo ha quedado detenido definitivamente sin activar especialistas ni consumir ejecuciones posteriores.', false);
    else { alert((j && (j.motivo || j.mensaje)) || 'No se pudo registrar tu respuesta.'); desbloquearBotones(); }
  }).catch(function (err) { alert('Error en el envío: ' + err.message); desbloquearBotones(); });
}
`.replace('__DATOS__', () => datosJs);

const html = cabeza('XTERNUM · Validación de Encuadre') + `<body>

  <form id="encuadreForm" onsubmit="return false;">
    <div class="pagina">
      <div class="tarjeta">
        <div class="franja"></div>
        <header class="cabecera">
          <div class="textos">
            <div class="paso">Triage y Encuadre · Validación Metodológica</div>
            <h1>` + esc(d.producto_nombre || 'Pedido de TaloX') + `</h1>
            <div class="sub">Cliente: <strong>` + esc(d.cliente || 'Cliente') + `</strong>` + docTxt + (d.solicitante ? ` · Solicitante: <strong>` + esc(d.solicitante) + `</strong>` : '') + `</div>
          </div>
          ` + LOGO + `
        </header>
        <main id="contenido">
          <div class="cuerpo">
            ` + cuerpo + `
          </div>
        </main>
      </div>
    </div>

    <div class="pie">
      <div class="pie-interior">
        <div class="fila-acciones-finales">
          <button type="button" class="boton-rechazo" id="btnCancelar" onclick="cancelarEncargo()">✕ Cancelar Encargo</button>
          <button type="button" class="boton" id="btnAprobar" onclick="enviarAprobacion()">✓ Aprobar y Lanzar Especialistas</button>
        </div>
      </div>
    </div>
  </form>

<scr` + `ipt>` + CLIENTE + `</scr` + `ipt>
` + SCRIPTS + `
</body>
</html>`;

return [{ json: { html } }];
