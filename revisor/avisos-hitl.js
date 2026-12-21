// Declara qué falta y qué botón apretar en las pantallas HITL 1 y HITL 2 (las genera n8n con su propio HTML).
// Se reconoce la pantalla por sus elementos; la forma de mostrar el aviso vive en aviso.js.
(function () {
  if (!document.getElementById('btnAprobar')) return;
  // Esta pantalla solo suma este script; el módulo compartido se carga desde aquí.
  if (!window.TaloXAviso) {
    var sc = document.createElement('script'); sc.src = 'https://lsd-xternum.github.io/talox-chat/revisor/aviso.js?v=1';
    sc.onload = function () { if (!window.__AVISOS_HITL__) { window.__AVISOS_HITL__ = 1; arrancar(); } };
    document.head.appendChild(sc); return;
  }
  window.__AVISOS_HITL__ = 1; arrancar();
  function arrancar() {
  var hitl1 = !!document.getElementById('objetivo_concreto') || !!document.querySelector('.selector-rol-archivo');
  var rotulo = function (id) { var e = document.getElementById(id); return e ? '«' + (e.textContent || '').replace(/^[^A-Za-zÁÉÍÓÚáéíóúñÑ]+/, '').replace(/\s+/g, ' ').trim() + '»' : ''; };
  // Números de sección de la pantalla de datos (los declara la propia pantalla en D.nums, para que el aviso nunca quede desfasado).
  var N = (window.D && window.D.nums) || { enr: 2, esq: 4, mat: 5, ins: 3 };
  var val = function (id) { var e = document.getElementById(id); return e ? String(e.value || '').trim() : ''; };

  if (hitl1) {
    window.TaloXAviso.vigilar({
      boton: '#btnAprobar',
      faltan: function () {
        // Puerta de datos del motor: plantilla, datos del entregable y material obligatorio
        var f = [];
        var pl = document.getElementById('plantilla');
        if (pl && !pl.value) f.push('elige la plantilla (sección ' + N.enr + ')');
        var vacio = Array.prototype.some.call(document.querySelectorAll('[data-esquema-campo]'), function (i) { return !String(i.value || '').trim(); });
        if (vacio) f.push('completa los datos obligatorios (sección ' + N.esq + ')');
        var mat = document.getElementById('instrucciones_especialista');
        if (mat && mat.hasAttribute('data-requerido') && !String(mat.value || '').trim()) {
          var alguno = Array.prototype.some.call(document.querySelectorAll('.selector-rol-archivo'), function (s) { return s.value !== 'omitir'; });
          if (!alguno) f.push('pega el material' + (N.mat ? ' (sección ' + N.mat + ')' : '') + (N.ins ? ' o elige al menos un archivo de Drive (sección ' + N.ins + ')' : ''));
        }
        return f;
      },
      avisos: function () {
        var m = [];
        if (document.getElementById('objetivo_concreto') && !val('objetivo_concreto')) m.push('el objetivo concreto (sección ' + N.enr + ') está vacío: conviene completarlo');
        var sels = document.querySelectorAll('.selector-rol-archivo'); var hay = false;
        sels.forEach(function (s) { if (s.value !== 'omitir') hay = true; });
        if (sels.length && !hay) m.push('no elegiste ningún archivo de Drive: si sigues, TaloX redacta sin insumos del cliente (te pide confirmarlo)');
        // Una plantilla cuyos campos salen del trabajo de campo necesita material: sin archivos ni texto pegado el borrador sale casi vacío.
        var pl2 = document.getElementById('plantilla'), D0 = window.D || {};
        var pla = pl2 && (D0.plantillas || []).filter(function (x) { return x.codigo === pl2.value; })[0];
        var campos = (pla && pla.guia && pla.guia.campos) || {};
        var usaCampo = Object.keys(campos).some(function (k) { return campos[k].origen === 'trabajo_de_campo'; });
        var mat2 = document.getElementById('instrucciones_especialista');
        if (usaCampo && !hay && !(mat2 && String(mat2.value || '').trim())) m.push('esta plantilla toma sus campos del material del cliente y no diste ninguno (ni archivos ni texto pegado): el borrador saldría casi vacío');
        return m;
      },
      info: 'Revisa el resumen, la plantilla, los insumos y el objetivo.',
      despues: function () { return document.getElementById('btnIterar') ? 'Si el encuadre no es el correcto, escribe qué cambiar y pulsa ' + rotulo('btnIterar') + '. Si no corresponde seguir, ' + rotulo('btnCancelar') + '.' : 'Si no corresponde seguir, apretá ' + rotulo('btnCancelar') + '.'; }
    });
    return;
  }
  // HITL 2: revisión final del borrador
  window.TaloXAviso.vigilar({
    boton: '#btnAprobar',
    faltan: function () {
      // Puerta de revisión del motor: antes de aprobar se indica cuánto se editó el borrador
      var radios = document.querySelectorAll('input[name=nivel_aprob]');
      if (radios.length && !document.querySelector('input[name=nivel_aprob]:checked')) return ['elige cuánto editaste el borrador (sección «Tu decisión»)'];
      return [];
    },
    avisos: function () { return []; },
    info: 'Lee el reporte de auditoría y el borrador.',
    despues: function () { return 'Si necesita cambios, escribe qué cambiar y pulsa ' + rotulo('btnIterar') + '. Si no corresponde seguir, pulsa ' + rotulo('btnCancelar') + '.'; }
  });
  }
})();
