// Declara qué falta y qué botón apretar en las pantallas HITL 1 y HITL 2 (las genera n8n con su propio HTML).
// Se reconoce la pantalla por sus elementos; la forma de mostrar el aviso vive en aviso.js.
(function () {
  if (!document.getElementById('btnAprobar')) return;
  // Esta pantalla solo suma este script; el módulo compartido se carga desde acá.
  if (!window.TaloXAviso) {
    var sc = document.createElement('script'); sc.src = 'https://lsd-xternum.github.io/talox-chat/revisor/aviso.js?v=1';
    sc.onload = function () { if (!window.__AVISOS_HITL__) { window.__AVISOS_HITL__ = 1; arrancar(); } };
    document.head.appendChild(sc); return;
  }
  window.__AVISOS_HITL__ = 1; arrancar();
  function arrancar() {
  var hitl1 = !!document.getElementById('objetivo_concreto') || !!document.querySelector('.selector-rol-archivo');
  var rotulo = function (id) { var e = document.getElementById(id); return e ? '«' + (e.textContent || '').replace(/^[^A-Za-zÁÉÍÓÚáéíóúñÑ]+/, '').replace(/\s+/g, ' ').trim() + '»' : ''; };
  var val = function (id) { var e = document.getElementById(id); return e ? String(e.value || '').trim() : ''; };

  if (hitl1) {
    window.TaloXAviso.vigilar({
      boton: '#btnAprobar',
      faltan: function () { return []; },
      avisos: function () {
        var m = [];
        if (document.getElementById('objetivo_concreto') && !val('objetivo_concreto')) m.push('el objetivo del trabajo (sección 2) está vacío: conviene completarlo');
        var sels = document.querySelectorAll('.selector-rol-archivo'); var hay = false;
        sels.forEach(function (s) { if (s.value !== 'omitir') hay = true; });
        if (sels.length && !hay) m.push('no elegiste ningún archivo de Drive: si seguís, TaloX redacta sin insumos del cliente (te pide confirmarlo)');
        return m;
      },
      info: 'Revisá el resumen, los especialistas, los insumos y el objetivo.',
      despues: function () { return 'Si el encuadre no es el correcto, escribí qué cambiar y apretá ' + rotulo('btnIterar') + '; si no corresponde seguir, ' + rotulo('btnCancelar') + '.'; }
    });
    return;
  }
  // HITL 2: revisión final del borrador
  window.TaloXAviso.vigilar({
    boton: '#btnAprobar',
    faltan: function () { return []; },
    avisos: function () { return []; },
    info: 'Leé el reporte de auditoría y el borrador.',
    despues: function () { return 'Si necesita cambios, escribí qué cambiar y apretá ' + rotulo('btnIterar') + '; si no corresponde publicarlo, ' + rotulo('btnCancelar') + '.'; }
  });
  }
})();
