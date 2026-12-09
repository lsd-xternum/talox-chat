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
    hint.innerHTML = '<strong>Paso 3 de 3 · Presupuesto.</strong> Ajustá horas y medidas por opción y validá el presupuesto: al validarlo, TaloX redacta la propuesta solo.';
  } else {
    val.className = 'secb';
    val.textContent = 'Volver a validar el presupuesto';
    hint.innerHTML = '<strong>Presupuesto validado.</strong> TaloX ya redacta la propuesta y te avisa en el muro con el enlace al documento.';
  }
  if (trabajoOk) conf.textContent = 'Guardar presupuesto';
  pie.insertBefore(hint, pie.firstChild);
})();
window.__ENC_OK__ = (window.__ENC_OK__ || 0) + 1;
