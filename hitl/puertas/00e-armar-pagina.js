// Puerta de revisión del motor de rutas (HITL 2). Diseño, estructura y textos de la pantalla original
// "TaloX - 03 HITL 2 (Revisión Final Web)", adaptados a los datos de puerta_revision_leer y a la decisión por ruta-decidir.
// Decisiones del motor: aprobado (con nivel de edición), devuelto (con lo que hay que cambiar) y cancelado.
const d = $input.first().json || {};
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const R = 'https://lsd-xternum.github.io/talox-chat/';
const LOGO = '<img class="logo" src="' + R + 'revisor/logo.svg?v=8" alt="XTERNUM">';
const SCRIPTS = '<script src="' + R + 'revisor/textos.js?v=1"></script><script src="' + R + 'revisor/dialogos.js?v=1"></script><script src="' + R + 'revisor/hitl-dialogos.js?v=4"></script><script src="' + R + 'revisor/avisos-hitl.js?v=3"></script>';
const EXTRA = '.niveles{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin-top:6px}.nivel{display:flex;gap:10px;align-items:flex-start;border:1.5px solid var(--borde);border-radius:10px;padding:12px 14px;background:#fff;cursor:pointer}.nivel:hover{border-color:var(--verde-3)}.nivel input{margin-top:3px;width:17px;height:17px;accent-color:var(--verde);flex:none}.nivel strong{display:block;font-family:"Montserrat",Arial,sans-serif;font-size:13.5px;color:var(--negro)}.nivel small{color:var(--suave);font-size:12.5px}.nivel.activo{border-color:var(--verde);background:#F3FAF5}.texto-borrador{white-space:pre-wrap;font-size:14.5px;line-height:1.6;color:var(--negro);margin:0}.sub-campo{font-family:"Montserrat",Arial,sans-serif;font-size:12.5px;font-weight:700;color:var(--verde-texto);text-transform:uppercase;letter-spacing:.04em;margin:14px 0 4px}.sub-campo:first-child{margin-top:0}.item-lista{border-left:3px solid var(--borde);padding-left:12px;margin:8px 0}@media (max-width:768px){.pie{position:static;box-shadow:none}.pagina{padding-bottom:16px}}';
const cabeza = titulo => '<!DOCTYPE html>\n<html lang="es">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>' + titulo + '</title>\n  <link rel="preconnect" href="https://fonts.googleapis.com">\n  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n  <link href="https://fonts.googleapis.com/css2?family=Lato:wght@400;700&family=Montserrat:wght@600;700&display=swap" rel="stylesheet">\n  <link rel="stylesheet" href="' + R + 'hitl/hitl2.css?v=1">\n  <style>' + EXTRA + '</style>\n</head>\n';

if (!d || d.ok !== true) {
  const motivo = (d && d.motivo) || 'El enlace no es válido o ya venció.';
  const html = cabeza('XTERNUM · Revisión Final') + '<body><div class="pagina"><div class="tarjeta"><div class="franja"></div><header class="cabecera"><div class="textos"><div class="paso">Aseguramiento de Calidad · Revisión Final</div><h1>Esta pantalla ya no está activa</h1></div>' + LOGO + '</header><main id="contenido"><div class="confirmacion"><div class="cruz">✕</div><h2>' + esc(motivo) + '</h2><p>Si el pedido sigue en curso, abrilo de nuevo desde el muro de TaloX.</p></div></main></div></div></body></html>';
  return [{ json: { html } }];
}

const aud = d.auditoria || {};
const pts = (aud.puntuacion == null || aud.puntuacion === '') ? null : Number(aud.puntuacion);
const escala = pts != null && pts <= 10 ? 10 : 100;
const rel = pts == null ? null : pts / escala;
const badgeColor = rel == null ? 'var(--suave)' : rel >= 0.8 ? 'var(--verde-texto)' : (rel >= 0.6 ? '#D97706' : 'var(--error)');
const badgeBg = rel == null ? '#EEF0EC' : rel >= 0.8 ? '#EBF5EC' : (rel >= 0.6 ? '#FEF3C7' : '#FEE2E2');
const obs = Array.isArray(aud.observaciones_menores) ? aud.observaciones_menores : [];
const scoreHtml = '<div class="caja-auditoria" style="border-left-color: ' + badgeColor + ';"><div class="caja-auditoria-cab"><h4>🛡️ Control de Calidad y Auditoría XTERNUM</h4><span class="score-badge" style="background:' + badgeBg + '; color:' + badgeColor + ';">Score: ' + (pts == null ? 'N/A' : esc(pts) + '/' + escala) + '</span></div><div class="caja-auditoria-det"><strong>Estado:</strong> ' + (d.auditor_aprobo === false ? 'No aprobado por el auditor tras el reintento' : 'Aprobado por el auditor') + '<br>' + (aud.resumen ? '<p style="margin:8px 0 0;">' + esc(aud.resumen) + '</p>' : '') + (obs.length ? '<strong style="display:block;margin-top:8px;">Observaciones:</strong><ul style="margin:4px 0 0 0; padding-left:18px;">' + obs.map(o => '<li>' + esc(typeof o === 'object' ? (o.motivo || JSON.stringify(o)) : o) + '</li>').join('') + '</ul>' : '') + '</div></div>';

