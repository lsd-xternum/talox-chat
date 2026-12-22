(function () {
  var D = window.__DATOS__;
  var C = D.contrato;
  var ES = {};
  D.estandares.forEach(function (e) { ES[e.codigo] = e; });

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function $(id) { return document.getElementById(id); }
  function opciones(mapa, actual) {
    var claves = Object.keys(mapa);
    if (actual && claves.indexOf(actual) < 0) claves.push(actual);
    var h = '<option value="">(sin definir)</option>';
    claves.forEach(function (k) { h += '<option value="' + esc(k) + '"' + (k === actual ? ' selected' : '') + '>' + esc(mapa[k] || k) + '</option>'; });
    return h;
  }
  var V = D.vocabulario || { origen: [], formato: [], perfil_flujo: [] };
  function mapaVoc(tipo) { var m = {}; (V[tipo] || []).forEach(function (v) { m[v.codigo] = v.etiqueta; }); return m; }
  function descVoc(tipo) { return (V[tipo] || []).map(function (v) { return '<b>' + esc(v.etiqueta) + '</b>: ' + esc(v.descripcion || ''); }).join(' '); }
  function etiquetaVoc(tipo, cod) { var r = (V[tipo] || []).filter(function (v) { return v.codigo === cod; })[0]; return r ? r : null; }
  var origenAbierto = {};
  function ayuda(t) { return '<div class="hint ayuda-campo">' + t + '</div>'; }
  function hoy() { return new Date().toISOString(); }
  function dlgAviso(m) { return window.TaloXDialogo ? window.TaloXDialogo.aviso(m) : (alert(m), Promise.resolve()); }
  function dlgConfirmar(m, o) { return window.TaloXDialogo ? window.TaloXDialogo.confirmar(m, o) : Promise.resolve(confirm(m)); }
  function dlgTexto(m, o) { return window.TaloXDialogo ? window.TaloXDialogo.pedirTexto(m, o) : Promise.resolve(prompt(m)); }
  function quien() { var v = $('validadoPor'); return v ? v.value.trim() : ''; }
  var TX = window.TaloXTextos || { marca: '<b>XTERNUM</b>', etiquetaNombre: 'Tu nombre', pedirNombre: '¿Quién lo hace? Escribe tu nombre.', nombre: function () { return ''; }, guardarNombre: function () {}, error: function (a, d) { return 'No se pudo ' + a + ': ' + d; } };
  // Si todavía no hay nombre, se pide en un diálogo (en vez de mandar al consultor a buscar el campo al pie de la página)
  function asegurarNombre() {
    if (quien()) return Promise.resolve(quien());
    return dlgTexto(TX.pedirNombre, { etiqueta: TX.etiquetaNombre, si: 'Continuar' }).then(function (n) {
      if (!n) return '';
      $('validadoPor').value = n; TX.guardarNombre(n);
      return n;
    });
  }

  // ---- acceso a campos por ruta: "c:2" campo fijo; "b:1" bloque; "b:1:3" campo del bloque 1
  function obtener(ruta) {
    var p = ruta.split(':');
    if (p[0] === 'c') return C.campos[+p[1]];
    if (p[0] === 't') return C.tablas[+p[1]];
    if (p.length === 2) return C.bloques[+p[1]];
    return C.bloques[+p[1]].campos[+p[2]];
  }
  function idsDeAmbito(ruta) {
    var p = ruta.split(':');
    var lista = p[0] === 'c' ? C.campos : C.bloques[+p[1]].campos;
    return lista.map(function (c) { return c.id; });
  }
  function leerClave(o, k) { return k.split('.').reduce(function (a, b) { return a == null ? a : a[b]; }, o); }
  function fijarClave(o, k, v) {
    var p = k.split('.'); var cur = o;
    for (var i = 0; i < p.length - 1; i++) { if (cur[p[i]] == null || typeof cur[p[i]] !== 'object') cur[p[i]] = {}; cur = cur[p[i]]; }
    cur[p[p.length - 1]] = v;
  }

  function sugeridoHtml(c) {
    return (c.validacion && c.validacion.estado) === 'sugerido' ? '<span class="id sugerido" title="TaloX propuso estos valores leyendo el documento; revísalos antes de validar.">sugerido por TaloX</span>' : '';
  }
  function pendienteGlobal(k) { var o = C[k]; return !!(o && o.origen === 'sugerida'); }
  function globalesPendientes() { return ['perfil_flujo', 'objetivo_palabras', 'criterios_auditoria'].filter(pendienteGlobal); }

  function chips(ruta, c) {
    var h = '<div class="chips">';
    var ids = idsDeAmbito(ruta).filter(function (i) { return i !== c.id; });
    ['*'].concat(ids).forEach(function (i) {
      var on = (c.depende_de || []).indexOf(i) >= 0;
      h += '<label><input type="checkbox" data-ruta="' + ruta + '" data-dep="' + esc(i) + '"' + (on ? ' checked' : '') + '> ' + (i === '*' ? 'todos los demás campos' : esc(i)) + '</label>';
    });
    return h + '</div>';
  }
  function criteriosChips(ruta, c) {
    var h = '<div class="chips">';
    D.estandares.forEach(function (e) {
      var on = (c.criterios_auditoria || []).indexOf(e.codigo) >= 0;
      h += '<label title="' + esc(e.definicion) + '"><input type="checkbox" data-ruta="' + ruta + '" data-crit="' + esc(e.codigo) + '"' + (on ? ' checked' : '') + '> ' + esc(e.principio) + '</label>';
    });
    (c.criterios_auditoria || []).forEach(function (cod) {
      if (!ES[cod]) h += '<label><input type="checkbox" checked data-ruta="' + ruta + '" data-crit="' + esc(cod) + '"> ' + esc(cod) + ' (no está en el catálogo)</label>';
    });
    return h + '</div>';
  }
  function validadoHtml(ruta, c) {
    var v = (c.validacion && c.validacion.estado) === 'validado';
    var detalle = v && c.validacion.validado_por ? ' <span class="hint">por ' + esc(c.validacion.validado_por) + '</span>' : '';
    return '<label class="chk val"><input type="checkbox" data-ruta="' + ruta + '" data-validar="1"' + (v ? ' checked' : '') + '> Validado</label>' + detalle;
  }

  // Instrucción para TaloX. Si cambió en el documento de Drive, el contrato conserva la anterior y la persona decide cuál queda:
  // hasta que lo haga, el elemento no se puede validar. Al validar, la instrucción final se escribe también en el documento.
  function instruccionHtml(ruta, o, textoAyuda, estilo) {
    var h = '<div class="cmp"' + (estilo ? ' style="' + estilo + '"' : '') + '><label class="t">Instrucción para TaloX</label>';
    if (o.instruccion_anterior == null) {
      return h + ayuda(textoAyuda) + '<textarea data-ruta="' + ruta + '" data-k="instruccion">' + esc(o.instruccion || '') + '</textarea></div>';
    }
    h += '<div class="cambio-instr"><b>Esta instrucción cambió en el documento de Drive.</b> Decide cuál queda. Lo que dejes aquí se escribe también en el documento cuando valides, para que ambos digan lo mismo.';
    h += '<div class="dos-versiones"><div><span class="t2">Anterior (la que estaba validada)</span><div class="txt-instr">' + (esc(o.instruccion_anterior).replace(/\n/g, '<br>') || '<i>(vacía)</i>') + '</div><button type="button" class="mini" data-usar-instr="anterior" data-ruta="' + ruta + '">Mantener la anterior</button></div>';
    h += '<div><span class="t2">Nueva (la que está en Drive)</span><div class="txt-instr">' + (esc(o.instruccion).replace(/\n/g, '<br>') || '<i>(vacía)</i>') + '</div><button type="button" class="mini" data-usar-instr="nueva" data-ruta="' + ruta + '">Usar la nueva</button></div></div>';
    h += '<label class="t" style="margin-top:10px;">Instrucción final</label><textarea data-ruta="' + ruta + '" data-k="instruccion" placeholder="Usa uno de los botones de arriba, o escribe aquí la instrucción final."></textarea></div></div>';
    return h;
  }

  function campoHtml(ruta, c, esBloque) {
    var validado = (c.validacion && c.validacion.estado) === 'validado';
    var ext = c.extension_palabras && c.extension_palabras.valor != null ? c.extension_palabras.valor : '';
    var crit = c.criterios ? JSON.stringify(c.criterios, null, 2) : '';
    var con = c.conocimiento || {};
    var h = '<div class="campo-card' + (validado ? ' validado' : '') + '" data-card="' + ruta + '">';
    h += '<div class="campo-cab"><div><span class="etq">' + esc(c.etiqueta || c.id) + '</span><span class="id">' + esc(c.id) + '</span>' + sugeridoHtml(c);
    h += '</div><div>' + validadoHtml(ruta, c) + '</div></div>';
    h += '<div class="campo-cuerpo">';
    h += '<div class="ancla">' + esc(c.ancla || '') + '</div>';
    h += instruccionHtml(ruta, c, 'Qué debe escribir TaloX en este campo. Explícaselo como a un colega: qué incluir, con qué enfoque y qué evitar. Si el documento ya traía una instrucción, aparece aquí; puedes ajustarla.');
    h += '<div class="fila">';
    var ov = etiquetaVoc('origen', c.origen);
    if (!ov || origenAbierto[ruta]) {
      h += '<div class="cmp"><label class="t">Origen de la información</label>' + ayuda(descVoc('origen')) + '<select data-ruta="' + ruta + '" data-k="origen">' + opciones(mapaVoc('origen'), c.origen) + '</select></div>';
    } else {
      h += '<div class="cmp"><label class="t">Origen de la información</label><div><b>' + esc(ov.etiqueta) + '</b> <button type="button" class="mini" data-corregir-origen="' + ruta + '">Corregir</button></div>' + ayuda(esc(ov.descripcion || '') + ' Lo propuso TaloX leyendo el documento; corrígelo solo si no corresponde.') + '</div>';
    }
    h += '<div class="cmp"><label class="t">Formato</label>' + ayuda(descVoc('formato')) + '<select data-ruta="' + ruta + '" data-k="formato">' + opciones(mapaVoc('formato'), c.formato) + '</select></div>';
    h += '<div class="cmp"><label class="t">Extensión esperada (palabras)</label>' + ayuda('Cuántas palabras debería tener este campo, aproximadamente. Vacío: TaloX lo reparte según la extensión total del entregable.') + '<input type="number" min="0" data-ruta="' + ruta + '" data-k="extension" value="' + esc(ext) + '"></div>';
    h += '<div class="cmp"><label class="chk"><input type="checkbox" data-ruta="' + ruta + '" data-k="obligatorio"' + (c.obligatorio ? ' checked' : '') + '> Obligatorio</label>' + ayuda('Si falta, el documento no se considera completo.') + '<label class="chk"><input type="checkbox" data-ruta="' + ruta + '" data-k="investigar"' + (c.investigar ? ' checked' : '') + '> Requiere investigación externa</label>' + ayuda('El origen dice de dónde sale la información; esta casilla indica que, además, TaloX debe buscarla en la web. Cada búsqueda tiene un costo: márcala solo si hace falta.') + '</div>';
    h += '</div>';
    h += '<div class="cmp"><label class="t">Se completa con otros campos</label><div class="hint" style="margin:2px 0 6px;">Úsalo solo si este campo resume o combina otros (por ejemplo, un resumen ejecutivo): marca de cuáles. TaloX escribe primero esos campos y después este. Si el campo se redacta por sí solo, no marques nada.</div>' + chips(ruta, c) + '</div>';
    h += '<div class="fila">';
    h += '<div class="cmp"><label class="t">Metodología de ' + TX.marca + ' a consultar</label>' + ayuda('Nombre del modelo o método de ' + TX.marca + ' que TaloX debe consultar para este campo. Escríbelo como se lo conoce en el equipo.') + '<input type="text" data-ruta="' + ruta + '" data-k="conocimiento.metodologia" value="' + esc(con.metodologia || '') + '" placeholder="ej: PEST"></div>';
    h += '<div class="cmp" style="grid-column: span 2;"><label class="t">Qué parte de la metodología usar</label>' + ayuda('Qué parte de esa metodología le sirve a este campo (opcional).') + '<input type="text" data-ruta="' + ruta + '" data-k="conocimiento.consulta" value="' + esc(con.consulta || '') + '" placeholder="ej: variables determinantes y escalas"></div>';
    h += '</div>';
    h += '<div class="cmp"><label class="t">Criterios de auditoría que aplican a este campo</label>' + ayuda('Con qué principios de calidad revisa el auditor este campo. Qué significa cada uno se explica en «Datos generales»; en el ordenador también puedes pasar el cursor sobre cada uno.') + criteriosChips(ruta, c) + '</div>';
    h += '</div></div>';
    return h;
  }

  function tablaHtml(ruta, t) {
    var validado = (t.validacion && t.validacion.estado) === 'validado';
    var cols = (t.columnas || []).map(function (k) { return esc(k.nombre); }).join(' · ');
    var h = '<div class="campo-card' + (validado ? ' validado' : '') + '" data-card="' + ruta + '">';
    h += '<div class="campo-cab"><div><span class="etq">Tabla: ' + esc(t.etiqueta || t.id) + '</span><span class="id">' + esc(t.id) + '</span>' + sugeridoHtml(t) + '</div><div>' + validadoHtml(ruta, t) + '</div></div>';
    h += '<div class="campo-cuerpo"><div class="ancla">' + esc(t.ancla || '') + '</div>';
    h += '<div class="cmp"><label class="t">Columnas</label><div class="hint">' + (cols || '(sin columnas detectadas)') + '</div></div>';
    h += instruccionHtml(ruta, t, 'Cómo completar esta tabla: qué filas incluir, qué debe ir en cada columna y qué evitar.');
    h += '<div class="cmp"><label class="chk"><input type="checkbox" data-ruta="' + ruta + '" data-k="obligatorio"' + (t.obligatorio ? ' checked' : '') + '> Obligatoria</label>' + ayuda('Si falta, el documento no se considera completo.') + '</div>';
    return h + '</div></div>';
  }

  function avisoGlobalHtml() {
    var p = globalesPendientes();
    if (!p.length) return '';
    return '<div class="aviso-caja"><h4>TaloX propuso estos datos generales</h4><p style="margin:0 0 8px;font-size:13.5px;">Revísalos, cámbialos si hace falta y confírmalos: sin esta confirmación no se puede aprobar la plantilla.</p><button type="button" class="boton-iterar" id="confirmarGlobales">✓ Confirmar los datos generales</button></div>';
  }

  function globalHtml() {
    var pf = C.perfil_flujo || {};
    var h = avisoGlobalHtml() + '<div class="global-grid">';
    var PERFILES = mapaVoc('perfil_flujo');
    h += '<div class="cmp"><label class="t">' + esc(pf.pregunta || '¿De dónde sale la información de este entregable?') + '</label>' + ayuda('Es la decisión más importante de la plantilla: define cómo trabaja TaloX en todo el documento. ' + descVoc('perfil_flujo')) + '<select data-g="perfil_flujo.valor">' + opciones(PERFILES, pf.valor || '') + '</select></div>';
    h += '<div class="cmp"><label class="t">Extensión del texto que redacta TaloX (palabras)</label>' + ayuda('Cuántas palabras en total debería escribir TaloX, sumando solo los campos de texto que redacta. No incluye lo que ya viene como dato (nombre, fecha, opciones, precios) ni el texto fijo de la plantilla, así que el documento final será más largo. TaloX reparte este total entre los campos de texto.') + '<input type="number" min="0" data-g="objetivo_palabras.valor" value="' + esc(C.objetivo_palabras && C.objetivo_palabras.valor != null ? C.objetivo_palabras.valor : '') + '"></div>';
    h += '</div>';
    h += '<div class="cmp" style="margin-top:14px;"><label class="t">Criterios de auditoría del entregable</label>' + ayuda('Principios de calidad con que el auditor revisa el documento completo. Marca «no negociable» los que el documento debe cumplir sí o sí: si no los cumple, la auditoría no lo da por bueno.');
    D.estandares.forEach(function (e, i) {
      var ap = (C.criterios_auditoria.aplican || []).filter(function (a) { return a.codigo === e.codigo; })[0];
      h += '<div style="display:flex;gap:18px;flex-wrap:wrap;align-items:center;padding:4px 0;"><label class="chk" title="' + esc(e.definicion) + '"><input type="checkbox" data-gcrit="' + esc(e.codigo) + '"' + (ap ? ' checked' : '') + '> ' + esc(e.principio) + '</label>';
      h += '<label class="chk"><input type="checkbox" data-gnn="' + esc(e.codigo) + '"' + (ap && ap.no_negociable ? ' checked' : '') + '> no negociable</label><div class="hint" style="flex-basis:100%;margin:-2px 0 6px 24px;">' + esc(e.definicion || '') + '</div></div>';
    });
    h += '</div>';
    return h;
  }

  function idsTodos() {
    var l = [];
    C.campos.forEach(function (c) { l.push(c.id); });
    (C.bloques || []).forEach(function (b) { (b.campos || []).forEach(function (c) { l.push(c.id); }); });
    return l;
  }
  function chipsRegla(i, r) {
    var ids = idsTodos();
    (r.campos || []).forEach(function (x) { if (ids.indexOf(x) < 0) ids.push(x); });
    var h = '<div class="chips">';
    ids.forEach(function (id) { h += '<label><input type="checkbox" data-regla="' + i + '" data-rcampo="' + esc(id) + '"' + ((r.campos || []).indexOf(id) >= 0 ? ' checked' : '') + '> ' + esc(id) + '</label>'; });
    return h + '</div>';
  }

  function reglasHtml() {
    var h = '<div class="reglas">';
    (C.reglas_coherencia || []).forEach(function (r, i) {
      h += '<div class="regla"><div class="cmp"><label class="t">Regla de coherencia entre campos</label>' + ayuda('Una condición que debe cumplirse entre varios campos a la vez. Ejemplo: «El nombre del cliente en el texto debe ser idéntico al de la portada».') + '<textarea data-regla="' + i + '" data-rk="regla">' + esc(r.regla || '') + '</textarea></div>';
      h += '<div class="fila"><div class="cmp"><label class="t">Cómo se verifica</label>' + ayuda('Qué comprobará el auditor, en una frase concreta. Ejemplo: «Comparar ambos valores y verificar que coincidan literalmente».') + '<input type="text" data-regla="' + i + '" data-rk="validacion" value="' + esc(r.validacion || '') + '"></div>';
      h += '<div class="cmp"><label class="t">Campos involucrados</label>' + ayuda('Marca los campos entre los que debe cumplirse la regla.') + chipsRegla(i, r) + '</div>';
      h += '<div><button type="button" class="mini" data-quitar-regla="' + i + '">Quitar regla</button></div></div></div>';
    });
    h += '</div><p><button type="button" class="boton-iterar" id="agregarRegla">+ Agregar regla</button></p>';
    return h;
  }

  function render() {
    var h = '';
    C.campos.forEach(function (c, i) { h += campoHtml('c:' + i, c, false); });
    $('listaCampos').innerHTML = h || '<p class="hint">El documento no declara campos fijos.</p>';
    var hb = '';
    C.bloques.forEach(function (b, bi) {
      var validado = (b.validacion && b.validacion.estado) === 'validado';
      hb += '<div class="bloque-card"><div class="campo-cab" style="margin:0 -16px;"><div><span class="etq">Bloque que se repite: ' + esc(b.etiqueta || b.id) + '</span>' + (b.padre ? '<span class="id">dentro de ' + esc(b.padre) + '</span>' : '') + (b.multiplicidad ? '<span class="id">repeticiones ' + esc(b.multiplicidad) + '</span>' : '') + '<span class="id">' + esc(b.ancla_apertura || '') + ' … ' + esc(b.ancla_cierre || '') + '</span></div><div>' + validadoHtml('b:' + bi, b) + '</div></div>';
      hb += instruccionHtml('b:' + bi, b, 'Cuándo y cuántas veces se repite este bloque, y qué debe llevar cada repetición.', 'margin-top:12px;');
      (b.campos || []).forEach(function (c, ci) { hb += campoHtml('b:' + bi + ':' + ci, c, true); });
      hb += '</div>';
    });
    (C.tablas || []).forEach(function (t, ti) { hb += tablaHtml('t:' + ti, t); });
    $('listaBloques').innerHTML = hb || '<p class="hint">Esta plantilla no tiene bloques dinámicos ni tablas.</p>';
    avisosEditor();
    $('contGlobal').innerHTML = globalHtml();
    $('contReglas').innerHTML = reglasHtml();
    actualizarProgreso();
  }

  function avisosEditor() {
    var a = [];
    var sg = C.plantilla && C.plantilla.sugerencia;
    if (sg && sg.estado && sg.estado !== 'ok') a.push('La propuesta automática de TaloX no se completó (' + esc(sg.estado) + (sg.motivo ? ': ' + esc(sg.motivo) : '') + '). Lo que falta aparece sin definir.');
    var pend = todos().filter(function (x) { return x.o.validacion && x.o.validacion.estado === 'sugerido'; }).length;
    if (pend) a.push(pend + (pend === 1 ? ' campo, bloque o tabla espera' : ' campos, bloques o tablas esperan') + ' tu revisión: TaloX los propuso y todavía no están validados. Marca «Mostrar solo lo pendiente de validar» para ir directo a ellos.');
    var el = $('avisosEditor');
    if (el) el.innerHTML = a.length ? '<div class="aviso-caja">' + a.map(function (x) { return '<div>' + x + '</div>'; }).join('') + '</div>' : '';
  }

  // ---- estado de validación
  function todos() {
    var l = [];
    C.campos.forEach(function (c, i) { l.push({ ruta: 'c:' + i, o: c, campo: true }); });
    C.bloques.forEach(function (b, bi) {
      l.push({ ruta: 'b:' + bi, o: b, campo: false });
      (b.campos || []).forEach(function (c, ci) { l.push({ ruta: 'b:' + bi + ':' + ci, o: c, campo: true }); });
    });
    (C.tablas || []).forEach(function (t, ti) { l.push({ ruta: 't:' + ti, o: t, campo: false }); });
    return l;
  }
  function completo(x) { return !x.campo || (x.o.origen && x.o.formato); }
  function estado() {
    var l = todos();
    var val = l.filter(function (x) { return x.o.validacion && x.o.validacion.estado === 'validado'; }).length;
    var faltaDef = l.filter(function (x) { return !completo(x); }).length;
    var perfil = C.perfil_flujo && C.perfil_flujo.valor;
    var gp = globalesPendientes().length;
    var alta = window.AltaEntregable ? window.AltaEntregable.faltan() : [];
    return { total: l.length, validados: val, faltaDef: faltaDef, perfil: !!perfil, globales: gp, alta: alta, listo: l.length > 0 && val === l.length && faltaDef === 0 && !!perfil && gp === 0 && alta.length === 0 };
  }
  function actualizarProgreso() {
    var e = estado();
    var p = $('progreso');
    var txt = e.validados + ' de ' + e.total + ' campos, bloques y tablas validados';
    if (!e.perfil) txt += ' · falta elegir de dónde sale la información (datos generales)';
    if (e.globales) txt += ' · falta confirmar los datos generales';
    if (e.faltaDef) txt += ' · ' + e.faltaDef + (e.faltaDef === 1 ? ' campo sin origen o formato' : ' campos sin origen o formato');
    if (e.alta.length) txt += ' · en el alta falta: ' + e.alta.join(', ');
    p.textContent = txt;
    p.className = 'progreso' + (e.listo ? ' ok' : '');
    var b = $('btnAprobar');
    if (b) { b.disabled = !e.listo; b.title = e.listo ? '' : 'Para aprobar: valida todos los campos, bloques y tablas; elige de dónde sale la información; confirma los datos generales; y completa el alta (producto, especialista, área y descripción).'; }
  }
  function invalidar(o) {
    if (o.validacion && o.validacion.estado === 'validado') { o.validacion = { estado: 'editado', validado_por: null, validado_el: null }; return true; }
    return false;
  }
  function refrescarTarjeta(ruta) {
    var card = document.querySelector('[data-card="' + ruta + '"]');
    if (card) {
      var o = obtener(ruta);
      card.classList.toggle('validado', !!(o.validacion && o.validacion.estado === 'validado'));
      var cb = card.querySelector('[data-validar]');
      if (cb) cb.checked = !!(o.validacion && o.validacion.estado === 'validado');
    }
  }

  // ---- eventos
  function alCambiar(ev) {
    var t = ev.target;
    var ruta = t.getAttribute('data-ruta');
    if (ruta) {
      var o = obtener(ruta);
      if (t.hasAttribute('data-validar')) {
        if (t.checked && o.instruccion_anterior != null) {
          t.checked = false;
          dlgAviso('Antes de validar, decide la instrucción de este elemento: la cambiaron en el documento de Drive. Usa «Mantener la anterior», «Usar la nueva» o escribe la instrucción final.');
          return;
        }
        if (t.checked) {
          if (!quien()) {
            t.checked = false;
            asegurarNombre().then(function (n) {
              if (!n) return;
              o.validacion = { estado: 'validado', validado_por: n, validado_el: hoy() };
              refrescarTarjeta(ruta); actualizarProgreso();
            });
            return;
          }
          o.validacion = { estado: 'validado', validado_por: quien(), validado_el: hoy() };
        } else {
          o.validacion = { estado: 'editado', validado_por: null, validado_el: null };
        }
        refrescarTarjeta(ruta); actualizarProgreso(); return;
      }
      var cambio = false;
      if (t.hasAttribute('data-dep')) {
        var id = t.getAttribute('data-dep'); var l = (o.depende_de || []).filter(function (x) { return x !== id; });
        if (t.checked) l.push(id); o.depende_de = l; cambio = true;
      } else if (t.hasAttribute('data-crit')) {
        var cod = t.getAttribute('data-crit'); var lc = (o.criterios_auditoria || []).filter(function (x) { return x !== cod; });
        if (t.checked) lc.push(cod); o.criterios_auditoria = lc; cambio = true;
      } else {
        var k = t.getAttribute('data-k');
        if (k === 'extension') {
          var n = t.value.trim() === '' ? null : Number(t.value);
          o.extension_palabras = n == null ? null : { valor: n, origen: 'consultor' }; cambio = true;
        } else if (k === 'criterios') {
          var txt = t.value.trim();
          if (txt === '') { delete o.criterios; t.classList.remove('malo'); cambio = true; }
          else { try { o.criterios = JSON.parse(txt); t.classList.remove('malo'); cambio = true; } catch (e) { t.classList.add('malo'); return; } }
        } else if (k === 'conocimiento.metodologia' || k === 'conocimiento.consulta') {
          var conoc = o.conocimiento || { metodologia: null, consulta: null };
          conoc[k.split('.')[1]] = t.value.trim() === '' ? null : t.value;
          conoc.origen = 'consultor';
          o.conocimiento = (conoc.metodologia == null && conoc.consulta == null) ? null : conoc; cambio = true;
        } else if (t.type === 'checkbox') { o[k] = t.checked; cambio = true; }
        else if (k === 'instruccion' && o.instruccion_anterior != null) {
          // Con decisión pendiente, solo cuenta lo que la persona escribe: un recuadro vacío no borra nada.
          if (t.value.trim() === '') return;
          o.instruccion = t.value; delete o.instruccion_anterior; cambio = true;
        }
        else { o[k] = t.value === '' ? null : t.value; if (k === 'instruccion') o[k] = t.value; cambio = true; }
      }
      if (cambio && invalidar(o)) refrescarTarjeta(ruta);
      actualizarProgreso(); return;
    }
    if (t.hasAttribute('data-g')) {
      var kk = t.getAttribute('data-g');
      var v = t.type === 'number' ? (t.value.trim() === '' ? null : Number(t.value)) : (t.value.trim() === '' ? null : t.value.trim());
      fijarClave(C, kk, v); fijarClave(C, kk.split('.')[0] + '.origen', 'consultor'); actualizarProgreso(); return;
    }
    if (t.hasAttribute('data-gcrit') || t.hasAttribute('data-gnn')) {
      var cod2 = t.getAttribute('data-gcrit') || t.getAttribute('data-gnn');
      var ap = C.criterios_auditoria.aplican.filter(function (a) { return a.codigo === cod2; })[0];
      if (t.hasAttribute('data-gcrit')) {
        if (t.checked && !ap) C.criterios_auditoria.aplican.push({ codigo: cod2, no_negociable: false });
        if (!t.checked) C.criterios_auditoria.aplican = C.criterios_auditoria.aplican.filter(function (a) { return a.codigo !== cod2; });
      } else {
        if (!ap) { ap = { codigo: cod2, no_negociable: false }; C.criterios_auditoria.aplican.push(ap); }
        ap.no_negociable = t.checked;
      }
      C.criterios_auditoria.origen = 'consultor'; render(); return;
    }
    if (t.hasAttribute('data-regla')) {
      var r = C.reglas_coherencia[+t.getAttribute('data-regla')]; var rk = t.getAttribute('data-rk');
      if (t.hasAttribute('data-rcampo')) {
        var idc = t.getAttribute('data-rcampo'); var lst = (r.campos || []).filter(function (x) { return x !== idc; });
        if (t.checked) lst.push(idc); r.campos = lst; return;
      }
      r[rk] = t.value;
    }
  }
  function alClick(ev) {
    var t = ev.target;
    if (t.hasAttribute('data-usar-instr')) {
      var oi = obtener(t.getAttribute('data-ruta'));
      if (t.getAttribute('data-usar-instr') === 'anterior') oi.instruccion = oi.instruccion_anterior;
      delete oi.instruccion_anterior;
      invalidar(oi); render(); return;
    }
    if (t.hasAttribute('data-corregir-origen')) { origenAbierto[t.getAttribute('data-corregir-origen')] = true; render(); return; }
    if (t.id === 'confirmarGlobales') {
      globalesPendientes().forEach(function (k) { C[k].origen = 'validada'; });
      render(); return;
    }
    if (t.hasAttribute('data-quitar-regla')) {
      C.reglas_coherencia.splice(+t.getAttribute('data-quitar-regla'), 1); render();
    } else if (t.id === 'agregarRegla') {
      C.reglas_coherencia.push({ regla: '', validacion: '', campos: [] }); render();
    }
  }

  function bloquear(msg) {
    document.querySelectorAll('.boton, .boton-rechazo, .boton-iterar, .boton-guardar').forEach(function (b) { b.disabled = true; });
    if (msg) $('estadoAccion').textContent = msg;
  }
  function desbloquear() {
    document.querySelectorAll('.boton, .boton-rechazo, .boton-iterar, .boton-guardar').forEach(function (b) { b.disabled = false; });
    $('estadoAccion').textContent = ''; actualizarProgreso();
  }
  function confirmar(titulo, mensaje, exito) {
    $('contenido').innerHTML = '<div class="confirmacion"><div class="' + (exito ? 'tilde' : 'cruz') + '">' + (exito ? '✓' : '✕') + '</div><h2>' + titulo + '</h2><p>' + mensaje + '</p></div>';
    var pie = document.querySelector('.pie'); if (pie) pie.remove(); window.scrollTo(0, 0);
  }
  function llamar(ruta, cuerpo) {
    return fetch('https://inteligencia-xternum.app.n8n.cloud/webhook/' + ruta, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) })
      .then(function (res) { return res.json().catch(function () { return {}; }).then(function (j) { if (!res.ok || j.ok === false) throw new Error(j.mensaje || 'Error del servidor'); return j; }); });
  }
  function guardar() {
    return asegurarNombre().then(function (n) {
      if (!n) throw new Error('sin nombre');
      return llamar('guardar-contrato', { ref: D.ref, contrato: C, validado_por: n, cargado_el: D.actualizado_el || null });
    }).then(function (j) { if (j.actualizado_el) D.actualizado_el = j.actualizado_el; return j; });
  }

  // Las instrucciones validadas se escriben en el documento de Drive con el usuario de Google de quien guarda: queda en el historial de versiones.
  // El permiso se pide en una ventana propia de GitHub Pages: el editor lo sirve n8n con origen aislado, y un marco dentro de esta pagina hereda ese aislamiento (Google cierra su ventana). Una ventana nueva si escapa del aislamiento.
  var DRIVE_URL = 'https://lsd-xternum.github.io/talox-chat/revisor/drive.html?v=2';
  function actualizarDrive(plan) {
    return new Promise(function (resolver) {
      var capa = document.createElement('div');
      capa.className = 'drive-fondo';
      capa.innerHTML = '<div class="drive-caja"><div class="drive-cuerpo"><h3>Actualizar el documento de Drive</h3>' +
        '<p>Para que el documento diga lo mismo que el contrato, TaloX va a cambiar estas instrucciones con tu usuario de Google. As\u00ed tu nombre queda en el historial de versiones del documento.</p>' +
        '<ul class="drive-lista"></ul><button type="button" class="drive-ir">Actualizar con mi usuario de Google</button><p class="drive-msg"></p></div>' +
        '<div class="drive-pie"><span>Si prefieres, d\u00e9jalo para despu\u00e9s: el contrato ya qued\u00f3 guardado y te lo volver\u00e9 a ofrecer la pr\u00f3xima vez que guardes.</span><button type="button" class="mini">Ahora no</button></div></div>';
      document.body.appendChild(capa);
      var lista = capa.querySelector('.drive-lista'), ir = capa.querySelector('.drive-ir'), msg = capa.querySelector('.drive-msg');
      plan.items.forEach(function (i) {
        var li = document.createElement('li'), b = document.createElement('b'), c = document.createElement('code');
        b.textContent = i.ruta; c.textContent = i.nuevo; li.appendChild(b); li.appendChild(c); lista.appendChild(li);
      });
      var w = null, vigia = null, hecho = false;
      function aviso(t, mal) { msg.textContent = t || ''; msg.className = 'drive-msg' + (mal ? ' mal' : ''); }
      function cerrar(r) { hecho = true; clearInterval(vigia); window.removeEventListener('message', alMensaje); capa.remove(); resolver(r); }
      function alMensaje(ev) {
        if (!w || ev.source !== w) return;
        var d = ev.data || {};
        if (d.tipo === 'listo') w.postMessage({ tipo: 'plan', file_id: plan.file_id, items: plan.items }, '*');
        else if (d.tipo === 'resultado') {
          hecho = true; aviso('Registrando el cambio...');
          llamar('registrar-drive', { file_id: d.file_id, escritos: d.escritos, fallidos: d.fallidos, modified_time: d.modified_time })
            .then(function (j) { if (j.actualizado_el) D.actualizado_el = j.actualizado_el; cerrar({ escritos: d.escritos.length, fallidos: d.fallidos }); })
            .catch(function () { cerrar({ escritos: d.escritos.length, fallidos: d.fallidos, sinRegistro: true }); });
        }
      }
      window.addEventListener('message', alMensaje);
      ir.addEventListener('click', function () {
        w = window.open(DRIVE_URL, 'taloxdrive', 'width=520,height=640');
        if (!w) { aviso('El navegador bloque\u00f3 la ventana. Permite las ventanas emergentes de esta p\u00e1gina y vuelve a tocar el bot\u00f3n.', true); return; }
        ir.disabled = true; aviso('Sigue los pasos en la ventana que se abri\u00f3.');
        clearInterval(vigia);
        vigia = setInterval(function () {
          if (hecho || !w || !w.closed) return;
          clearInterval(vigia); ir.disabled = false; aviso('Se cerr\u00f3 la ventana antes de terminar. Puedes volver a intentarlo.', true);
        }, 800);
      });
      capa.querySelector('.drive-pie button').addEventListener('click', function () { try { if (w) w.close(); } catch (e) {} cerrar(null); });
    });
  }
  function textoDrive(r) {
    if (!r) return 'El documento de Drive todavía no tiene tus instrucciones.';
    if (r.fallidos && r.fallidos.length) return 'Drive: se actualizaron ' + r.escritos + ' y no pude cambiar ' + r.fallidos.join(', ') + ' (revisa que esas etiquetas sigan en el documento).';
    return 'Documento de Drive actualizado con tu usuario.';
  }
  function conDrive(j) {
    return j && j.drive_plan && j.drive_plan.hay ? actualizarDrive(j.drive_plan).then(function (r) { return { j: j, drive: textoDrive(r) }; }) : Promise.resolve({ j: j, drive: '' });
  }

  window.guardarContrato = function () {
    bloquear('Guardando contrato...');
    guardar().then(conDrive).then(function (x) {
      desbloquear();
      $('estadoAccion').textContent = (x.j.contrato_estado === 'validado' ? 'Guardado: el contrato está completo y validado.' : 'Guardado. Todavía quedan puntos por validar.') + (x.drive ? ' ' + x.drive : '');
    }).catch(function (e) { desbloquear(); if (e.message !== 'sin nombre') dlgAviso(TX.error('guardar el contrato', e.message)); });
  };
  window.enviarAprobacion = function () {
    bloquear('Guardando y aprobando la plantilla...');
    guardar().then(conDrive).then(function () { return window.AltaEntregable.guardar(quien()); })
      .then(function () { return llamar('aprobar-plantilla', { ref: D.ref, por: quien() }); })
      .then(function () { confirmar('¡Plantilla aprobada!', 'Ya está en el catálogo de TaloX: se puede ofrecer en los pedidos de sus productos.', true); })
      .catch(function (e) { desbloquear(); if (e.message !== 'sin nombre') dlgAviso(TX.error('aprobar la plantilla', e.message)); });
  };
  window.iniciarRechazo = function () {
    dlgTexto('Cuenta por qué rechazas esta plantilla y qué habría que corregir. El motivo queda registrado.', { etiqueta: 'Motivo del rechazo', si: 'Rechazar plantilla' }).then(function (m) {
      if (!m) return;
      bloquear('Registrando rechazo...');
      return llamar('rechazar-plantilla', { ref: D.ref, motivo: m })
        .then(function () { confirmar('Plantilla rechazada', 'El motivo quedó registrado para quien corrija la plantilla.', false); })
        .catch(function (e) { dlgAviso(TX.error('rechazar la plantilla', e.message)); desbloquear(); });
    });
  };
  window.solicitarReauditoria = function () {
    dlgConfirmar('TaloX va a volver a leer el documento de Drive: conserva lo que ya validaste y no cambió, y propone lo nuevo. Se pierden los cambios de esta página que no hayas guardado. ¿Continuar?', { si: 'Procesar de nuevo' }).then(function (ok) {
      if (!ok) return;
      bloquear('TaloX está leyendo el documento de nuevo (puede tardar un minuto)...');
      return llamar('reauditar-plantilla', { file_id: D.file_id })
        .then(function () { location.reload(); })
        .catch(function (e) { dlgAviso(TX.error('procesar de nuevo el documento', e.message)); desbloquear(); });
    });
  };

  document.addEventListener('change', function (ev) {
    if (ev.target.id === 'soloPendiente') document.body.classList.toggle('solo-pendiente', ev.target.checked);
  });
  document.addEventListener('change', alCambiar);
  document.addEventListener('click', alClick);
  document.addEventListener('alta-cambio', actualizarProgreso);
  var guardadoNombre = TX.nombre(); if (guardadoNombre) $('validadoPor').value = guardadoNombre;
  $('validadoPor').addEventListener('input', function () { TX.guardarNombre(this.value); });
  (function intro() {
    var cuerpo = document.querySelector('#contenido .cuerpo');
    if (!cuerpo) return;
    cuerpo.insertAdjacentHTML('afterbegin',
      '<div class="aviso-caja limpio"><h4>Cómo revisar esta plantilla</h4>' +
      '<p style="margin:0 0 8px;font-size:13.5px;">El <b>contrato</b> es la ficha que le explica a TaloX cómo completar cada campo del documento: de dónde sale la información, cómo se escribe y cómo se audita. Tu tarea es revisarlo y, si está bien, aprobar la plantilla para que TaloX pueda usarla.</p>' +
      '<ol style="margin:0;padding-left:20px;font-size:13.5px;line-height:1.6;">' +
      '<li>Mira el diagnóstico: si hay campos mal escritos, corrígelos en Google Docs y pide a TaloX que procese el documento de nuevo.</li>' +
      '<li>Completa el alta: a qué producto pertenece la plantilla, qué especialista la produce y con qué datos se ofrece.</li>' +
      '<li>Revisa los datos generales y cada campo, bloque o tabla, y márcalos como Validado.</li>' +
      '<li>Pulsa «Aprobar plantilla». Si todavía no escribiste tu nombre al pie, TaloX te lo pide.</li></ol></div>');
  })();
  render();
})();
