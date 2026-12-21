// Puerta de revisión del motor de rutas (HITL 2). Diseño, estructura y textos de la pantalla original
// "TaloX - 03 HITL 2 (Revisión Final Web)", adaptados a los datos de puerta_revision_leer y a la decisión por ruta-decidir.
// Código fuente en el repo talox-chat: hitl/puertas/00e-armar-pagina.js
const d = $input.first().json || {};
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const R = 'https://lsd-xternum.github.io/talox-chat/';
const LOGO = '<img class="logo" src="' + R + 'revisor/logo.svg?v=8" alt="XTERNUM">';
const SCRIPTS = '<script src="' + R + 'revisor/textos.js?v=1"></script><script src="' + R + 'revisor/dialogos.js?v=1"></script><script src="' + R + 'revisor/hitl-dialogos.js?v=4"></script><script src="' + R + 'revisor/avisos-hitl.js?v=4"></script>';
const EXTRA = '.niveles{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin-top:6px}.nivel{display:flex;gap:10px;align-items:flex-start;border:1.5px solid var(--borde);border-radius:10px;padding:12px 14px;background:#fff;cursor:pointer}.nivel:hover{border-color:var(--verde-3)}.nivel input{margin-top:3px;width:17px;height:17px;accent-color:var(--verde);flex:none}.nivel strong{display:block;font-family:"Montserrat",Arial,sans-serif;font-size:13.5px;color:var(--negro)}.nivel small{color:var(--suave);font-size:12.5px}.nivel.activo{border-color:var(--verde);background:#F3FAF5}.texto-borrador{white-space:pre-wrap;font-size:14.5px;line-height:1.6;color:var(--negro);margin:0}.sub-campo{font-family:"Montserrat",Arial,sans-serif;font-size:12.5px;font-weight:700;color:var(--verde-texto);text-transform:uppercase;letter-spacing:.04em;margin:14px 0 4px}.sub-campo:first-child{margin-top:0}.item-lista{border-left:3px solid var(--borde);padding-left:12px;margin:8px 0}.md p{margin:0 0 8px;font-size:14.5px;line-height:1.6;color:var(--negro)}.md p:last-child{margin-bottom:0}.md ul,.md ol{margin:4px 0 10px;padding-left:22px;font-size:14.5px;line-height:1.6;color:var(--negro)}.md li{margin:2px 0}.md table.doc-table{margin:4px 0 12px}.md table.doc-table th{white-space:normal}.marca{background:#FFF1B8;border-radius:4px;padding:0 4px;font-weight:700;font-size:.92em;color:#6B4E00}.insignias{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}.insignia-campo{font-size:11.5px;font-weight:700;color:var(--turquesa);background:#EAF3F7;border-radius:999px;padding:2px 10px}.que-se-pidio{margin:0 0 12px;font-size:13px;color:var(--suave)}.que-se-pidio summary{cursor:pointer;font-weight:700;color:var(--turquesa)}.que-se-pidio p{margin:6px 0 0;line-height:1.5}.guia-caja{background:#F3FAF5;border:1px solid #CFE8D6;border-left:5px solid var(--verde);border-radius:8px;padding:14px 18px;margin:0 0 16px}.guia-caja h4{font-family:"Montserrat",Arial,sans-serif;font-size:14px;margin:0 0 6px;color:var(--verde-texto)}.guia-caja ul{margin:6px 0 0;padding-left:20px;font-size:13.5px;line-height:1.55;color:var(--texto)}.guia-caja p{margin:0;font-size:13.5px;line-height:1.55}.ficha{border:1px solid var(--borde);border-radius:8px;padding:10px 14px;margin:8px 0;background:#FBFBFA}.ficha-tit{font-family:"Montserrat",Arial,sans-serif;font-size:12.5px;font-weight:700;color:var(--verde-texto);margin-bottom:4px}@media (max-width:768px){.pie{position:static;box-shadow:none}.pagina{padding-bottom:16px}}';
const cabeza = titulo => '<!DOCTYPE html>\n<html lang="es">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>' + titulo + '</title>\n  <link rel="preconnect" href="https://fonts.googleapis.com">\n  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n  <link href="https://fonts.googleapis.com/css2?family=Lato:wght@400;700&family=Montserrat:wght@600;700&display=swap" rel="stylesheet">\n  <link rel="stylesheet" href="' + R + 'hitl/hitl2.css?v=1">\n  <style>' + EXTRA + '</style>\n</head>\n';

