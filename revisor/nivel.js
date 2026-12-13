// Campo "nivel de aprobación" en la pantalla de revisión final de un documento (puerta-revision, flujo 00e de n8n).
// La pantalla la genera n8n con su propio HTML: este script le suma el selector, exige elegir antes de aprobar y
// agrega el nivel a la decisión que se envía. El registro lo hace Supabase (paso_decidir_con_token).
(function () {
  if (window.__NIVEL_APROB__) return;
  window.__NIVEL_APROB__ = 1;
  var OPC = [
    ['sin_edicion', 'Sin edición', 'lo aprobás tal cual'],
    ['edicion_menor', 'Edición menor', 'cambios puntuales'],
    ['rehecho', 'Rehecho', 'tuviste que reescribir casi todo']
  ];
  function elegido() { var r = document.querySelector('input[name=nivel_aprob]:checked'); return r ? r.value : ''; }

  // Suma el nivel a la decisión "aprobado" que la pantalla envía al webhook ruta-decidir.
  var f = window.fetch;
  if (f) {
    window.fetch = function (u, o) {
      try {
        if (String(u).indexOf('/ruta-decidir') > -1 && o && typeof o.body === 'string') {
          var j = JSON.parse(o.body);
          var n = elegido();
          if (j.decision === 'aprobado' && n) {
            j.datos = j.datos || {};
            j.datos.nivel_aprobacion = n;
            o = Object.assign({}, o, { body: JSON.stringify(j) });
          }
        }
      } catch (e) { /* si algo falla se envía la decisión tal cual */ }
      return f.call(this, u, o);
    };
  }

  function montar() {
    var c = document.getElementById('c'), b1 = document.getElementById('b1');
    if (!c || !b1 || document.getElementById('nivelAprob')) return !!document.getElementById('nivelAprob');
    var d = document.createElement('div');
    d.id = 'nivelAprob';
    d.style.margin = '0 0 12px';
    var t = document.createElement('div');
    t.className = 'k';
    t.textContent = 'Si aprobás, indicá cuánto tuviste que editar este borrador';
    d.appendChild(t);
    OPC.forEach(function (o) {
      var l = document.createElement('label');
      l.style.display = 'block';
      l.style.margin = '6px 0';
      var i = document.createElement('input');
      i.type = 'radio'; i.name = 'nivel_aprob'; i.value = o[0];
      i.style.marginRight = '8px';
      l.appendChild(i);
      l.appendChild(document.createTextNode(o[1] + ' (' + o[2] + ')'));
      d.appendChild(l);
    });
    var n = document.createElement('div');
    n.className = 'aud';
    n.textContent = 'Si necesita cambios antes de aprobarlo, no elijas nada y apretá «Devolver con este comentario».';
    d.appendChild(n);
    c.parentNode.insertBefore(d, c);
    // Aprobar exige elegir el nivel: se frena el clic antes de que lo procese la pantalla.
    b1.addEventListener('click', function (ev) {
      if (elegido()) return;
      ev.stopImmediatePropagation();
      ev.preventDefault();
      var er = document.getElementById('er');
      if (er) er.textContent = 'Falta elegir cuánto editaste el borrador (sin edición, edición menor o rehecho). Elegilo y volvé a apretar «Aprobar y generar el documento».';
    }, true);
    return true;
  }
  var intentos = 0;
  (function esperar() { if (!montar() && intentos++ < 40) setTimeout(esperar, 100); })();
})();
