(function BOTONES() {
  var D = window.__DATOS__ || {};
  var P = D.propuesta || {};
  var E = window.__ESTR__ || null;
  var $ = function (id) { return document.getElementById(id); };
  var conf = $('confirmar'), val = $('validar'), red = $('redactar'), est = $('estado'), por = $('por');
  if (!est) return;
  var st = document.createElement('style');
  st.textContent = '.pie input.falta{border:2px solid #B00020;box-shadow:0 0 0 4px rgba(176,0,32,.18)}.pie .msg.err{font-size:15px;font-weight:700;flex:1 1 100%;order:-1}';
  document.head.appendChild(st);
  if (por) {
    new MutationObserver(function () {
      var t = est.textContent || '';
      if (/nombre/i.test(t) && /err/.test(est.className || '')) { por.classList.add('falta'); try { por.focus(); } catch (e) {} }
    }).observe(est, { childList: true, characterData: true, subtree: true, attributes: true });
    por.addEventListener('input', function () { por.classList.remove('falta'); });
  }
  if (!conf || !val || P.enviada_el) return;
  var trabajoOk = !!(E && E.validada_el && (E.etapas || []).length);
  var presOk = !!P.presupuesto_validado_el;
  var cargarAviso = function (listo) {
    if (window.TaloXAviso) { listo(); return; }
    var sc = document.createElement('script'); sc.src = 'https://lsd-xternum.github.io/talox-chat/revisor/aviso.js?v=1'; sc.onload = listo; document.head.appendChild(sc);
  };
  var ocultar = function (b) { if (b) b.style.display = 'none'; };
  var hint = document.createElement('div');
  hint.style.cssText = 'font-size:13px;color:#555;flex:1 1 100%';
  var pie = est.parentNode;
  if (!trabajoOk && !presOk) {
    ocultar(val); ocultar(red);
    conf.className = 'boton';
    conf.textContent = 'Guardar y definir el trabajo a realizar →';
    conf.dataset.act = 'irtrabajo';
    hint.innerHTML = '<strong>Paso 1 de 3 · Encuadre.</strong> Completá lo de arriba y seguí: después se define el trabajo a realizar y por último el presupuesto.';
  } else if (!presOk) {
    ocultar(red);
    var texto = function () {
      var f = window.__PRES_FALTA__ ? window.__PRES_FALTA__() : null;
      var cab = '<strong>Paso 3 de 3 · Presupuesto.</strong> ';
      if (!f || f.opciones === 0) return cab + 'Esta propuesta va sin precio. Tocá <strong>✓ Validar presupuesto</strong> (abajo): después TaloX redacta solo.';
      if (f.nuevo) {
        if (!f.baseVal) return cab + (f.baseSinHoras > 0 ? '<strong>Falta cargar horas en ' + f.baseSinHoras + ' actividades del presupuesto base.</strong> Tocá <strong>Estimar horas con TaloX</strong> (tarda un minuto) o escribilas a mano. Cuando no quede ninguna en cero, tocá <strong>✓ Validar presupuesto base</strong> (dentro del presupuesto base): después definís las opciones.' : 'Revisá el presupuesto base y tocá <strong>✓ Validar presupuesto base</strong> (dentro del presupuesto base): después definís las opciones.');
        return cab + 'Presupuesto base validado. Definí las opciones (valores de las medidas y bloques que entran) y tocá <strong>✓ Validar presupuesto</strong> (abajo): después TaloX redacta solo y te avisa en el muro.';
      }
      if (f.sinHoras > 0) {
        var ops = []; f.porOpcion.forEach(function (c, i) { if (c > 0) ops.push('opción ' + (i + 1) + ': ' + c); });
        return cab + '<strong>Falta cargar horas en ' + f.sinHoras + ' actividades (' + ops.join(' · ') + ').</strong> Tocá <strong>Estimar horas con TaloX</strong> en cada opción (tarda un minuto) o escribilas a mano. Cuando no quede ninguna en cero, tocá <strong>✓ Validar presupuesto</strong>.';
      }
      return cab + 'Todas las actividades tienen horas. Revisalas y tocá <strong>✓ Validar presupuesto</strong> (abajo): después TaloX redacta solo y te avisa en el muro.';
    };
    hint.innerHTML = texto();
    setInterval(function () { var t = texto(); if (hint.innerHTML !== t) hint.innerHTML = t; }, 1500);
  } else {
    val.className = 'secb';
    val.textContent = 'Volver a validar el presupuesto';
    hint.innerHTML = '<strong>Presupuesto validado.</strong> TaloX ya redacta la propuesta y te avisa en el muro con el enlace al documento.';
  }
  if (trabajoOk) conf.textContent = 'Guardar presupuesto';
  pie.insertBefore(hint, pie.firstChild);
  // Qué falta y qué botón apretar: lo pinta el módulo compartido (revisor/aviso.js); lo que falta lo calcula p0.js.
  if (!P.doc_url) {
    var modo = presOk ? 'redactar' : (trabajoOk ? 'validar' : 'encuadre');
    cargarAviso(function () {
      window.TaloXAviso.vigilar({
        boton: modo === 'encuadre' ? '#confirmar' : (modo === 'validar' ? '#validar' : '#redactar'),
        faltan: function () { return (modo === 'redactar' || !window.__ENC_FALTA__) ? [] : window.__ENC_FALTA__(modo); },
        info: modo === 'redactar' ? 'El presupuesto está validado.' : ''
      });
    });
  }
})();
window.__ENC_OK__ = (window.__ENC_OK__ || 0) + 1;
