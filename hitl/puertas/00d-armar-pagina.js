// Puerta de datos del motor de rutas (HITL 1). Diseño, estructura y textos de la pantalla original
// "TaloX - 02 HITL 1 (Encuadre y Selección Web)", adaptados a los datos de puerta_datos_leer y a la decisión por ruta-decidir.
// Código fuente en el repo talox-chat: hitl/puertas/00d-armar-pagina.js
const d = $('Leer datos de la puerta').first().json || {};
const archivos = ((($input.first().json) || {}).archivos) || [];
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const R = 'https://lsd-xternum.github.io/talox-chat/';
const LOGO = '<img class="logo" src="' + R + 'revisor/logo.svg?v=8" alt="XTERNUM">';
const SCRIPTS = '<script src="' + R + 'hitl1/archivos.js?v=2"></script><script src="' + R + 'revisor/textos.js?v=1"></script><script src="' + R + 'revisor/dialogos.js?v=1"></script><script src="' + R + 'revisor/hitl-dialogos.js?v=4"></script><script src="' + R + 'revisor/avisos-hitl.js?v=4"></script>';

const cabeza = titulo => '<!DOCTYPE html>\n<html lang="es">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>' + titulo + '</title>\n  <link rel="preconnect" href="https://fonts.googleapis.com">\n  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n  <link href="https://fonts.googleapis.com/css2?family=Lato:wght@400;700&family=Montserrat:wght@600;700&display=swap" rel="stylesheet">\n  <link rel="stylesheet" href="' + R + 'hitl/hitl1.css?v=1">\n  <style>' + EXTRA + '</style>\n</head>\n';
const EXTRA = '.selector-plantilla{width:100%;font:inherit;font-size:14px;font-weight:700;padding:9px 12px;border-radius:8px;border:1.5px solid var(--borde);background:#fff;color:var(--negro);cursor:pointer}.selector-plantilla:focus{outline:2px solid var(--verde);outline-offset:1px;border-color:var(--verde)}.nota-celda{font-size:12.5px;color:var(--suave);margin-top:6px}.pregunta-campo{display:block;font-size:12.5px;color:var(--suave);margin-bottom:6px}.req{color:var(--error);font-weight:700}.guia-caja{background:#F3FAF5;border:1px solid #CFE8D6;border-left:5px solid var(--verde);border-radius:8px;padding:14px 18px;margin:10px 0 0}.guia-caja h4{font-family:"Montserrat",Arial,sans-serif;font-size:14px;margin:0 0 6px;color:var(--verde-texto)}.guia-caja p,.guia-caja li{font-size:13.5px;line-height:1.55;color:var(--texto);margin:0 0 6px}.guia-caja ul{margin:4px 0 6px;padding-left:20px}.opt{color:var(--suave);font-weight:400}@media (max-width:768px){.pie{position:static;box-shadow:none}.pagina{padding-bottom:16px}}';

if (!d || d.ok !== true) {
  const motivo = (d && d.motivo) || 'El enlace no es válido o ya venció.';
  const html = cabeza('XTERNUM · Validación de Encuadre') + '<body><div class="pagina"><div class="tarjeta"><div class="franja"></div><header class="cabecera"><div class="textos"><div class="paso">Triage y Encuadre · Validación Metodológica</div><h1>Esta pantalla ya no está activa</h1></div>' + LOGO + '</header><main id="contenido"><div class="confirmacion"><div class="cruz">✕</div><h2>' + esc(motivo) + '</h2><p>Si el pedido sigue en curso, ábrelo de nuevo desde el muro de TaloX.</p></div></main></div></div></body></html>';
  return [{ json: { html } }];
}

const preguntas = Array.isArray(d.preguntas) ? d.preguntas : [];
const plantillas = Array.isArray(d.plantillas) ? d.plantillas : [];
const pPlantilla = preguntas.find(p => p.tipo === 'plantilla');
const pArchivos = preguntas.find(p => p.tipo === 'archivos_drive');
const pTexto = preguntas.find(p => p.tipo === 'texto_largo');

