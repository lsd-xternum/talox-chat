(function ANTECEDENTES() {
  var A = window.__ANT_DATA__;
  var M = A.menu;
  var P = window.__DATOS__.propuesta;
  var Q = String.fromCharCode(34);
  var sel = { experiencias: A.sel.ids.experiencias.slice(), testimonios: A.sel.ids.testimonios.slice(), consultores: A.sel.ids.consultores.slice() };
  var filt = { experiencias: { rama: '', et: '' }, testimonios: { rama: '', et: '' } };
  var esc = function (s) { return String(s == null ? '' : s).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split(Q).join('&quot;'); };
  var at = function (n, v) { return ' ' + n + '=' + Q + esc(v) + Q; };
  var RAMAS = [['estrategia', 'Estrategia'], ['personas', 'Personas'], ['trabajo', 'Trabajo'], ['transversal', 'Transversal']];
  var cortar = function (s, n) { s = String(s || '').split('\n').join(' '); return s.length > n ? s.slice(0, n).trim() + '…' : s; };
  var enviada = !!P.enviada_el;

  var buscar = function (lista, id) { for (var i = 0; i < lista.length; i++) { if (lista[i].id === id) return lista[i]; } return null; };
  var etiquetasDe = function (rama) { return M.etiquetas.filter(function (e) { return e.rama === rama; }); };
  var coincide = function (item, f) {
    if (f.et) return item.etiquetas.indexOf(f.et) !== -1;
    if (f.rama) { var cods = etiquetasDe(f.rama).map(function (e) { return e.codigo; }); return item.etiquetas.some(function (c) { return cods.indexOf(c) !== -1; }); }
    return false;
  };
  var txt = {
    experiencias: function (x) { return '<strong>' + esc(x.cliente) + '</strong> · ' + esc(cortar(x.proyecto, 90)) + (x.anio ? ' (' + esc(x.anio) + ')' : ''); },
    testimonios: function (x) { return '“' + esc(cortar(x.cita, 150)) + '”<span class=meta>' + esc(x.autor || '') + (x.organizacion ? ' · ' + esc(x.organizacion) : '') + '</span>'; }
  };
  var lista = function (t) { return M[t]; };
  var J = (A.sel && A.sel.justificaciones) || {};
  var just = function (id) { var j = J[id]; return j && j.texto ? '<span class=meta>' + esc(j.texto) + (j.confianza ? ' (confianza ' + esc(j.confianza) + ')' : '') + '</span>' : ''; };
  var ultimoMsg = '';

  var bloqueSeleccion = function (t, titulo, ayuda) {
    var h = '<h3 style=' + Q + 'margin:14px 0 4px;font-size:14px' + Q + '>' + titulo + ' <span class=meta>(' + sel[t].length + ' elegidos)</span></h3><p class=ayuda>' + ayuda + '</p>';
    if (!sel[t].length) h += '<p class=aviso>No hay ninguno elegido.</p>';
    sel[t].forEach(function (id) {
      var x = buscar(lista(t), id); if (!x) return;
      h += '<div class=op style=' + Q + 'cursor:default' + Q + '>' + txt[t](x) + ' <button type=button class=x style=' + Q + 'float:right' + Q + at('data-a', 'quitar') + at('data-t', t) + at('data-id', id) + '>×</button>' + just(id) + '</div>';
    });
    var f = filt[t];
    h += '<div class=bar><select' + at('data-a', 'rama') + at('data-t', t) + '><option value=' + Q + Q + '>Agregar otros: elegí el área…</option>';
    RAMAS.forEach(function (r) { h += '<option' + at('value', r[0]) + (f.rama === r[0] ? ' selected' : '') + '>' + r[1] + '</option>'; });
    h += '</select>';
    if (f.rama) {
      h += '<select' + at('data-a', 'et') + at('data-t', t) + '><option value=' + Q + Q + '>Todas las especialidades del área</option>';
      etiquetasDe(f.rama).forEach(function (e) { h += '<option' + at('value', e.codigo) + (f.et === e.codigo ? ' selected' : '') + '>' + esc(e.nombre) + '</option>'; });
      h += '</select>';
    }
    h += '</div>';
    if (f.rama) {
      var res = lista(t).filter(function (x) { return sel[t].indexOf(x.id) === -1 && coincide(x, f); });
      if (!res.length) h += '<p class=ayuda>No hay más para esa selección.</p>';
      res.slice(0, 40).forEach(function (x) {
        h += '<div class=op style=' + Q + 'cursor:default' + Q + '>' + txt[t](x) + ' <button type=button class=secb style=' + Q + 'float:right' + Q + at('data-a', 'agregar') + at('data-t', t) + at('data-id', x.id) + '>+ Agregar</button></div>';
      });
      if (res.length > 40) h += '<p class=ayuda>Hay ' + res.length + ' resultados; mostrando 40. Acotá con la especialidad.</p>';
    }
    return h;
  };

  var bloqueEquipo = function () {
    var h = '<h3 style=' + Q + 'margin:14px 0 4px;font-size:14px' + Q + '>Equipo que participa</h3><p class=ayuda>Marcá quiénes integran el equipo de esta propuesta.</p>';
    M.consultores.forEach(function (c) {
      h += '<label class=op><input type=checkbox' + at('data-a', 'equipo') + at('data-id', c.id) + (sel.consultores.indexOf(c.id) !== -1 ? ' checked' : '') + (enviada ? ' disabled' : '') + '> <strong>' + esc(c.nombre) + '</strong>' + (c.rol ? '<span class=meta>' + esc(c.rol) + '</span>' : '') + (sel.consultores.indexOf(c.id) !== -1 ? just(c.id) : '') + '</label>';
    });
    return h;
  };

  var caja = document.createElement('div');
  caja.className = 'sec';
  document.querySelector('.tarjeta').appendChild(caja);

  var pintar = function () {
    var h = '<h2><span class=num>6</span>Antecedentes y equipo</h2>';
    h += A.sel.confirmado ? '<div class=okb>Selección guardada. Podés ajustarla y volver a guardar el encuadre.</div>' : (A.sel.origen === 'agente' ? '<div class=aviso>TaloX eligió esta selección para esta propuesta (el motivo figura debajo de cada ítem). Ajustala si querés y guardá el encuadre para confirmarla.</div>' : '<div class=aviso>Esta es una selección básica por servicio. Pedile a TaloX que elija según el cliente y el foco que escribiste arriba, y ajustala antes de guardar el encuadre.</div>');
    if (!enviada) h += '<div class=bar><button type=button class=secb' + at('data-a', 'sugerir') + '>Pedir sugerencia a TaloX</button><span class=meta id=sug_msg>' + esc(ultimoMsg) + '</span></div>';
    h += bloqueEquipo();
    h += bloqueSeleccion('testimonios', 'Testimonios', 'Aparecen en la segunda carilla de la parte corporativa. Se recomiendan 2 o 3.');
    h += bloqueSeleccion('experiencias', 'Experiencias', 'Aparecen en la tercera carilla de la parte corporativa. Se recomiendan hasta 6.');
    caja.innerHTML = h;
  };

  caja.addEventListener('click', function (e) {
    var t = e.target; var d = t.dataset || {};
    if (enviada || !d.a) return;
    if (d.a === 'sugerir') {
      var m = document.getElementById('sug_msg'); t.disabled = true;
      if (m) m.textContent = 'TaloX está eligiendo… puede tardar hasta un minuto.';
      var fo = document.getElementById('foco');
      fetch(window.__DATOS__.webhook + '/com-antecedentes-sugerir', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ propuesta_id: P.id, foco: fo ? fo.value : '' }) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!j || !j.ok || !j.antecedentes) { ultimoMsg = 'No se pudo sugerir: ' + ((j && j.error) || 'respuesta vacía') + '. Quedó la selección anterior.'; pintar(); return; }
          var a = j.antecedentes; A.sel = a; J = a.justificaciones || {};
          sel.experiencias = a.ids.experiencias.slice(); sel.testimonios = a.ids.testimonios.slice(); sel.consultores = a.ids.consultores.slice();
          ultimoMsg = j.nota ? 'Listo. Nota de TaloX: ' + j.nota : 'Listo.'; pintar();
        })
        .catch(function () { ultimoMsg = 'No se pudo conectar. Probá de nuevo.'; pintar(); });
      return;
    }
    if (d.a === 'quitar') { sel[d.t] = sel[d.t].filter(function (x) { return x !== d.id; }); pintar(); }
    else if (d.a === 'agregar') { if (sel[d.t].indexOf(d.id) === -1) sel[d.t].push(d.id); pintar(); }
  });
  caja.addEventListener('change', function (e) {
    var t = e.target; var d = t.dataset || {};
    if (!d.a) return;
    if (d.a === 'rama') { filt[d.t].rama = t.value; filt[d.t].et = ''; pintar(); }
    else if (d.a === 'et') { filt[d.t].et = t.value; pintar(); }
    else if (d.a === 'equipo' && !enviada) {
      var i = sel.consultores.indexOf(d.id);
      if (t.checked && i === -1) sel.consultores.push(d.id);
      if (!t.checked && i !== -1) sel.consultores.splice(i, 1);
    }
  });

  window.__ANT__ = { body: function () { return { experiencias: sel.experiencias, testimonios: sel.testimonios, consultores: sel.consultores }; } };
  pintar();
})();
window.__ENC_OK__ = (window.__ENC_OK__ || 0) + 1;
