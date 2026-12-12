// Aviso de paso de TaloX: una sola pieza para todas las pantallas donde el consultor decide.
// Dice, siempre en el mismo lugar (arriba del pie) y con el mismo formato:
//   - qué falta para poder avanzar (bloqueos) y qué conviene mirar (avisos), y
//   - qué botón apretar (se lee del botón real de la pantalla, no se escribe a mano).
// Cada pantalla solo declara sus requisitos; cómo se ve y cuándo se actualiza vive acá.
//
//   TaloXAviso.vigilar({
//     boton: '#btnAprobar',            // selector del botón principal (su texto se lee en vivo)
//     faltan: function () { return ['escribí tu nombre']; },   // bloquean: sin esto no se avanza
//     avisos: function () { return ['no marcaste ningún archivo']; }, // no bloquean
//     info: 'Revisá el borrador y, si está bien, aprobalo.',   // frase cuando no falta nada (opcional)
//     despues: 'Después TaloX empieza la redacción.'           // texto o función; qué más se puede hacer (opcional)
//     hecho: function () { return yaConfirmado ? 'Listo, confirmado.' : ''; }  // si devuelve texto, reemplaza el pedido de apretar el botón (opcional)
//   });
(function () {
  if (window.TaloXAviso) return;
  // Mide el tiempo activo de cada pantalla (uso/tiempo.js); no depende de lo que declare cada pantalla.
  if (!window.TaloXTiempo) { var tm = document.createElement('script'); tm.src = 'https://lsd-xternum.github.io/talox-chat/uso/tiempo.js?v=1'; tm.async = true; document.head.appendChild(tm); }
  var CSS = '#aviso-paso{flex:1 1 100%;box-sizing:border-box;font-size:13.5px;line-height:1.45;border-radius:8px;padding:8px 12px;border-left:4px solid #2F6B4F;background:#E8F3EC;color:#1D1D1B;margin:0 0 6px}' +
    '#aviso-paso.falta{border-left-color:#E0A800;background:#FFF6DD}#aviso-paso b{font-weight:700}#aviso-paso .av{display:block;color:#555;margin-top:2px;font-size:12.5px}';
  var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

  var esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
  var limpio = function (s) { return String(s || '').replace(/\s+/g, ' ').replace(/^[^\wÁÉÍÓÚáéíóúñÑ¿¡]+/, '').trim(); };

  function donde() { return document.querySelector('.pie-interior') || document.querySelector('.pie-i') || document.querySelector('.pie'); }

  function pintar(o) {
    var pie = donde(); if (!pie) return;
    var el = document.getElementById('aviso-paso');
    if (!el) { el = document.createElement('div'); el.id = 'aviso-paso'; pie.insertBefore(el, pie.firstChild); }
    var b = o.boton ? document.querySelector(o.boton) : null;
    var nombreBoton = limpio(b && b.textContent);
    var faltan = (o.faltan ? o.faltan() : []) || [];
    var avisos = (o.avisos ? o.avisos() : []) || [];
    var hecho = (o.hecho ? o.hecho() : '') || '';
    if (!faltan.length && hecho) { el.className = ''; el.innerHTML = '<b>✓ ' + esc(hecho) + '</b>'; return; }
    var btn = nombreBoton ? '<b>«' + esc((b ? (b.textContent || '').trim() : nombreBoton).replace(/\s+/g, ' ')) + '»</b>' : 'el botón de abajo a la derecha';
    var h;
    if (faltan.length) {
      el.className = 'falta';
      h = '<b>Falta:</b> ' + faltan.map(function (x) { return esc(String(x).replace(/[.\s]+$/, '')); }).join('; ') + '. Después apretá ' + btn + '.';
    } else {
      el.className = '';
      h = '<b>✓ Todo listo.</b> ' + (o.info ? esc(o.info) + ' ' : '') + 'Apretá ' + btn + '.' + (o.despues ? ' ' + esc(typeof o.despues === 'function' ? o.despues() : o.despues) : '');
    }
    if (avisos.length) h += '<span class="av">A tener en cuenta: ' + avisos.map(esc).join('; ') + '.</span>';
    el.innerHTML = h;
  }

  window.TaloXAviso = {
    pintar: pintar,
    vigilar: function (o) {
      var t = null;
      var ya = function () { clearTimeout(t); t = setTimeout(function () { try { pintar(o); } catch (e) {} }, 120); };
      ['input', 'change', 'click'].forEach(function (ev) { document.addEventListener(ev, ya, true); });
      // Si otro script cambia el texto del botón o suma elementos, se vuelve a pintar.
      try { new MutationObserver(ya).observe(document.body, { childList: true, subtree: true, characterData: true }); } catch (e) {}
      ya(); setTimeout(ya, 600);
    }
  };
})();