const vocab = d.vocabulario || {};
// Numeración de las secciones: se calcula una vez y las ayudas la citan, para que nunca queden desfasadas.
const NUM = { diag: 1, enr: 2 };
NUM.ins = pArchivos ? 3 : 0;
NUM.esq = pArchivos ? 4 : 3;
NUM.mat = pTexto ? NUM.esq + 1 : 0;

const alertas = [];
if (pPlantilla && !plantillas.length) alertas.push('No hay plantillas aprobadas para este producto. Sin plantilla TaloX no puede redactar: cancela el pedido o pide que se habilite una plantilla.');
const sinValidar = plantillas.filter(p => !p.validada).length;
if (sinValidar) alertas.push(sinValidar === 1 ? 'Una de las plantillas tiene el contrato sin validar por una persona: TaloX puede usarla, pero el resultado es menos predecible.' : sinValidar + ' plantillas tienen el contrato sin validar por una persona: TaloX puede usarlas, pero el resultado es menos predecible.');
if (pArchivos && !archivos.length) alertas.push('No se encontraron archivos en las carpetas de Drive de este cliente.');

const alertasHtml = alertas.length > 0
  ? '<div class="aviso-caja"><h4>⚠️ Diagnóstico y Observaciones de Triage (' + alertas.length + ')</h4><ul>' + alertas.map(a => '<li>' + esc(a) + '</li>').join('') + '</ul></div>'
  : '<div class="aviso-caja limpio"><h4>✓ Encuadre Metodológico Inicial Óptimo</h4><p style="margin:0;font-size:13.5px;color:var(--verde-texto);">La solicitud cuenta con los elementos necesarios para activar la redacción técnica sin discrepancias detectadas.</p></div>';

const opciones = plantillas.map(p => '<option value="' + esc(p.codigo) + '"' + (plantillas.length === 1 ? ' selected' : '') + '>' + esc(p.nombre) + (p.validada ? '' : ' (contrato sin validar)') + '</option>').join('');
const notaPlantilla = 'Es el documento modelo que TaloX va a completar. Al elegirla, abajo ves qué datos te pide y de dónde saca TaloX cada campo.' + (d.documentos > 1 && d.documento ? ' <strong>Documento ' + esc(d.documento) + ' de ' + esc(d.documentos) + ' del producto:</strong> elige la única plantilla de la lista para confirmarla.' : '');
const filaPlantilla = pPlantilla
  ? '<tr><th class="col-label">Plantilla</th><td><select class="selector-plantilla" id="plantilla">' + (plantillas.length === 1 ? '' : '<option value="">Elige una plantilla</option>') + opciones + '</select><div class="nota-celda">' + notaPlantilla + '</div><div id="resumenPlantilla"></div></td></tr>'
  : '';

let insumosHtml = '';
if (pArchivos) {
  if (!archivos.length) {
    insumosHtml = '<div class="aviso-caja" style="margin-top:8px;"><h4>📂 Sin documentos localizados en Google Drive</h4><p style="margin:0;font-size:13.5px;color:var(--texto);">No hay archivos en las carpetas de este cliente o proyecto. Puedes seguir con el material que pegues en la sección ' + (NUM.mat || NUM.esq) + ', o subir los documentos a Drive y volver a abrir esta pantalla desde el muro.</p></div>';
  } else {
    const cards = archivos.map(f => '<div class="card-archivo" style="flex-direction:column; gap:8px;"><div class="card-archivo-info" style="width:100%;"><div class="tit"><span>' + esc(f.nombre) + '</span><a href="https://drive.google.com/open?id=' + esc(f.id) + '" target="_blank" title="Abrir archivo en Google Drive">↗ Abrir</a></div><div class="meta">Carpeta: <span class="insignia">' + esc(f.carpeta || 'Proyecto') + '</span>' + (f.modificado ? ' · ' + esc(f.modificado) : '') + '</div></div><div style="width:100%; border-top:1px dashed var(--borde); padding-top:8px; display:flex; align-items:center; justify-content:space-between; gap:10px;"><span style="font-size:11.5px; font-weight:700; color:var(--suave); text-transform:uppercase;">Qué hacer con este archivo:</span><select class="selector-rol-archivo" data-file-id="' + esc(f.id) + '" style="font-family:inherit; font-size:12px; font-weight:700; padding:5px 8px; border-radius:6px; border:1.5px solid var(--borde); background:#fff; color:var(--negro); cursor:pointer;"><option value="omitir" selected>❌ No incluir</option><option value="principal">🎯 Documento Principal</option><option value="contexto">📚 Doc de Contexto</option></select></div></div>').join('');
    insumosHtml = '<div class="grid-archivos">' + cards + '</div>';
  }
}

