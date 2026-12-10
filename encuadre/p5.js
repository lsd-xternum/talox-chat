(function PASO() {
  var D = window.__DATOS__ || {};
  var P = D.propuesta || {};
  var E = window.__ESTR__ || null;
  var trabajoOk = !!(E && E.validada_el && (E.etapas || []).length);
  var secs = document.querySelectorAll('.sec');
  if (!trabajoOk && !P.presupuesto_validado_el) {
    // Paso 1 (encuadre): las opciones y el presupuesto se piden recién después de definir el trabajo.
    for (var q = 0; q < secs.length; q++) {
      var nq = secs[q].querySelector('h2 .num'); var vq = nq ? nq.textContent.trim() : '';
      if (vq === '3' || vq === '4') secs[q].style.display = 'none';
      else if (vq === '5') nq.textContent = '3';
    }
    return;
  }
  var s1 = null, s2 = null, s3 = null;
  for (var k = 0; k < secs.length; k++) {
    var n = secs[k].querySelector('h2 .num');
    var v = n ? n.textContent.trim() : '';
    if (v === '1') s1 = secs[k]; else if (v === '2') s2 = secs[k]; else if (v === '3') s3 = secs[k];
  }
  if (!s1 || !s2 || !s3) return;
  var nombre = function (arr, campo, val) { var r = ''; (arr || []).forEach(function (x) { if (x[campo] === val) r = x.nombre || ''; }); return r; };
  var tipoCod = P.tipo_propuesta || '';
  if (!tipoCod && P.producto_codigo) (D.productos || []).forEach(function (x) { if (x.codigo === P.producto_codigo) tipoCod = x.propuesta_tipo; });
  var partes = [];
  var ld = nombre(D.leads, 'gid', P.lead_gid); if (ld) partes.push('Lead: ' + ld);
  var tp = nombre(D.tipos, 'codigo', tipoCod); if (tp) partes.push('Tipo: ' + tp);
  var pr = nombre(D.productos, 'codigo', P.producto_codigo); if (pr) partes.push('Propuesta: ' + pr);
  var box = document.createElement('div');
  box.id = 'resenc';
  var tx = document.createElement('span');
  tx.textContent = 'Encuadre confirmado' + (partes.length ? ' · ' + partes.join(' · ') : '');
  var a = document.createElement('a');
  a.textContent = 'Ver o cambiar el encuadre';
  var abierto = false;
  a.addEventListener('click', function () { abierto = !abierto; s1.style.display = abierto ? '' : 'none'; s2.style.display = abierto ? '' : 'none'; a.textContent = abierto ? 'Ocultar el encuadre' : 'Ver o cambiar el encuadre'; });
  box.appendChild(tx); box.appendChild(a);
  s1.style.display = 'none'; s2.style.display = 'none';
  s3.parentNode.insertBefore(box, s3);
})();
window.__ENC_OK__ = (window.__ENC_OK__ || 0) + 1;