// El borrador se muestra completo, con la misma presentación de bloques y tablas de la pantalla original.
const nombre = k => { const t = String(k || '').replace(/_/g, ' ').trim(); return t.charAt(0).toUpperCase() + t.slice(1); };
const esFilas = v => Array.isArray(v) && v.length > 0 && v.every(x => x && typeof x === 'object' && !Array.isArray(x));
const tabla = filas => {
  const cols = [...new Set(filas.flatMap(f => Object.keys(f)))];
  return '<div style="overflow-x:auto;"><table class="doc-table" style="margin:0;"><thead><tr>' + cols.map(c => '<th>' + esc(nombre(c)) + '</th>').join('') + '</tr></thead><tbody>' + filas.map(f => '<tr>' + cols.map(c => '<td>' + valor(f[c], true) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
};
const valor = (v, enCelda) => {
  if (v == null || v === '') return '<span style="color:var(--suave);">—</span>';
  if (typeof v !== 'object') return enCelda ? esc(v).replace(/\n/g, '<br>') : '<p class="texto-borrador">' + esc(v) + '</p>';
  if (esFilas(v)) return tabla(v);
  if (Array.isArray(v)) return v.map(x => '<div class="item-lista">' + valor(x, enCelda) + '</div>').join('');
  return Object.keys(v).map(k => '<div class="sub-campo">' + esc(nombre(k)) + '</div>' + valor(v[k], enCelda)).join('');
};
const b = d.borrador && typeof d.borrador === 'object' ? d.borrador : {};
const claves = Object.keys(b);
const bloques = claves.map(k => '<div class="bloque-form"><div class="bloque-form-cab"><h3>' + (esFilas(b[k]) ? '📊 ' : '') + esc(nombre(k)) + (esFilas(b[k]) ? ' (' + b[k].length + ')' : '') + '</h3></div><div class="bloque-form-cuerpo">' + valor(b[k], false) + '</div></div>').join('');

const titulo = d.plantilla_nombre || d.producto_nombre || 'Entregable de Consultoría';
const docTxt = d.documentos > 1 && d.documento ? ' · Documento <strong>' + esc(d.documento) + ' de ' + esc(d.documentos) + '</strong>' : '';
const NIVELES = [['sin_edicion', 'Sin edición', 'Lo aprobás tal cual.'], ['edicion_menor', 'Edición menor', 'Cambios puntuales.'], ['rehecho', 'Rehecho', 'Tuviste que reescribir casi todo.']];
const nivelesHtml = '<div class="niveles">' + NIVELES.map(n => '<label class="nivel"><input type="radio" name="nivel_aprob" value="' + n[0] + '"><span><strong>' + n[1] + '</strong><small>' + n[2] + '</small></span></label>').join('') + '</div>';

const D = { ejecucion_id: d.ejecucion_id, token: d.token };
const CLIENTE = String.raw`
var D = __DATOS__;
function $(id) { return document.getElementById(id); }
document.querySelectorAll('input[name=nivel_aprob]').forEach(function (r) { r.addEventListener('change', function () { document.querySelectorAll('.nivel').forEach(function (l) { l.classList.toggle('activo', !!l.querySelector('input:checked')); }); }); });
function nivel() { var r = document.querySelector('input[name=nivel_aprob]:checked'); return r ? r.value : ''; }
function bloquearBotones(mensaje) {
  document.querySelectorAll('.boton, .boton-rechazo, .boton-iterar').forEach(function (b) { b.disabled = true; b.style.opacity = '0.5'; b.style.cursor = 'not-allowed'; });
  if (mensaje) { var b = $('btnAprobar'); if (b) b.textContent = mensaje; }
}
function desbloquearBotones() {
  document.querySelectorAll('.boton, .boton-rechazo, .boton-iterar').forEach(function (b) { b.disabled = false; b.style.opacity = '1'; b.style.cursor = 'pointer'; });
  var b = $('btnAprobar'); if (b) b.textContent = '✓ Aprobar y generar el documento';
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
function fallo(j) { alert((j && (j.motivo || j.mensaje)) || 'No se pudo registrar tu respuesta.'); desbloquearBotones(); }
function validarAntesDeAprobar() {
  if (!nivel()) { alert('Antes de aprobar, elegí cuánto editaste el borrador en la sección «Tu decisión».'); var s = $('secNivel'); if (s) s.scrollIntoView({ behavior: 'smooth', block: 'center' }); return false; }
  return true;
}
function enviarAprobacion() {
  if (!validarAntesDeAprobar()) return;
  bloquearBotones('Publicando...');
  decidir({ ejecucion_id: D.ejecucion_id, token: D.token, decision: 'aprobado', datos: { nivel_aprobacion: nivel() } }).then(function (j) {
    if (j && j.ok) confirmar('¡Borrador aprobado!', 'TaloX arma el documento con la plantilla de <b>XTERNUM</b> y te avisa en el muro con el enlace.', true);
    else fallo(j);
  }).catch(function (err) { alert('Error en el envío: ' + err.message); desbloquearBotones(); });
}
function solicitarIteracion() {
  var feedback = $('feedbackInput').value.trim();
  if (!feedback) { alert('Por favor ingresa una indicación de ajuste para que la IA pueda re-escribir el borrador.'); $('feedbackInput').focus(); return; }
  bloquearBotones('Iterando...');
  decidir({ ejecucion_id: D.ejecucion_id, token: D.token, decision: 'devuelto', comentario: feedback }).then(function (j) {
    if (j && j.ok) confirmar('¡Iteración Solicitada!', 'El agente técnico volverá a redactar el contenido considerando: ' + feedback.replace(/</g, '&lt;') + '. Te avisamos en el muro cuando el nuevo borrador esté listo.', true);
    else fallo(j);
  }).catch(function (err) { alert('Error en el envío: ' + err.message); desbloquearBotones(); });
}
function cancelarEncargo() {
  var motivo = prompt('Motivo por el cual frenas la publicación:');
  if (motivo === null) return;
  if (!motivo.trim()) motivo = 'Pedido cancelado por el consultor sin motivo.';
  bloquearBotones('Cancelando...');
  decidir({ ejecucion_id: D.ejecucion_id, token: D.token, decision: 'cancelado', comentario: motivo.trim() }).then(function (j) {
    if (j && j.ok) confirmar('Pedido cancelado', 'El pedido quedó detenido: TaloX no generará este documento.', false);
    else fallo(j);
  }).catch(function (err) { alert('Error en el envío: ' + err.message); desbloquearBotones(); });
}
`.replace('__DATOS__', () => JSON.stringify(D));

const html = cabeza('XTERNUM · Revisión Final') + `<body>

  <form id="revisionForm" onsubmit="return false;">
    <div class="pagina">
      <div class="tarjeta">
        <div class="franja"></div>
        <header class="cabecera">
          <div class="textos">
            <div class="paso">Aseguramiento de Calidad · Revisión Final</div>
            <h1>` + esc(titulo) + `</h1>
            <div class="sub">Cliente: <strong>` + esc(d.cliente || 'Cliente') + `</strong>` + docTxt + (d.solicitante ? ` · Solicitante: <strong>` + esc(d.solicitante) + `</strong>` : '') + `</div>
          </div>
          ` + LOGO + `
        </header>
        <main id="contenido">
          <div class="cuerpo">
            <section class="seccion">
              <h2><span class="num">1</span>Reporte de Auditoría</h2>
              ` + scoreHtml + `
            </section>
            <section class="seccion">
              <h2><span class="num">2</span>Borrador para revisar</h2>
              <p class="ayuda">Esto es lo que redactó el especialista, campo por campo. Si está bien, aprobalo y TaloX lo vuelca en la plantilla de <b>XTERNUM</b>. Si hay que cambiar algo, escribilo abajo y pedí que se redacte de nuevo.</p>
              ` + (d.objetivo ? '<div class="resumen-box"><span class="lbl">Objetivo del pedido</span><p>' + esc(d.objetivo) + '</p></div>' : '') + `
              ` + (bloques || '<p style="color:var(--suave);">No se recibieron secciones para este entregable.</p>') + `
            </section>
            <section class="seccion" id="secNivel">
              <h2><span class="num">3</span>Tu decisión</h2>
              <p class="ayuda">Si lo aprobás, indicá cuánto tuviste que editar este borrador. Si necesita cambios antes de aprobarlo, no elijas nada y usá «Redactar de nuevo» en la barra de abajo.</p>
              ` + nivelesHtml + `
            </section>
          </div>
        </main>
      </div>
    </div>

    <div class="pie">
      <div class="pie-interior">
        <div class="iteracion-caja">
          <input type="text" id="feedbackInput" placeholder="¿Reescribir con IA? Ej: Bajar un poco el tono formal, o detallar más la etapa 2...">
          <button type="button" class="boton-iterar" id="btnIterar" onclick="solicitarIteracion()">🔄 Re-iterar con IA</button>
        </div>
        <div class="fila-acciones-finales">
          <button type="button" class="boton-rechazo" id="btnCancelar" onclick="cancelarEncargo()">✕ Cancelar el pedido</button>
          <button type="button" class="boton" id="btnAprobar" onclick="enviarAprobacion()">✓ Aprobar y generar el documento</button>
        </div>
      </div>
    </div>
  </form>

<scr` + `ipt>` + CLIENTE + `</scr` + `ipt>
` + SCRIPTS + `
</body>
</html>`;

return [{ json: { html } }];
