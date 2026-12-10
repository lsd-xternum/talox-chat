// Pantalla del paso Fuentes (TaloX-Com): el consultor valida qué documentos se consideran para armar la propuesta.
// Los datos los pone el flujo en window.__FUENTES__ (ver nodo "Adaptar al paso"). No usa p0..p6.
(function FUENTES() {
  var D = window.__FUENTES__ || {};
  var Q = String.fromCharCode(34);
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split(Q).join('&quot;'); };
  var ORIGEN = { enlace_tarjeta: 'Enlace en la tarjeta del lead', carpeta_enlazada: 'Carpeta enlazada en la tarjeta' };
  var buscando = false;
  var confirmado = !!D.revisada;
  var F = D.fuentes || [];
  var post = function (ruta, body) {
    return fetch(D.webhook + ruta, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { return r.json(); });
  };
  var pintar = function () {
    var h = '';
    if (!F.length) h = '<p class=aviso>' + (buscando ? 'Buscando documentos…' : 'No hay documentos leídos. Revisá que la tarjeta del lead tenga el enlace a la carpeta o a los documentos del llamado y tocá «Buscar de nuevo en la carpeta».') + '</p>';
    F.forEach(function (f, i) {
      var ok = f.estado === 'ok';
      h += '<label class=op><input type=checkbox data-fi=' + Q + i + Q + (f.incluir !== false && ok ? ' checked' : '') + (ok ? '' : ' disabled') + '> <strong>' + esc(f.nombre) + '</strong><span class=meta>' + esc(ORIGEN[f.origen] || f.origen || '') + (ok ? '' : ' · No se pudo leer: ' + esc(String(f.error || '').slice(0, 120))) + '</span></label>';
    });
    $('fuentes').innerHTML = h;
    var ok = $('okf');
    if (D.revisada && !ok) { ok = document.createElement('div'); ok.id = 'okf'; ok.className = 'okb'; ok.textContent = 'Ya confirmaste las fuentes. Podés ajustarlas y volver a confirmar.'; $('fuentes').parentNode.insertBefore(ok, $('fuentes')); }
    $('conffuentes').textContent = D.revisada ? 'Volver a confirmar fuentes' : '✓ Confirmar fuentes';
  };
  var buscar = function (forzar) {
    var m = $('festado'); buscando = true; pintar();
    m.className = 'msg'; m.textContent = 'Buscando y leyendo documentos… puede tardar uno o dos minutos; no cierres la página.';
    $('conffuentes').disabled = true;
    return post('/propuesta-fuentes', { propuesta_id: D.propuesta_id, forzar: !!forzar }).then(function () {
      location.replace(location.pathname + '?propuesta_id=' + encodeURIComponent(D.propuesta_id) + '&paso=fuentes&buscado=1');
    }).catch(function () {
      buscando = false; $('conffuentes').disabled = false;
      m.className = 'msg err'; m.textContent = 'La búsqueda sigue en curso. Esperá un minuto y recargá la página.';
    });
  };
  var confirmar = function () {
    var msg = $('estado'); msg.className = 'msg';
    var filas = F.map(function (f, i) {
      var c = document.querySelector('input[data-fi=' + Q + i + Q + ']');
      return { file_id: f.file_id, incluir: c ? c.checked : false };
    });
    $('conffuentes').disabled = true; msg.textContent = 'Guardando…';
    post('/com-propuesta-confirmar', { solo_fuentes: true, propuesta_id: D.propuesta_id, fuentes: filas, fuentes_nota: $('fnota').value, fuentes_revisadas: true }).then(function (j) {
      if (j && j.ok) { msg.className = 'msg ok'; msg.textContent = 'Fuentes confirmadas. TaloX te avisa en el muro cuando siga el próximo paso.'; D.revisada = true; confirmado = true; pintar(); setTimeout(function () { $('conffuentes').disabled = false; }, 4000); }
      else { msg.className = 'msg err'; msg.textContent = (j && j.error) || 'No se pudo guardar.'; $('conffuentes').disabled = false; }
    }).catch(function () { msg.className = 'msg err'; msg.textContent = 'Error de red.'; $('conffuentes').disabled = false; });
  };
  var cambio = function () { confirmado = false; };
  document.addEventListener('change', cambio);
  document.addEventListener('input', cambio);
  document.addEventListener('click', function (e) {
    var a = e.target.dataset && e.target.dataset.act;
    if (a === 'buscarf') buscar(true);
    else if (a === 'conffuentes') confirmar();
  });
  $('fnota').value = D.nota || '';
  pintar();
  if (!F.length && D.lead_gid && location.search.indexOf('buscado=1') < 0) buscar(false);
  var cargarAviso = function (listo) {
    if (window.TaloXAviso) { listo(); return; }
    var sc = document.createElement('script'); sc.src = 'https://lsd-xternum.github.io/talox-chat/revisor/aviso.js?v=2'; sc.onload = listo; document.head.appendChild(sc);
  };
  cargarAviso(function () {
    window.TaloXAviso.vigilar({
      boton: '#conffuentes',
      faltan: function () { return buscando ? ['esperá a que termine la búsqueda de documentos'] : []; },
      hecho: function () { return confirmado ? 'Fuentes confirmadas. TaloX sigue con el próximo paso y te avisa en el muro. Podés cerrar esta página.' : ''; },
      info: 'Revisá la lista: dejá marcados los documentos que se deben considerar y anotá lo que falte o sobre.'
    });
  });
})();
window.__ENC_OK__ = (window.__ENC_OK__ || 0) + 1;
