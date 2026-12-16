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
  var pantallaHecho = function () {
    var tj = document.querySelector('.tarjeta'), pie = document.querySelector('.pie');
    var h = $('hecho');
    if (!h) { h = document.createElement('div'); h.id = 'hecho'; tj.parentNode.insertBefore(h, tj); }
    var inc = F.filter(function (f) { return f.estado === 'ok' && f.incluir !== false; });
    var lista = inc.map(function (f) { return '<li>' + esc(f.nombre) + '</li>'; }).join('');
    h.innerHTML = '<div style=' + Q + 'text-align:center;padding:56px 24px 40px' + Q + '><div style=' + Q + 'width:64px;height:64px;border-radius:50%;background:#3d6650;color:#fff;font-size:34px;line-height:64px;margin:0 auto 18px' + Q + '>✓</div>' +
      '<h2 style=' + Q + 'font-size:22px;margin:0 0 8px' + Q + '>Fuentes confirmadas</h2>' +
      '<p style=' + Q + 'max-width:560px;margin:10px auto 0;line-height:1.6;font-size:15px' + Q + '>TaloX sigue con el próximo paso y te avisa en el muro. Podés cerrar esta página.</p>' +
      (lista ? '<div style=' + Q + 'max-width:560px;margin:22px auto 0;text-align:left' + Q + '><strong>Se consideran para armar la propuesta (' + inc.length + '):</strong><ul style=' + Q + 'margin:8px 0 0 18px;line-height:1.7' + Q + '>' + lista + '</ul></div>' : '') +
      ($('fnota').value ? '<div style=' + Q + 'max-width:560px;margin:14px auto 0;text-align:left' + Q + '><strong>Tu nota:</strong> ' + esc($('fnota').value) + '</div>' : '') +
      '<p style=' + Q + 'margin-top:26px' + Q + '><button type=button class=secb data-act=reabrir>Cambiar las fuentes</button></p></div>';
    h.style.display = ''; tj.style.display = 'none'; if (pie) pie.style.display = 'none';
    window.scrollTo(0, 0);
  };
  var reabrir = function () {
    var h = $('hecho'), pie = document.querySelector('.pie');
    if (h) h.style.display = 'none';
    document.querySelector('.tarjeta').style.display = ''; if (pie) pie.style.display = '';
    confirmado = false; $('conffuentes').disabled = false; $('estado').textContent = '';
  };
  var buscar = function (forzar) {
    var m = $('festado'); buscando = true; pintar();
    m.className = 'msg'; m.textContent = 'Buscando y leyendo documentos… puede tardar uno o dos minutos; no cierres la página.';
    $('conffuentes').disabled = true;
    return post('/propuesta-fuentes', { propuesta_id: D.propuesta_id, forzar: !!forzar }).then(function () {
      location.replace((window.taloxConPase || String)(location.origin + location.pathname + '?propuesta_id=' + encodeURIComponent(D.propuesta_id) + '&paso=fuentes&buscado=1'));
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
      if (j && j.ok) { msg.className = 'msg ok'; msg.textContent = 'Fuentes confirmadas. TaloX te avisa en el muro cuando siga el próximo paso.'; D.revisada = true; confirmado = true; F.forEach(function (f, i) { f.incluir = filas[i].incluir; }); pintar(); $('conffuentes').disabled = false; pantallaHecho(); }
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
    else if (a === 'reabrir') reabrir();
  });
  $('fnota').value = D.nota || '';
  pintar();
  if (D.revisada && F.length) pantallaHecho();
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