const D = { ejecucion_id: d.ejecucion_id, token: d.token, objetivo: d.objetivo || '', preguntas, plantillas, vocabulario: vocab, nums: NUM, archivos: archivos.map(a => ({ id: a.id, nombre: a.nombre, mimeType: a.mimeType })) };
const datosJs = JSON.stringify(D).replace(/</g, '\\u003c');
const docTxt = d.documentos > 1 && d.documento ? ' · Documento <strong>' + esc(d.documento) + ' de ' + esc(d.documentos) + '</strong>' : '';

const sec = (num, titulo, ayuda, cuerpo) => '<section class="seccion"><h2><span class="num">' + num + '</span>' + titulo + '</h2>' + (ayuda ? '<p class="ayuda">' + ayuda + '</p>' : '') + cuerpo + '</section>';

let cuerpo = '';
cuerpo += sec(NUM.diag, 'Diagnóstico y Resumen del Encargo', 'Lo que TaloX entendió del pedido. Si algo no coincide con lo que querías, corrígelo en «Objetivo concreto» (sección ' + NUM.enr + ') o cancela el encargo.', alertasHtml + '<div class="resumen-box"><span class="lbl">Resumen Ejecutivo para el Consultor</span><p>' + esc(d.objetivo || 'Sin descripción del pedido.') + '</p></div>');
cuerpo += sec(NUM.enr, 'Enrutamiento Técnico del Especialista', 'Qué servicio del catálogo se aplica y con qué plantilla se redacta.', '<table class="doc-table"><tr><th class="col-label">Servicio Oficial</th><td><strong>' + esc(d.producto_nombre || 'Servicio General') + '</strong><div class="nota-celda">Es el producto que se pidió. Si no es el correcto, cancela el encargo (botón de abajo) y vuelve a pedirlo desde TaloX.</div></td></tr>' + filaPlantilla + '<tr><th class="col-label">Objetivo Concreto</th><td><textarea id="objetivo_concreto" rows="3">' + esc(d.objetivo || '') + '</textarea><div class="nota-celda">Para qué se hace este documento y qué decisión del cliente apoya. El especialista lo toma como objetivo al redactar: edítalo solo si quedó impreciso.</div></td></tr></table>');
if (pArchivos) cuerpo += sec(NUM.ins, 'Insumos y Materia Prima (Google Drive)', 'Estos son los archivos de las carpetas de este cliente. Para cada uno, elige «Documento Principal» o «Doc de Contexto» si TaloX debe leerlo, o déjalo en «No incluir» si no aplica. Lo que no incluyas no se lee.' + (pTexto ? ' Si no hay nada en Drive, puedes pegar el material en la sección ' + NUM.mat + '.' : ''), insumosHtml);
cuerpo += sec(NUM.esq, 'Esquema y Variables de Trabajo', 'Datos que la plantilla necesita y que TaloX no puede sacar de los documentos: los escribes tú. Cada recuadro dice qué poner. Los campos con <span class="req">*</span> son obligatorios y los marcados «opcional» puedes dejarlos vacíos.', '<table class="doc-table" id="tablaCampos"></table><div id="notaFecha"></div>');
if (pTexto) cuerpo += sec(NUM.mat, pTexto.opcional ? 'Instrucciones Adicionales para el Especialista (Opcional)' : 'Material para el especialista', pTexto.opcional
  ? 'Si quieres, escribe aquí el enfoque que debe tener el documento o pega material que no esté en Drive. El especialista lo recibe junto con los archivos que elegiste.'
  : 'Pega aquí la transcripción, las notas o el material a procesar. ' + (NUM.ins ? 'Si ya elegiste archivos de Drive en la sección ' + NUM.ins + ', puedes dejarlo vacío.' : ''),
  '<textarea id="instrucciones_especialista" rows="4"' + (pTexto.opcional ? '' : ' data-requerido') + ' placeholder="' + (pTexto.opcional ? 'Ej: dar más peso a la visión de largo plazo, o usar un tono más ejecutivo.' : 'Pega aquí la transcripción, las notas o el material a procesar.') + '"></textarea>');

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
function plantillaActual() { var c = plantillaElegida(); return D.plantillas.filter(function (x) { return x.codigo === c; })[0] || null; }
function pide() { var p = plantillaActual(); return (p && p.pide) || []; }
function voc(tipo, cod) { return (D.vocabulario && D.vocabulario[tipo] && D.vocabulario[tipo][cod]) || null; }
var ORDEN_ORIGEN = ['dato_del_encargo', 'trabajo_de_campo', 'trabajo_validado', 'fuentes_externas', 'conocimiento_metodologico', 'armado_a_partir_de_otros'];
// Qué hará TaloX con la plantilla elegida: los campos agrupados por de dónde salen (todo sale del contrato y del vocabulario, no del código).
function pintarResumen() {
  var box = $('resumenPlantilla'); if (!box) return;
  var p = plantillaActual();
  if (!p || !p.guia || !p.guia.campos) { box.innerHTML = ''; return; }
  var campos = p.guia.campos, grupos = {}, tablas = [];
  Object.keys(campos).forEach(function (k) {
    var c = campos[k];
    if (c.tipo === 'tabla') { tablas.push(c.etiqueta || k); return; }
    if (c.tipo === 'bloque' || !c.origen) return;
    (grupos[c.origen] = grupos[c.origen] || []).push(c.etiqueta || k);
  });
  var html = '';
  ORDEN_ORIGEN.concat(Object.keys(grupos).filter(function (o) { return ORDEN_ORIGEN.indexOf(o) < 0; })).forEach(function (o) {
    if (!grupos[o]) return;
    var v = voc('origen', o) || { etiqueta: o, descripcion: '' };
    var extra = o === 'trabajo_de_campo' ? ' <strong>Para estos campos necesitas aportar material</strong> (archivos de Drive o texto pegado).' : (o === 'dato_del_encargo' ? ' Los que no estén en el pedido te los pide la sección ' + D.nums.esq + '.' : '');
    html += '<li><strong>' + e(v.etiqueta) + ':</strong> ' + e(grupos[o].join(', ')) + '. <span style="color:var(--suave);">' + e(v.descripcion) + '</span>' + extra + '</li>';
  });
  if (tablas.length) html += '<li><strong>Tablas que TaloX completa con filas:</strong> ' + e(tablas.join(', ')) + '.</li>';
  box.innerHTML = html ? '<div class="guia-caja"><h4>Qué hará TaloX con esta plantilla</h4><ul style="list-style:disc;">' + html + '</ul></div>' : '';
}
function pintarCampos() {
  var previos = {};
  document.querySelectorAll('[data-esquema-campo]').forEach(function (i) { previos[i.getAttribute('data-esquema-campo')] = i.value; });
  var campos = pide(), t = $('tablaCampos'), nf = $('notaFecha');
  if (!t) return;
  if (nf) nf.innerHTML = '';
  if (!plantillaElegida() && $('plantilla')) { t.innerHTML = '<tr><td colspan="2" style="text-align:center;color:var(--suave);">Elige la plantilla en la sección ' + D.nums.enr + ' para ver los datos que necesita.</td></tr>'; return; }
  var p = plantillaActual(), g = (p && p.guia && p.guia.campos) || {};
  if (nf && p) {
    var fechas = Object.keys(g).filter(function (k) { return g[k].origen === 'dato_del_encargo' && g[k].formato === 'fecha'; }).map(function (k) { return g[k].etiqueta || k; });
    if (fechas.length) nf.innerHTML = '<p class="nota-celda" style="margin:0 0 12px;">' + e(fechas.join(', ')) + ': se completa sola con la fecha de hoy, no tienes que escribirla.</p>';
  }
  if (!campos.length) { t.innerHTML = '<tr><td colspan="2" style="text-align:center;color:var(--suave);">Esta plantilla no te pide datos adicionales: TaloX los saca de los documentos y del pedido.</td></tr>'; return; }
  t.innerHTML = campos.map(function (q) {
    var f = voc('formato', (g[q.id] || {}).formato);
    var ayuda = (q.pregunta ? e(q.pregunta) : 'Completa este dato tal como debe aparecer en el documento.') + (f ? ' <span class="opt">(' + e(f.descripcion.replace(/\.$/, '')) + ')</span>' : '');
    var opc = q.obligatorio === false;
    return '<tr><th class="col-label">' + e(q.etiqueta || q.id) + (opc ? ' <span class="opt">(opcional)</span>' : ' <span class="req" title="Obligatorio">*</span>') + '</th><td><span class="pregunta-campo">' + ayuda + (opc ? ' <span class="opt">Puedes dejarlo vacío.</span>' : '') + '</span>' +
      '<textarea rows="2" data-esquema-campo="' + e(q.id) + '"' + (opc ? '' : ' data-obligatorio') + '>' + e(previos[q.id] || '') + '</textarea></td></tr>';
  }).join('');
  inicializarAlturas();
}
if ($('plantilla')) $('plantilla').addEventListener('change', function () { pintarResumen(); pintarCampos(); });
pintarResumen();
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
  if (pPl && !plantillaElegida()) { alert('Elige la plantilla del documento en la sección ' + D.nums.enr + '.'); if ($('plantilla')) $('plantilla').focus(); return false; }
  var vacio = null;
  document.querySelectorAll('[data-esquema-campo][data-obligatorio]').forEach(function (i) { if (!vacio && !i.value.trim()) vacio = i; });
  if (vacio) { alert('Completa los datos obligatorios de la sección ' + D.nums.esq + ': sin ellos la plantilla queda con huecos.'); vacio.focus(); return false; }
  var material = $('instrucciones_especialista') ? $('instrucciones_especialista').value.trim() : '';
  if (pTx && !pTx.opcional && !material && !elegidos().length) { alert('Pega el material o elige al menos un archivo de Drive: el especialista necesita algo para trabajar.'); return false; }
  return true;
}