if (!d || d.ok !== true) {
  const motivo = (d && d.motivo) || 'El enlace no es válido o ya venció.';
  const html = cabeza('XTERNUM · Revisión Final') + '<body><div class="pagina"><div class="tarjeta"><div class="franja"></div><header class="cabecera"><div class="textos"><div class="paso">Aseguramiento de Calidad · Revisión Final</div><h1>Esta pantalla ya no está activa</h1></div>' + LOGO + '</header><main id="contenido"><div class="confirmacion"><div class="cruz">✕</div><h2>' + esc(motivo) + '</h2><p>Si el pedido sigue en curso, ábrelo de nuevo desde el muro de TaloX.</p></div></main></div></div></body></html>';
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

// El borrador se muestra como saldrá en el documento: las tablas y listas que redactó el especialista (markdown) se arman como tablas y listas.
// Los nombres, el formato y lo que se le pidió a TaloX en cada campo salen del contrato de la plantilla (d.guia), no del código.
const guia = (d.guia && d.guia.campos) || {};
const orden = (d.guia && d.guia.orden) || [];
const voc = d.vocabulario || {};
const humano = k => { const t = String(k || '').replace(/_/g, ' ').trim(); return t.charAt(0).toUpperCase() + t.slice(1); };
const nombre = k => (guia[k] && guia[k].etiqueta) || humano(k);
const MARCA = /\[(?:SUGERENCIA IA|A RELEVAR|SIN INFORMACI[ÓO]N|NO ABORDADO)[^\]]*\]/g;
const inline = t => esc(t).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(MARCA, m => '<span class="marca">' + m + '</span>');
const esFilaTabla = l => /^\s*\|.*\|\s*$/.test(l);
const esSeparador = l => /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(l);
const celdas = l => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
const markdown = txt => {
  const L = String(txt).replace(/\r/g, '').split('\n');
  let out = '', i = 0;
  while (i < L.length) {
    const l = L[i];
    if (!l.trim()) { i++; continue; }
    if (esFilaTabla(l) && i + 1 < L.length && esSeparador(L[i + 1])) {
      const cab = celdas(l); i += 2; const filas = [];
      while (i < L.length && esFilaTabla(L[i])) { filas.push(celdas(L[i])); i++; }
      out += '<div style="overflow-x:auto;"><table class="doc-table"><thead><tr>' + cab.map(c => '<th>' + inline(c) + '</th>').join('') + '</tr></thead><tbody>' + filas.map(f => '<tr>' + cab.map((_, j) => '<td>' + inline(f[j] == null ? '' : f[j]) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
      continue;
    }
    const ul = /^\s*[-*•]\s+/, ol = /^\s*\d+[.)]\s+/;
    if (ul.test(l) || ol.test(l)) {
      const num = ol.test(l), re = num ? ol : ul; const items = [];
      while (i < L.length && re.test(L[i])) { items.push(L[i].replace(re, '')); i++; }
      out += (num ? '<ol>' : '<ul>') + items.map(x => '<li>' + inline(x) + '</li>').join('') + (num ? '</ol>' : '</ul>');
      continue;
    }
    const par = [];
    while (i < L.length && L[i].trim() && !esFilaTabla(L[i]) && !/^\s*([-*•]|\d+[.)])\s+/.test(L[i])) { par.push(L[i]); i++; }
    out += '<p>' + par.map(inline).join('<br>') + '</p>';
  }
  return '<div class="md">' + out + '</div>';
};
const esFilas = v => Array.isArray(v) && v.length > 0 && v.every(x => x && typeof x === 'object' && !Array.isArray(x));
const celdaCorta = v => v == null || (typeof v !== 'object' && String(v).length <= 160 && String(v).indexOf('\n') < 0);
const comoTabla = (filas, k) => { const t = guia[k] && guia[k].tipo; return t === 'tabla' || (t !== 'bloque' && filas.every(f => Object.values(f).every(celdaCorta))); };
const tabla = filas => {
  const cols = [...new Set(filas.flatMap(f => Object.keys(f)))];
  return '<div style="overflow-x:auto;"><table class="doc-table" style="margin:0;"><thead><tr>' + cols.map(c => '<th>' + esc(nombre(c)) + '</th>').join('') + '</tr></thead><tbody>' + filas.map(f => '<tr>' + cols.map(c => '<td>' + valor(f[c], true) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
};
const valor = (v, enCelda, k) => {
  if (v == null || v === '') return '<span style="color:var(--suave);">—</span>';
  if (typeof v !== 'object') return enCelda ? inline(v).replace(/\n/g, '<br>') : markdown(v);
  if (esFilas(v)) return comoTabla(v, k) ? tabla(v) : v.map((f, n) => '<div class="ficha"><div class="ficha-tit">' + esc(nombre(k)) + ' ' + (n + 1) + ' de ' + v.length + '</div>' + valor(f, false, k) + '</div>').join('');
  if (Array.isArray(v)) return v.map(x => '<div class="item-lista">' + valor(x, enCelda, k) + '</div>').join('');
  return Object.keys(v).map(c => '<div class="sub-campo">' + esc(nombre(c)) + '</div>' + valor(v[c], enCelda, c)).join('');
};
const b = d.borrador && typeof d.borrador === 'object' ? d.borrador : {};
const claves = orden.filter(k => k in b).concat(Object.keys(b).filter(k => orden.indexOf(k) < 0));
const vocE = (tipo, cod) => (voc[tipo] && voc[tipo][cod]) || null;
const bloque = k => {
  const g = guia[k] || {}, v = b[k], tab = esFilas(v) && comoTabla(v, k);
  const f = vocE('formato', g.formato), o = vocE('origen', g.origen);
  const insignias = (f || o || tab) ? '<div class="insignias">' + (tab ? '<span class="insignia-campo">Se muestra como tabla (' + v.length + (v.length === 1 ? ' fila)' : ' filas)') + '</span>' : (f ? '<span class="insignia-campo">Formato: ' + esc(f.etiqueta) + '</span>' : '')) + (o ? '<span class="insignia-campo" title="' + esc(o.descripcion) + '">' + esc(o.etiqueta) + '</span>' : '') + (g.obligatorio === false ? '<span class="insignia-campo">Opcional</span>' : '') + '</div>' : '';
  const pidio = g.instruccion ? '<details class="que-se-pidio"><summary>Qué se le pidió a TaloX en este campo</summary><p>' + esc(g.instruccion) + (o ? '</p><p><strong>De dónde sale:</strong> ' + esc(o.descripcion) : '') + '</p></details>' : '';
  return '<div class="bloque-form"><div class="bloque-form-cab"><h3>' + esc(nombre(k)) + '</h3></div><div class="bloque-form-cuerpo">' + insignias + pidio + valor(v, false, k) + '</div></div>';
};
const bloques = claves.map(bloque).join('');
const guiaRevision = '<div class="guia-caja"><h4>Cómo revisar este borrador</h4><ul>' +
  '<li>Cada recuadro es un campo de la plantilla, con el mismo nombre que tendrá en el documento. Las tablas y listas se ven aquí como saldrán en el documento.</li>' +
  '<li>Abre «Qué se le pidió a TaloX en este campo» para comparar el texto con lo que pedía la plantilla.</li>' +
  '<li>Las marcas en amarillo piden tu atención: <span class="marca">[SUGERENCIA IA]</span> es algo que TaloX propone y no está en los insumos (confírmalo o descártalo), <span class="marca">[A RELEVAR]</span> es un dato que falta conseguir, <span class="marca">[SIN INFORMACIÓN]</span> y <span class="marca">[NO ABORDADO…]</span> indican que los insumos no lo traen.</li>' +
  '<li>Aquí el texto no se edita. Si algo está mal, escribe qué cambiar en la barra de abajo y pulsa «Re-iterar con IA». Si está bien, ve a «Tu decisión» y aprueba.</li></ul></div>';

const titulo = d.plantilla_nombre || d.producto_nombre || 'Entregable de Consultoría';
const docTxt = d.documentos > 1 && d.documento ? ' · Documento <strong>' + esc(d.documento) + ' de ' + esc(d.documentos) + '</strong>' : '';
const NIVELES = [['sin_edicion', 'Sin edición', 'Lo apruebas tal cual.'], ['edicion_menor', 'Edición menor', 'Cambios puntuales.'], ['rehecho', 'Rehecho', 'Tuviste que reescribir casi todo.']];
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
  if (!nivel()) { alert('Antes de aprobar, elige cuánto editaste el borrador en la sección «Tu decisión».'); var s = $('secNivel'); if (s) s.scrollIntoView({ behavior: 'smooth', block: 'center' }); return false; }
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
  if (!feedback) { alert('Escribe qué hay que ajustar para que TaloX pueda redactar de nuevo el borrador.'); $('feedbackInput').focus(); return; }
  bloquearBotones('Iterando...');
  decidir({ ejecucion_id: D.ejecucion_id, token: D.token, decision: 'devuelto', comentario: feedback }).then(function (j) {
    if (j && j.ok) confirmar('¡Iteración Solicitada!', 'El agente técnico volverá a redactar el contenido considerando: ' + feedback.replace(/</g, '&lt;') + '. Te avisamos en el muro cuando el nuevo borrador esté listo.', true);
    else fallo(j);
  }).catch(function (err) { alert('Error en el envío: ' + err.message); desbloquearBotones(); });
}
function cancelarEncargo() {
  var motivo = prompt('¿Por qué cancelas el pedido? Escribe el motivo: queda registrado.');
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
              <p class="ayuda">Antes de llegar a ti, el auditor revisó el borrador contra los estándares de calidad de <b>XTERNUM</b> y el contrato de la plantilla. Lo marcado como <b>[BLOQUEANTE]</b> es lo que conviene corregir antes de aprobar. El resto son observaciones menores.</p>
              ` + scoreHtml + `
            </section>
            <section class="seccion">
              <h2><span class="num">2</span>Borrador para revisar</h2>
              <p class="ayuda">Esto es lo que redactó el especialista, campo por campo. Si está bien, apruébalo y TaloX lo vuelca en la plantilla de <b>XTERNUM</b>. Si hay que cambiar algo, escríbelo abajo y pide que se redacte de nuevo.</p>
              ` + guiaRevision + `
              ` + (d.objetivo ? '<div class="resumen-box"><span class="lbl">Objetivo del pedido</span><p>' + esc(d.objetivo) + '</p></div>' : '') + `
              ` + (bloques || '<p style="color:var(--suave);">No se recibieron secciones para este entregable.</p>') + `
            </section>
            <section class="seccion" id="secNivel">
              <h2><span class="num">3</span>Tu decisión</h2>
              <p class="ayuda">Para aprobar, elige abajo cuánto tuviste que editar este borrador y pulsa «Aprobar y generar el documento». Si necesita cambios antes de aprobarlo, no elijas nada: escribe el ajuste en la barra de abajo y pulsa «Re-iterar con IA». Si no corresponde seguir, usa «Cancelar el pedido».</p>
              ` + nivelesHtml + `
            </section>
          </div>
        </main>
      </div>
    </div>

    <div class="pie">
      <div class="pie-interior">
        <div class="iteracion-caja">
          <input type="text" id="feedbackInput" placeholder="¿Hay que cambiar algo? Escribe aquí qué ajustar. Ej: bajar el tono formal, o detallar más la etapa 2...">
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

