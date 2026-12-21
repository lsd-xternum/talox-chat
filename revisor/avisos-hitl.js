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
      faltan: function () {
        // Puerta de datos del motor: plantilla, datos del entregable y material obligatorio
        var f = [];
        var pl = document.getElementById('plantilla');
        if (pl && !pl.value) f.push('elegí la plantilla (sección 2)');
        var vacio = Array.prototype.some.call(document.querySelectorAll('[data-esquema-campo]'), function (i) { return !String(i.value || '').trim(); });
        if (vacio) f.push('completá los datos del entregable');
        var mat = document.getElementById('instrucciones_especialista');
        if (mat && mat.hasAttribute('data-requerido') && !String(mat.value || '').trim()) {
          var alguno = Array.prototype.some.call(document.querySelectorAll('.selector-rol-archivo'), function (s) { return s.value !== 'omitir'; });
          if (!alguno) f.push('pegá el material o elegí al menos un archivo de Drive');
        }
        return f;
      },
      avisos: function () {
        var m = [];
        if (document.getElementById('objetivo_concreto') && !val('objetivo_concreto')) m.push('el objetivo del trabajo (sección 2) está vacío: conviene completarlo');
        var sels = document.querySelectorAll('.selector-rol-archivo'); var hay = false;
        sels.forEach(function (s) { if (s.value !== 'omitir') hay = true; });
        if (sels.length && !hay) m.push('no elegiste ningún archivo de Drive: si seguís, TaloX redacta sin insumos del cliente (te pide confirmarlo)');
        return m;
      },
      info: 'Revisá el resumen, los especialistas, los insumos y el objetivo.',
      despues: function () { return document.getElementById('btnIterar') ? 'Si el encuadre no es el correcto, escribí qué cambiar y apretá ' + rotulo('btnIterar') + '. Si no corresponde seguir, ' + rotulo('btnCancelar') + '.' : 'Si no corresponde seguir, apretá ' + rotulo('btnCancelar') + '.'; }
    });
    return;
  }
  // HITL 2: revisión final del borrador
  window.TaloXAviso.vigilar({
    boton: '#btnAprobar',
    faltan: function () {
      // Puerta de revisión del motor: antes de aprobar se indica cuánto se editó el borrador
      var radios = document.querySelectorAll('input[name=nivel_aprob]');
      if (radios.length && !document.querySelector('input[name=nivel_aprob]:checked')) return ['elegí cuánto editaste el borrador (sección «Tu decisión»)'];
      return [];
    },
    avisos: function () { return []; },
    info: 'Leé el reporte de auditoría y el borrador.',
    despues: function () { return 'Si necesita cambios, escribí qué cambiar y apretá ' + rotulo('btnIterar') + '. Si no corresponde seguir, ' + rotulo('btnCancelar') + '.'; }
  });
  }
})();
