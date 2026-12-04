(function REDACTAR() {
  var D = window.__DATOS__;
  var P = D.propuesta;
  var b = document.getElementById('redactar');
  var msg = document.getElementById('estado');
  if (!b) return;
  var caja = document.createElement('div');
  caja.className = 'sec';
  caja.style.display = 'none';
  document.getElementById('badge').parentNode.insertBefore(caja, document.getElementById('badge').nextSibling);
  var seguir = function (t0) {
    var url = D.webhook + '/com-propuesta-revisar?propuesta_id=' + P.id;
    caja.style.display = '';
    caja.innerHTML = '<div class=pens><span class=spin></span><span>TaloX está redactando la propuesta. Suele tardar entre 15 y 40 minutos. Podés cerrar esta página: el borrador queda en Drive y esta página lo muestra al volver.</span><span class=tmr data-t0=' + t0 + '></span></div>';
    var buscar = function () {
      fetch(url).then(function (r) { return r.text(); }).then(function (t) {
        var m = /"doc_url":"(https?:[^"]+)"/.exec(t);
        if (m) { var u = m[1]; try { u = JSON.parse('"' + m[1] + '"'); } catch (e) {} clearInterval(window.__SEG__); mostrarBorrador(u); }
      }).catch(function () {});
    };
    window.__SEG__ = setInterval(buscar, 30000);
  };
  var mostrarBorrador = function (url) {
    caja.style.display = '';
    caja.innerHTML = '';
    var d = document.createElement('div');
    d.className = 'okb';
    d.appendChild(document.createTextNode('Borrador redactado. Revisalo y movelo a su carpeta: '));
    var a = document.createElement('a');
    a.href = url; a.target = '_blank'; a.textContent = 'Abrir el borrador en Drive ↗';
    d.appendChild(a);
    caja.appendChild(d);
    b.disabled = true;
  };
  if (P.enviada_el) { b.disabled = true; return; }
  if (P.doc_url) { mostrarBorrador(P.doc_url); }
  else if (P.pedido_id) {
    seguir(Date.now());
  }
  b.addEventListener('click', function () {
    var por = document.getElementById('por').value.trim();
    msg.className = 'msg';
    if (!por) { msg.className = 'msg err'; msg.textContent = 'Escribí tu nombre para continuar.'; return; }
    b.disabled = true;
    msg.textContent = 'Lanzando la redacción…';
    fetch(D.webhook + '/com-propuesta-redactar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ propuesta_id: P.id, por: por }) })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        if (r && r.ok) {
          msg.className = 'msg ok';
          msg.textContent = (r.ya_en_curso ? 'La redacción ya estaba en curso.' : 'Redacción lanzada.') + ' Mirá el panel de arriba: se actualiza solo.'; b.disabled = true; seguir(Date.now()); try { caja.scrollIntoView({ block: 'center' }); } catch (e) {}
        } else if (r && r.ya_redactada && r.doc_url) {
          msg.className = 'msg err';
          msg.textContent = r.error;
          mostrarBorrador(r.doc_url);
        } else {
          msg.className = 'msg err';
          msg.textContent = (r && r.error) || 'No se pudo lanzar la redacción.';
          b.disabled = false;
        }
      })
      .catch(function () { msg.className = 'msg err'; msg.textContent = 'Error de red.'; b.disabled = false; });
  });
})();
window.__ENC_OK__ = (window.__ENC_OK__ || 0) + 1;