function enviarAprobacion() {
  var pPl = D.preguntas.filter(function (p) { return p.tipo === 'plantilla'; })[0];
  var pAr = D.preguntas.filter(function (p) { return p.tipo === 'archivos_drive'; })[0];
  var pTx = D.preguntas.filter(function (p) { return p.tipo === 'texto_largo'; })[0];
  if (!validarAntesDeAprobar()) return;
  var datosEncargo = {};
  document.querySelectorAll('[data-esquema-campo]').forEach(function (i) { var v = i.value.trim(); if (v || i.hasAttribute('data-obligatorio')) datosEncargo[i.getAttribute('data-esquema-campo')] = v; });

  var clasificados = elegidos();
  var total = document.querySelectorAll('.selector-rol-archivo').length;
  var material = $('instrucciones_especialista') ? $('instrucciones_especialista').value.trim() : '';
  if (total > 0 && clasificados.length === 0) {
    if (!confirm('No elegiste ningún archivo de Google Drive.\n¿Continuar sin material del cliente? TaloX redactará solo con lo que tiene.')) return;
  }

  bloquearBotones('Enviando aprobación...');
  var datos = {};
  if (pPl) datos[pPl.id] = plantillaElegida();
  if (pAr) datos[pAr.id] = clasificados;
  if (pTx) datos[pTx.id] = material;
  if (Object.keys(datosEncargo).length) datos.datos_encargo = datosEncargo;
  var obj = $('objetivo_concreto') ? $('objetivo_concreto').value.trim() : '';
  if (obj && obj !== D.objetivo) datos.objetivo = obj;

  decidir({ ejecucion_id: D.ejecucion_id, token: D.token, decision: 'aprobado', datos: datos }).then(function (j) {
    if (j && j.ok) confirmar('¡Encuadre Aprobado!', 'La configuración metodológica ha sido validada y se ha notificado al orquestador para activar el pipeline de especialistas.', true);
    else { alert((j && (j.motivo || j.mensaje)) || 'No se pudo registrar tu respuesta.'); desbloquearBotones(); }
  }).catch(function (err) { alert('Error en el envío: ' + err.message); desbloquearBotones(); });
}

function cancelarEncargo() {
  var motivo = prompt('¿Por qué cancelas este encargo? Escribe el motivo: queda registrado.');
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

