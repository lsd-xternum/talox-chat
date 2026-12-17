(function () {
  var D = window.__DATOS__;
  var P = D.propuesta;
  var Q = String.fromCharCode(34);
  var CATS = D.categorias || [];
  var TIPOS = D.tipos || [];
  var BASES = D.bases || [];
  function baseCodigo() { for (var i = 0; i < BASES.length; i++) { if (BASES[i].tipo === st.tipo) return BASES[i].codigo; } return ''; }
  var ESTR = window.__ESTR__ || null;
  var estructuraLista = function () { return !!(ESTR && ESTR.validada_el && (ESTR.etapas || []).length); };
  if (estructuraLista()) {
    var extra = (ESTR.parametros || []).map(function (m) { return { codigo: m.codigo, etiqueta: m.etiqueta, unidad: m.unidad, tipo: 'numero' }; });
    (D.productos || []).concat(BASES).forEach(function (pp) {
      var ex = pp.parametros_presupuesto || [];
      extra.forEach(function (e) { if (!ex.some(function (x) { return x.codigo === e.codigo; })) ex = ex.concat([e]); });
      pp.parametros_presupuesto = ex;
    });
  }
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split(Q).join('&quot;'); };
  var at = function (n, v) { return ' ' + n + '=' + Q + esc(v) + Q; };
  var ACC = [['á', 'a'], ['é', 'e'], ['í', 'i'], ['ó', 'o'], ['ú', 'u'], ['ü', 'u'], ['ñ', 'n']];
  var norm = function (s) {
    var t = String(s == null ? '' : s).toLowerCase().trim();
    ACC.forEach(function (a) { t = t.split(a[0]).join(a[1]); });
    if (t.length > 3 && t.charAt(t.length - 1) === 's') t = t.slice(0, -1);
    return t;
  };
  var num = function (v) { var n = Number(String(v == null ? '' : v).split(',').join('.')); return isFinite(n) ? n : 0; };
  var r5 = function (v) { return Math.round(v * 2) / 2; };
  var f1 = function (v) { return v ? String(Math.round(v * 10) / 10) : ''; };
  var money = function (v) { return 'UY$ ' + Math.round(v).toLocaleString('es-UY'); };
  var enviada = !!P.enviada_el;

  var REFS = {};
  (D.referencias || []).forEach(function (r) { REFS[r.producto + '|' + r.actividad + '|' + (r.unidad || '')] = r; });
  var refDe = function (producto, actividad, unidad) { return REFS[producto + '|' + actividad + '|' + (unidad || '')] || null; };

  var tipoDe = function (codigo) {
    for (var i = 0; i < TIPOS.length; i++) { if (TIPOS[i].codigo === codigo) return TIPOS[i]; }
    return null;
  };

  var nuevaOp = function () { return { nombre: '', alcance: '', params: {}, lineas: [], armada: false }; };

  // Tipo de propuesta: si la propuesta es anterior a la tipología, se deduce del producto guardado
  var tipo0 = P.tipo_propuesta || '';
  if (!tipo0 && P.producto_codigo) {
    D.productos.forEach(function (x) { if (x.codigo === P.producto_codigo) tipo0 = x.propuesta_tipo; });
    BASES.forEach(function (b) { if (b.codigo === P.producto_codigo) tipo0 = b.tipo; });
  }
  var st = { lead: P.lead_gid || '', tipo: tipo0, producto: P.producto_codigo || '', n: (P.num_opciones == null ? 1 : P.num_opciones), op: [nuevaOp(), nuevaOp(), nuevaOp()] };

  (D.opciones || []).forEach(function (o) {
    var i = o.numero - 1;
    if (i < 0 || i > 2) return;
    st.op[i] = { nombre: o.nombre || '', alcance: o.alcance || '', params: o.parametros || {}, lineas: [], armada: true };
  });
  (D.lineas || []).forEach(function (l) {
    var i = l.opcion - 1;
    if (i < 0 || i > 2) return;
    var h = {};
    Object.keys(l.horas_categorias || {}).forEach(function (k) { h[k] = Number(l.horas_categorias[k]) || 0; });
    var ref = refDe(st.producto || baseCodigo(), l.actividad, l.unidad);
    st.op[i].lineas.push({ fase: l.fase || '', actividad: l.actividad || '', unidad: l.unidad || '', cantidad: l.cantidad == null ? '' : Number(l.cantidad), h: h, ref: ref, auto: false });
  });

  // Producto que sostiene el presupuesto: la propuesta específica (simple, compleja) o el producto base del tipo (ajuste, genérica)
  var prod = function () {
    var t = tipoDe(st.tipo);
    if (!t) return null;
    var i;
    if (t.requiere_especifica) {
      for (i = 0; i < D.productos.length; i++) { if (D.productos[i].codigo === st.producto && D.productos[i].propuesta_tipo === st.tipo) return D.productos[i]; }
      return null;
    }
    for (i = 0; i < BASES.length; i++) {
      if (BASES[i].tipo === st.tipo) return { codigo: BASES[i].codigo, nombre: t.nombre, propuesta_tipo: t.codigo, modo_presupuesto: BASES[i].modo_presupuesto, parametros_presupuesto: BASES[i].parametros_presupuesto, base: true };
    }
    return null;
  };
  var refsDe = function (codigo) {
    return (D.referencias || []).filter(function (r) { return r.producto === codigo; });
  };

  var cantParam = function (unidad, params) {
    var p = prod(); if (!p) return null;
    var ps = p.parametros_presupuesto || [];
    for (var i = 0; i < ps.length; i++) {
      if (ps[i].tipo === 'numero' && norm(ps[i].unidad) === norm(unidad)) {
        var v = num(params[ps[i].codigo]);
        if (v > 0) return v;
      }
    }
    return null;
  };

  var horasDeRef = function (ref, cant) {
    var h = {};
    CATS.forEach(function (c) {
      var u = Number((ref.categorias || {})[c.codigo]) || 0;
      var v = r5(u * cant);
      if (v > 0) h[c.codigo] = v;
    });
    return h;
  };

  var lineaDeRef = function (ref, o) {
    var q = cantParam(ref.unidad, o.params);
    var cant = q != null ? q : (Number(ref.cantidad) || 1);
    return { fase: ref.fase || '', actividad: ref.actividad, unidad: ref.unidad || '', cantidad: cant, h: horasDeRef(ref, cant), ref: ref, auto: true };
  };

  var recalcular = function (l, o) {
    if (!l.ref || !l.auto) return;
    var q = cantParam(l.ref.unidad, o.params);
    if (q != null) l.cantidad = q;
    l.h = horasDeRef(l.ref, num(l.cantidad));
  };

  var sugerir = function (i) {
    var o = st.op[i]; var p = prod();
    o.lineas = []; o.armada = true;
    if (!p || p.modo_presupuesto === 'libre') return;
    refsDe(p.codigo).forEach(function (r) { o.lineas.push(lineaDeRef(r, o)); });
  };

  var totales = function (i) {
    var o = st.op[i]; var th = {}; var tot = 0; var monto = 0;
    CATS.forEach(function (c) { th[c.codigo] = 0; });
    o.lineas.forEach(function (l) {
      CATS.forEach(function (c) { var v = num(l.h[c.codigo]); th[c.codigo] += v; tot += v; monto += v * (Number(c.valor_hora) || 0); });
    });
    return { th: th, tot: tot, monto: monto };
  };
  var totLinea = function (l) { var t = 0; CATS.forEach(function (c) { t += num(l.h[c.codigo]); }); return t; };

  var pintarTotales = function (i) {
    var t = totales(i);
    CATS.forEach(function (c) { var e = $('t-' + i + '-' + c.codigo); if (e) e.textContent = f1(t.th[c.codigo]) || '0'; });
    var a = $('t-' + i + '-tot'); if (a) a.textContent = f1(t.tot) || '0';
    var b = $('t-' + i + '-monto'); if (b) b.textContent = money(t.monto);
    st.op[i].lineas.forEach(function (l, j) { var e = $('lt-' + i + '-' + j); if (e) e.textContent = f1(totLinea(l)) || '0'; });
  };
  var subGrupo = function (o, g) {
    var th = {}; var tot = 0; var monto = 0;
    CATS.forEach(function (c) { th[c.codigo] = 0; });
    g.js.forEach(function (j) {
      var l = o.lineas[j]; if (!l) return;
      CATS.forEach(function (c) { var v = num(l.h[c.codigo]); th[c.codigo] += v; tot += v; monto += v * (Number(c.valor_hora) || 0); });
    });
    return { th: th, tot: tot, monto: monto };
  };
  pintarTotales = function (i) {
    var t = totales(i); var o = st.op[i];
    CATS.forEach(function (c) { var e = $('t-' + i + '-' + c.codigo); if (e) e.textContent = f1(t.th[c.codigo]) || '0'; });
    var a = $('t-' + i + '-tot'); if (a) a.textContent = f1(t.tot) || '0';
    var b = $('t-' + i + '-monto'); if (b) b.textContent = money(t.monto);
    o.lineas.forEach(function (l, j) { var e = $('lt-' + i + '-' + j); if (e) e.textContent = f1(totLinea(l)) || '0'; });
    (o.grp || []).forEach(function (g, gi) {
      var s = subGrupo(o, g);
      CATS.forEach(function (c) { var e = $('sh-' + i + '-' + gi + '-' + c.codigo); if (e) e.textContent = f1(s.th[c.codigo]) || '0'; });
      var u = $('sh-' + i + '-' + gi + '-tot'); if (u) u.textContent = f1(s.tot) || '0';
      var m = $('sm-' + i + '-' + gi); if (m) m.textContent = money(s.monto);
    });
  };
  var pintarLinea = function (i, j) {
    var l = st.op[i].lineas[j];
    var c = document.querySelector('[data-o=' + Q + i + Q + '][data-j=' + Q + j + Q + '][data-k=' + Q + 'cantidad' + Q + ']');
    if (c) c.value = l.cantidad === '' ? '' : l.cantidad;
    CATS.forEach(function (cat) {
      var e = document.querySelector('[data-o=' + Q + i + Q + '][data-j=' + Q + j + Q + '][data-c=' + Q + cat.codigo + Q + ']');
      if (e) e.value = f1(num(l.h[cat.codigo]));
    });
  };

  var infoBase = function (l) {
    if (!l.ref && l.est) return '<div class=' + Q + 'base' + Q + '>Estimación de TaloX (' + (l.est.fuente === 'referencia' ? 'a partir de la base' : 'mejores prácticas') + '): ' + esc(l.est.nota || '') + '</div>';
    if (!l.ref) return '<div class=' + Q + 'base sinref' + Q + '>Sin referencia en la base: estimá las horas.</div>';
    var r = l.ref;
    return '<div class=' + Q + 'base' + Q + '>Base: ' + r.casos + (r.casos === 1 ? ' caso' : ' casos') + ' · ' + f1(Number(r.hpu)) + ' h por ' + esc(r.unidad || 'unidad') + (r.casos > 1 ? ' (rango ' + f1(Number(r.hpu_p25)) + ' a ' + f1(Number(r.hpu_p75)) + ')' : '') + '</div>';
  };

  var tablaOpcion = function (i) {
    var o = st.op[i];
    var h = '<div class=' + Q + 'scroll' + Q + '><table class=tabla><thead><tr><th>Actividad</th><th>Unidad</th><th>Cant.</th>';
    CATS.forEach(function (c) { h += '<th>' + esc(c.nombre) + '</th>'; });
    h += '<th>Total h</th><th></th></tr></thead><tbody>';
    o.lineas.forEach(function (l, j) {
      h += '<tr><td class=act><textarea rows=3' + at('data-o', i) + at('data-j', j) + at('data-k', 'actividad') + at('placeholder', 'Actividad') + '>' + esc(l.actividad) + '</textarea>' + infoBase(l) + '</td>';
      h += '<td class=uni><input type=text' + at('data-o', i) + at('data-j', j) + at('data-k', 'unidad') + at('value', l.unidad) + '></td>';
      h += '<td class=can><input type=number step=any' + at('data-o', i) + at('data-j', j) + at('data-k', 'cantidad') + at('value', l.cantidad) + '></td>';
      CATS.forEach(function (c) {
        h += '<td><input type=number step=any min=0' + at('data-o', i) + at('data-j', j) + at('data-c', c.codigo) + at('value', f1(num(l.h[c.codigo]))) + '></td>';
      });
      h += '<td class=tl id=' + Q + 'lt-' + i + '-' + j + Q + '>' + (f1(totLinea(l)) || '0') + '</td>';
      h += '<td><button type=button class=x data-act=quitar' + at('data-o', i) + at('data-j', j) + '>×</button></td></tr>';
    });
    var t = totales(i);
    h += '<tr class=tot><td colspan=3>Total de la opción</td>';
    CATS.forEach(function (c) { h += '<td id=' + Q + 't-' + i + '-' + c.codigo + Q + '>' + (f1(t.th[c.codigo]) || '0') + '</td>'; });
    h += '<td class=tl id=' + Q + 't-' + i + '-tot' + Q + '>' + (f1(t.tot) || '0') + '</td><td></td></tr>';
    h += '<tr class=tot><td colspan=' + (3 + CATS.length) + '>Monto a tarifa vigente</td><td class=tl colspan=2 id=' + Q + 't-' + i + '-monto' + Q + '>' + money(t.monto) + '</td></tr>';
    h += '</tbody></table></div>';
    return h;
  };

  tablaOpcion = function (i) {
    var o = st.op[i];
    var ncol = 3 + CATS.length + 2;
    var E = window.__ESTR__ || {};
    var grp = [];
    o.lineas.forEach(function (l, j) {
      var f = String(l.fase || '').trim();
      var g = grp.length ? grp[grp.length - 1] : null;
      if (!g || g.fase !== f) { g = { fase: f, js: [] }; grp.push(g); }
      g.js.push(j);
    });
    o.grp = grp;
    var h = '<div class=' + Q + 'scroll' + Q + '><table class=tabla><thead><tr><th>Actividad</th><th>Unidad</th><th>Cant.</th>';
    CATS.forEach(function (c) { h += '<th>' + esc(c.nombre) + '</th>'; });
    h += '<th>Total h</th><th></th></tr></thead><tbody>';
    grp.forEach(function (g, gi) {
      var et = null;
      (E.etapas || []).forEach(function (x) { if (String(x.nombre || '').trim() === g.fase) et = x; });
      h += '<tr class=cap><td colspan=' + ncol + '><button type=button class=secb data-act=agregarcap' + at('data-o', i) + at('data-g', gi) + '>+ Actividad</button><strong>' + (g.fase ? 'Capítulo ' + (gi + 1) + ': ' + esc(g.fase) : 'Actividades sin capítulo') + '</strong>';
      if (et && et.plazo) h += ' <span class=cdet>· ' + esc(et.plazo) + '</span>';
      if (et && et.opcional) h += ' <span class=cdet>· Opcional para el cliente (se presupuesta aparte)</span>';
      if (et && (et.entregables || []).length) h += '<div class=cdet>Entregables: ' + et.entregables.map(function (x) { return esc(x); }).join(' · ') + '</div>';
      h += '</td></tr>';
      h += '<tr class=hdr><th>Actividad</th><th>Unidad</th><th>Cant.</th>' + CATS.map(function (c) { return '<th>' + esc(c.nombre) + '</th>'; }).join('') + '<th>Total h</th><th></th></tr>';
      g.js.forEach(function (j) {
        var l = o.lineas[j];
        h += '<tr><td class=act><textarea rows=3' + at('data-o', i) + at('data-j', j) + at('data-k', 'actividad') + at('placeholder', 'Actividad') + '>' + esc(l.actividad) + '</textarea>' + infoBase(l) + '</td>';
        h += '<td class=uni><input type=text' + at('data-o', i) + at('data-j', j) + at('data-k', 'unidad') + at('value', l.unidad) + '></td>';
        h += '<td class=can><input type=number step=any' + at('data-o', i) + at('data-j', j) + at('data-k', 'cantidad') + at('value', l.cantidad) + '></td>';
        CATS.forEach(function (c) {
          h += '<td><input type=number step=any min=0' + at('data-o', i) + at('data-j', j) + at('data-c', c.codigo) + at('value', f1(num(l.h[c.codigo]))) + '></td>';
        });
        h += '<td class=tl id=' + Q + 'lt-' + i + '-' + j + Q + '>' + (f1(totLinea(l)) || '0') + '</td>';
        h += '<td><button type=button class=x data-act=quitar' + at('data-o', i) + at('data-j', j) + '>×</button></td></tr>';
      });
      var s = subGrupo(o, g);
      h += '<tr class=sub><td colspan=3>Subtotal del capítulo (horas)</td>';
      CATS.forEach(function (c) { h += '<td id=' + Q + 'sh-' + i + '-' + gi + '-' + c.codigo + Q + '>' + (f1(s.th[c.codigo]) || '0') + '</td>'; });
      h += '<td class=tl id=' + Q + 'sh-' + i + '-' + gi + '-tot' + Q + '>' + (f1(s.tot) || '0') + '</td><td></td></tr>';
      h += '<tr class=sub2><td colspan=' + (3 + CATS.length) + '>Monto del capítulo</td><td class=tl colspan=2 id=' + Q + 'sm-' + i + '-' + gi + Q + '>' + money(s.monto) + '</td></tr>';
    });
    var t = totales(i);
    h += '<tr class=tot><td colspan=3>Total de la opción</td>';
    CATS.forEach(function (c) { h += '<td id=' + Q + 't-' + i + '-' + c.codigo + Q + '>' + (f1(t.th[c.codigo]) || '0') + '</td>'; });
    h += '<td class=tl id=' + Q + 't-' + i + '-tot' + Q + '>' + (f1(t.tot) || '0') + '</td><td></td></tr>';
    h += '<tr class=tot><td colspan=' + (3 + CATS.length) + '>Monto total a tarifa vigente</td><td class=tl colspan=2 id=' + Q + 't-' + i + '-monto' + Q + '>' + money(t.monto) + '</td></tr>';
    h += '</tbody></table></div>';
    return h;
  };

  var barraBase = function (i) {
    var p = prod();
    var propias = refsDe(p.codigo);
    var otras = (D.referencias || []).filter(function (r) { return r.producto !== p.codigo; });
    var idx = function (r) { return (D.referencias || []).indexOf(r); };
    var h = '<div class=bar>' + (estructuraLista() ? '' : '<button type=button class=secb data-act=agregar' + at('data-o', i) + '>+ Actividad en blanco</button>');
    if (propias.length || otras.length) {
      h += '<select data-act=desdebase' + at('data-o', i) + '><option value=' + Q + Q + '>+ Agregar desde la base…</option>';
      if (propias.length) {
        h += '<optgroup label=' + Q + (p.base ? 'De propuestas de este tipo' : 'De esta propuesta específica') + Q + '>';
        propias.forEach(function (r) { h += '<option' + at('value', idx(r)) + '>' + esc(r.actividad.slice(0, 90)) + '</option>'; });
        h += '</optgroup>';
      }
      if (otras.length) {
        h += '<optgroup label=' + Q + 'De otras propuestas' + Q + '>';
        otras.forEach(function (r) { h += '<option' + at('value', idx(r)) + '>' + esc(r.actividad.slice(0, 90)) + '</option>'; });
        h += '</optgroup>';
      }
      h += '</select>';
    }
    if (p.modo_presupuesto !== 'libre' && !estructuraLista()) h += '<button type=button class=secb data-act=resugerir' + at('data-o', i) + '>Rehacer desde la base</button>';
    var oc = st.op[i].ocupada ? ' disabled' : '';
    if (!estructuraLista()) h += '<button type=button class=secb data-act=alcance' + at('data-o', i) + oc + '>Proponer alcance desde el lead</button>';
    h += '' + (estructuraLista() ? '<button type=button class=secb data-act=deltrabajo' + at('data-o', i) + oc + '>Volver a traer las actividades del trabajo validado</button>' : '') + '<button type=button class=secb data-act=estimar' + at('data-o', i) + oc + '>Estimar horas con TaloX</button>';
    return h + '</div>';
  };

  var renderDetalle = function () {
    var l = null;
    D.leads.forEach(function (x) { if (x.gid === st.lead) l = x; });
    if (!l) { $('detalle').innerHTML = ''; return; }
    var h = '<div class=det><strong>' + esc(l.nombre) + '</strong>' + (l.url ? ' <a' + at('href', l.url) + ' target=_blank>Abrir en Asana ↗</a>' : '') + '\n\n' + esc(l.descripcion || 'Sin descripción.');
    var cs = (l.comentarios || []).slice(-8);
    cs.forEach(function (c) { h += '<div class=c><em>' + esc((c.fecha || '').slice(0, 10)) + ' · ' + esc(c.autor || '') + '</em>\n' + esc(String(c.texto || '').slice(0, 700)) + '</div>'; });
    $('detalle').innerHTML = h + '</div>';
  };

  var renderLeads = function () {
    var h = '';
    if (!D.leads.length) {
      h = '<p class=ayuda>Este cliente no tiene leads abiertos en Asana. TaloX arma la propuesta a partir del lead y del llamado: creá el lead en Asana, esperá a que se sincronice y volvé a abrir esta pantalla.</p>';
    } else {
      D.leads.forEach(function (l) {
        h += '<label class=op><input type=radio name=lead' + at('value', l.gid) + (st.lead === l.gid ? ' checked' : '') + '> <strong>' + esc(l.nombre) + '</strong><span class=meta>' + esc(l.seccion || '') + (l.estado_lead ? ' · ' + esc(l.estado_lead) : '') + (l.valor_esperado ? ' · valor esperado ' + esc(l.valor_esperado) : '') + '</span></label>';
      });
    }
    $('leads').innerHTML = h;
    renderDetalle();
  };

  var SUG = D.tipo_sugerido || null;
  var renderTipo = function () {
    var h = '';
    var sugT = SUG ? tipoDe(SUG.codigo) : null;
    if (sugT) h += '<div class=okb>TaloX sugiere el tipo <strong>' + esc(sugT.nombre) + '</strong>. ' + esc(SUG.motivo || '') + ' Podés elegir otro.</div>';
    TIPOS.forEach(function (t) {
      h += '<label class=op><input type=radio name=tipo' + at('value', t.codigo) + (st.tipo === t.codigo ? ' checked' : '') + '> <strong>' + esc(t.nombre) + '</strong>' + (sugT && sugT.codigo === t.codigo ? ' <span class=meta style=' + Q + 'display:inline;color:#2F6B4F;font-weight:700' + Q + '>· sugerido por TaloX</span>' : '') + '<span class=meta>' + esc(t.descripcion) + '</span></label>';
    });
    $('tipos').innerHTML = h;
    var t = tipoDe(st.tipo);
    var s = '';
    if (t && t.requiere_especifica) {
      s = '<p class=ayuda>Elegí la propuesta específica de tipo ' + esc(t.nombre.toLowerCase()) + '.</p><select id=producto><option value=' + Q + Q + '>Elegí la propuesta específica…</option>';
      D.productos.forEach(function (p) {
        if (p.propuesta_tipo === st.tipo) s += '<option' + at('value', p.codigo) + (p.codigo === st.producto ? ' selected' : '') + '>' + esc(p.nombre) + '</option>';
      });
      s += '</select>';
    }
    var AJ = D.bases_ajuste || [];
    var base = (D.propuesta && D.propuesta.propuesta_base_id) || P.propuesta_base_id || '';
    if (base) {
      var bt = ''; AJ.forEach(function (b) { if (b.id === base) bt = b.titulo || ''; });
      s += '<div class=okb>Esta propuesta es un <strong>ajuste</strong> de una propuesta ya enviada' + (bt ? ': ' + esc(bt) : '') + '. El documento nuevo lleva “ajustada” en el nombre.</div>';
    } else if (AJ.length) {
      s += '<p class=ayuda>¿Es un ajuste de una propuesta ya enviada a este lead? Si lo es, TaloX parte de su tipo, presupuesto, trabajo a realizar y antecedentes, y el documento nuevo lleva “ajustada” en el nombre.</p>';
      s += '<label class=op><input type=radio name=ajuste value=' + Q + Q + ' checked> No, es una propuesta nueva</label>';
      AJ.forEach(function (b) {
        s += '<label class=op><input type=radio name=ajuste' + at('value', b.id) + '> <strong>Sí, ajusto: ' + esc(b.titulo || 'propuesta') + '</strong><span class=meta>' + esc(String(b.fecha || '').slice(0, 10)) + '</span></label>';
      });
    }
    $('especifica').innerHTML = s;
  };

  var renderN = function () {
    var h = '';
    for (var i = 0; i <= 3; i++) { h += '<label><input type=radio name=nop' + at('value', i) + (st.n === i ? ' checked' : '') + '> ' + i + '</label>'; }
    $('nop').innerHTML = h;
  };

  var alcanceDeTrabajo = function () {
    var E = window.__ESTR__ || {}; var NLL = String.fromCharCode(10);
    var et = E.etapas || [];
    var L = ['El trabajo se organiza en ' + et.length + ' etapas:'];
    et.forEach(function (e) {
      var ents = (e.entregables || []).map(function (x) { return String(x).replace(/[.]+$/, ''); }).join(', ');
      L.push('\u2022 ' + e.nombre + (e.plazo ? ' (' + e.plazo + ')' : '') + (ents ? ': ' + ents + '.' : '.'));
    });
    return L.join(NLL);
  };
  var renderOpciones = function () {
    var p = prod();
    if (!p) { $('opciones').innerHTML = '<p class=ayuda>Elegí primero el tipo de propuesta' + (tipoDe(st.tipo) && tipoDe(st.tipo).requiere_especifica ? ' y la propuesta específica' : '') + '.</p>'; return; }
    var refs = refsDe(p.codigo);
    var h = '';
    if (st.n === 0) h += '<p class=aviso>Sin precio: propuesta de validación de entendimiento y alcance.</p>';
    for (var i = 0; i < st.n; i++) {
      var o = st.op[i];
      if (estructuraLista() && !P.presupuesto_validado_el && String(o.alcance || '').indexOf('El trabajo se organiza en') !== 0) o.alcance = alcanceDeTrabajo();
      if ((!o.armada || !o.lineas.length) && estructuraLista()) desdeTrabajo(i); else if (!o.armada && p.modo_presupuesto !== 'libre') sugerir(i);
      h += '<div class=opcion><h3>Opción ' + (i + 1) + '</h3>';
      h += '<input type=text' + at('data-o', i) + at('data-k', 'nombre') + at('placeholder', 'Nombre (ej. Básica, Ampliada)') + at('value', o.nombre) + '>';
      h += '<label class=etq>Descripción de la opción <span class=pex>Es el texto que aparece en la propuesta bajo el nombre de esta opción. Se arma con las etapas y entregables del trabajo validado; podés editarla.</span></label>';
      h += '<textarea rows=7' + at('data-o', i) + at('data-k', 'alcance') + at('placeholder', 'Descripción de esta opción') + '>' + esc(o.alcance) + '</textarea>';
      if (p.modo_presupuesto !== 'libre' || estructuraLista()) {
        var ps = p.parametros_presupuesto || [];
        if (!ps.length) h += '<p class=ayuda>Esta propuesta no tiene parámetros definidos.</p>';
        if (ps.length && estructuraLista()) h += '<p class=ayuda><strong>Medidas que hacen variar las horas.</strong> Cada medida es un número (por ejemplo, cuántos cargos se analizan). Las actividades de la tabla que se miden en esa unidad multiplican sus horas por ese número. Si no lo conocés todavía, dejalo vacío: se usa 1 y queda como dato a confirmar con el cliente. Al completarlo, las horas se recalculan.</p>';
        ps.forEach(function (q) {
          var nAct = 0; o.lineas.forEach(function (l) { if (norm(l.unidad) === norm(q.unidad) && norm(l.unidad) !== 'actividad') nAct++; });
          var vac = o.params[q.codigo] == null || o.params[q.codigo] === '';
          var med = null; ((window.__ESTR__ || {}).parametros || []).forEach(function (m) { if (m.codigo === q.codigo) med = m; });
          h += '<label class=par>' + esc(q.etiqueta) + (q.unidad && q.tipo === 'numero' ? ' (se mide en: ' + esc(q.unidad) + ')' : '') + '<input ' + (q.tipo === 'numero' ? 'type=number step=any min=0 ' : 'type=text ') + at('data-o', i) + at('data-p', q.codigo) + at('value', vac ? '' : o.params[q.codigo]) + '><span class=pex>' + (q.tipo === 'numero' ? (nAct ? 'Afecta a ' + nAct + (nAct === 1 ? ' actividad' : ' actividades') + ' de la tabla.' : 'No afecta a ninguna actividad de la tabla.') + (vac && med && med.a_confirmar ? ' Dato a confirmar con el cliente; mientras tanto se usa 1.' : '') : '') + '</span></label>';
        });
      }
      if (!refs.length) {
        h += '<p class=aviso>Esta propuesta no tiene horas de referencia en la base. Con el trabajo a realizar validado, TaloX estima las horas de cada actividad (a partir de la base si hay equivalentes y, si no, con mejores prácticas) y las ajustás vos; si cambiás una medida, las horas de las actividades que se miden por ella se recalculan. Al validar el presupuesto quedan como referencia para la próxima.</p>';
      } else if (p.modo_presupuesto !== 'libre') {
        h += '<p class=ayuda>Actividades y horas sugeridas desde la base (' + refs.length + ' actividades). Ajustá lo que haga falta; si cambiás un parámetro, las cantidades y horas sugeridas se recalculan.</p>';
      } else {
        h += '<p class=ayuda>Armá las actividades de esta opción. Podés traer actividades de la base y ajustar sus horas.</p>';
      }
      if (o.ocupada) { if (!o.t0) o.t0 = Date.now(); } else { o.t0 = null; }
      if (o.msg) h += o.ocupada ? '<div class=pens><span class=spin></span><span>' + esc(o.msg) + '</span><span class=tmr' + at('data-t0', o.t0) + '></span></div>' : '<div class=resmsg>' + esc(o.msg) + '</div>';
      h += (!estructuraLista() && !refs.length) ? '<p class=aviso>El presupuesto se arma una vez validado el trabajo a realizar.</p>' : barraBase(i) + tablaOpcion(i);
      if (o.supuestos && o.supuestos.length) h += '<p class=ayuda><strong>Supuestos y exclusiones que propone TaloX:</strong> ' + o.supuestos.map(function (s) { return esc(s); }).join(' · ') + '</p>';
      h += '</div>';
    }
    $('opciones').innerHTML = h;
  };

  var renderBadge = function () {
    var e = $('badge');
    if (P.presupuesto_validado_el) {
      e.innerHTML = '<div class=okb>Presupuesto validado por ' + esc(P.presupuesto_validado_por || '') + ' el ' + esc(String(P.presupuesto_validado_el).slice(0, 10)) + '. Si lo modificás, hay que validarlo de nuevo.</div>';
    } else { e.innerHTML = ''; }
  };

  var reiniciarOpciones = function () {
    st.op.forEach(function (o) { o.lineas = []; o.params = {}; o.armada = false; });
  };

  document.addEventListener('input', function (e) {
    var t = e.target; var d = t.dataset;
    if (d.o === undefined) return;
    var i = +d.o; var o = st.op[i];
    if (window.__PRES_INPUT__ && window.__PRES_INPUT__(i, d, t)) return;
    if (d.p !== undefined) {
      o.params[d.p] = t.value;
      o.lineas.forEach(function (l, j) { if (l.ref && l.auto) { recalcular(l, o); pintarLinea(i, j); } });
      escalarPorParametro(i, d.p);
      pintarTotales(i);
    } else if (d.j !== undefined) {
      var j = +d.j; var l = o.lineas[j];
      if (d.c !== undefined) { l.h[d.c] = num(t.value); l.auto = false; l.hu = null; pintarTotales(i); }
      else if (d.k === 'cantidad') {
        l.cantidad = t.value === '' ? '' : num(t.value);
        if (l.ref && l.auto) { l.h = horasDeRef(l.ref, num(l.cantidad)); pintarLinea(i, j); }
        pintarTotales(i);
      } else { l[d.k] = t.value; }
    } else { o[d.k] = t.value; }
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.name === 'lead') { st.lead = t.value; renderDetalle(); }
    else if (t.name === 'nop') { st.n = +t.value; renderOpciones(); }
    else if (t.name === 'ajuste') {
      if (t.value === '') return;
      if (!window.confirm('Esto reemplaza el tipo, el presupuesto, el trabajo a realizar y los antecedentes de esta propuesta por los de la ya enviada, para que los ajustes. ¿Seguimos?')) { renderTipo(); return; }
      var m = $('estado'); m.className = 'msg'; m.textContent = 'Copiando la propuesta enviada…';
      post('/com-propuesta-confirmar', { propuesta_id: P.id, ajustar_de: t.value }).then(function (r) {
        if (!(r && r.ok)) { m.className = 'msg err'; m.textContent = (r && r.error) || 'No se pudo copiar la propuesta.'; renderTipo(); return; }
        window.location.reload();
      }).catch(function () { m.className = 'msg err'; m.textContent = 'No se pudo conectar con TaloX.'; renderTipo(); });
    }
    else if (t.name === 'tipo') {
      st.tipo = t.value; st.producto = '';
      reiniciarOpciones(); renderTipo(); renderOpciones();
    } else if (t.id === 'sbase') {
      st.base = t.value; st.baseSug = ''; renderBase();
    } else if (t.id === 'producto') {
      st.producto = t.value;
      reiniciarOpciones();
      renderOpciones();
    } else if (t.dataset && t.dataset.act === 'desdebase' && t.value !== '') {
      var i = +t.dataset.o; var r = D.referencias[+t.value];
      var l = lineaDeRef(r, st.op[i]);
      var propia = prod() && r.producto === prod().codigo;
      if (!propia) l.ref = r;
      st.op[i].lineas.push(l); st.op[i].armada = true;
      renderOpciones();
    }
  });
  document.addEventListener('click', function (e) {
    var t = e.target; var a = t.dataset && t.dataset.act;
    if (!a || t.tagName === 'SELECT') return;
    if (a === 'agregarcap') {
      var oc2 = st.op[+t.dataset.o]; var g2 = (oc2.grp || [])[+t.dataset.g];
      if (g2) { var ult = g2.js[g2.js.length - 1]; oc2.lineas.splice(ult + 1, 0, { fase: g2.fase, actividad: '', unidad: 'actividad', cantidad: 1, h: {}, ref: null, auto: false, est: null }); oc2.armada = true; renderOpciones(); }
    } else if (a === 'agregar') { st.op[+t.dataset.o].lineas.push({ fase: '', actividad: '', unidad: '', cantidad: 1, h: {}, ref: null, auto: false }); st.op[+t.dataset.o].armada = true; renderOpciones(); }
    else if (a === 'quitar') { st.op[+t.dataset.o].lineas.splice(+t.dataset.j, 1); renderOpciones(); }
    else if (a === 'resugerir') { sugerir(+t.dataset.o); renderOpciones(); }
    else if (a === 'alcance') proponerAlcance(+t.dataset.o, false);
    else if (a === 'deltrabajo') {
      var oo = st.op[+t.dataset.o]; var conH = false;
      oo.lineas.forEach(function (l) { if (totLinea(l) > 0) conH = true; });
      if (conH && !window.confirm('Esto reemplaza las actividades y las horas cargadas de esta opción. ¿Seguimos?')) return;
      desdeTrabajo(+t.dataset.o); renderOpciones();
    } else if (a === 'irtrabajo') irTrabajo();
    else if (a === 'estimar') proponer(+t.dataset.o, 'horas');
    else if (a === 'confirmar') guardar(false);
    else if (a === 'validar') guardar(true);
  });

  // Servicio base: la metodologia de XTERNUM con la que se arma el trabajo (lo elige el consultor; TaloX sugiere por el lead).
  var BASE = window.__BASE__ || { servicios: [], actual: '', sugerido: '' };
  st.baseSug = (!BASE.actual && BASE.sugerido) ? BASE.sugerido : '';
  st.base = BASE.actual || st.baseSug || '';
  var renderBase = function () {
    var c = $('base');
    if (!c) { c = document.createElement('div'); c.id = 'base'; var e = $('especifica'); if (!e) return; e.parentNode.appendChild(c); }
    var h = '<label class=etq>Servicio base de XTERNUM<span class=pex>Es la metodología con la que TaloX arma las etapas del trabajo. Elegí el servicio o «A medida» si no corresponde ninguno.</span></label><select id=sbase><option value=' + Q + Q + '>Elegí el servicio base…</option><option value=a_medida' + (st.base === 'a_medida' ? ' selected' : '') + '>A medida (sin servicio base)</option>';
    (BASE.servicios || []).forEach(function (s) { h += '<option' + at('value', s.codigo) + (st.base === s.codigo ? ' selected' : '') + '>' + esc(s.nombre) + '</option>'; });
    h += '</select>';
    if (st.baseSug && st.base === st.baseSug) h += '<p class=ayuda>TaloX lo sugiere porque el lead habla de este servicio. Confirmalo o elegí otro.</p>';
    c.innerHTML = h;
  };
  var faltaBase = function () { return !st.base && !estructuraLista() && !P.presupuesto_validado_el; };

  var armarBody = function () {
    var por = $('por').value.trim(); var ops = [];
    for (var i = 0; i < st.n; i++) {
      var o = st.op[i]; var ls = [];
      if (estructuraLista() && baseVal) derivar(i);
      o.lineas.forEach(function (l) {
        if (String(l.actividad || '').trim() === '') return;
        var hc = {};
        CATS.forEach(function (c) { var v = num(l.h[c.codigo]); if (v > 0) hc[c.codigo] = v; });
        ls.push({ fase: l.fase || '', actividad: l.actividad.trim(), unidad: l.unidad || '', cantidad: l.cantidad === '' ? null : num(l.cantidad), horas_categorias: hc });
      });
      var opb = { numero: i + 1, nombre: o.nombre, alcance: o.alcance, parametros: (estructuraLista() ? paramsGuardar(i) : o.params) }; if (estructuraLista() || P.presupuesto_validado_el) opb.lineas = ls; ops.push(opb);
    }
    return { propuesta_id: P.id, lead_gid: st.lead || null, tipo_propuesta: st.tipo, producto_codigo: st.producto, num_opciones: st.n, incluye_dedicacion: $('dedicacion').checked, antecedentes: (window.__ANT__ ? window.__ANT__.body() : undefined), foco_antecedentes: $('foco').value, servicio_base: st.base || '', opciones: ops, aprobador: $('aprobador').value.trim(), por: por };
  };

  // El paso siguiente lo decide Supabase (propuesta_com_paso): si falla, queda el enlace al trabajo a realizar.
  var siguientePaso = function (el) {
    fetch(D.webhook + '/com-propuesta-paso?propuesta_id=' + encodeURIComponent(P.id)).then(function (r) { return r.json(); }).then(function (j) {
      var s = j && j.siguiente;
      if (!s || !s.url || s.codigo === 'encuadre') return;
      var a = document.createElement('a'); a.href = s.url; a.textContent = 'Siguiente: ' + String(s.nombre || '').toLowerCase() + ' →';
      el.textContent = 'Encuadre guardado. '; el.appendChild(a);
    }).catch(function () {});
  };
  var post = function (ruta, body) {
    return fetch(D.webhook + ruta, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { return r.json(); });
  };

  var proponerAlcance = function (i, auto) {
    var o = st.op[i];
    if (!(st.producto || baseCodigo())) { if (!auto) { o.msg = 'Elegí primero el tipo de propuesta.'; renderOpciones(); } return; }
    var act = String(o.alcance || '').trim();
    if (!auto && act !== '' && act.indexOf('Contempla todos') !== 0 && !o.alcAuto && !window.confirm('Esto reemplaza el alcance escrito de esta opción. ¿Seguimos?')) return;
    o.msg = 'TaloX está armando el alcance a partir del lead… Puede tardar un minuto; no cierres la página.';
    o.ocupada = true; renderOpciones();
    post('/com-propuesta-proponer', { propuesta_id: P.id, lead_gid: st.lead || '', paso: 'alcance', opcion: { numero: i + 1, nombre: o.nombre, alcance: o.alcance, params: o.params }, lineas: [], inclusion: (estructuraLista() ? inclusionDe(i) : undefined) }).then(function (r) {
      o.ocupada = false;
      if (!r || !r.ok) { o.msg = 'No se pudo armar el alcance: ' + ((r && r.error) || 'sin respuesta') + ' Podés escribirlo vos o probar de nuevo.'; renderOpciones(); return; }
      o.alcance = r.alcance; o.alcAuto = false;
      o.msg = estructuraLista() ? 'TaloX redactó el resumen a partir de los bloques y las medidas de esta opción. Revisalo y editalo si hace falta.' : 'TaloX armó este alcance a partir del lead, con los entregables y las cantidades que figuran en el pedido. Revisalo y editalo si hace falta; las actividades se proponen a partir de él.';
      renderOpciones();
    }).catch(function () { o.ocupada = false; o.msg = 'No se pudo conectar con TaloX. Podés escribir el alcance vos o probar de nuevo.'; renderOpciones(); });
  };
  var proponer = function (i, paso, cb) {
    var o = st.op[i];
    if (!(st.producto || baseCodigo())) { o.msg = 'Elegí primero el tipo de propuesta.'; renderOpciones(); return; }
    var ls = []; var idx = [];
    o.lineas.forEach(function (l, k) {
      if (String(l.actividad || '').trim() === '') return;
      ls.push({ fase: l.fase || '', actividad: String(l.actividad).trim(), unidad: l.unidad || 'actividad', cantidad: l.cantidad === '' ? 1 : num(l.cantidad) });
      idx.push(k);
    });
    if (paso === 'horas' && !ls.length) { o.msg = 'Primero cargá o proponé las actividades.'; renderOpciones(); return; }
    if (paso === 'actividades') {
      var conHoras = false;
      o.lineas.forEach(function (l) { if (totLinea(l) > 0) conHoras = true; });
      if (conHoras && !window.confirm('Esto reemplaza las actividades y las horas cargadas de esta opción. ¿Seguimos?')) return;
      ls = [];
    }
    o.msg = (paso === 'actividades' ? 'TaloX está armando las actividades…' : 'TaloX está estimando las horas…') + ' Puede tardar un minuto; no cierres la página.';
    o.ocupada = true; renderOpciones();
    post('/com-propuesta-proponer', { propuesta_id: P.id, lead_gid: st.lead || '', paso: paso, opcion: { numero: i + 1, nombre: o.nombre, alcance: o.alcance, params: o.params }, lineas: ls }).then(function (r) {
      o.ocupada = false;
      if (!r || !r.ok) { o.msg = 'No se pudo: ' + ((r && r.error) || 'sin respuesta') + ' Probá de nuevo.'; renderOpciones(); if (cb) cb(false); return; }
      if (paso === 'actividades') {
        o.lineas = (r.lineas || []).map(function (x) { return { fase: x.fase, actividad: x.actividad, unidad: x.unidad, cantidad: x.cantidad, h: {}, ref: null, auto: false, est: null }; });
        o.supuestos = r.supuestos || []; o.armada = true;
        o.msg = 'TaloX propuso ' + o.lineas.length + ' actividades, todavía sin horas. Revisalas: editá, quitá o agregá, y cuando estén bien tocá Estimar horas con TaloX.';
      } else {
        var n = 0;
        (r.lineas || []).forEach(function (x) {
          var l = o.lineas[idx[x.indice]];
          if (!l) return;
          var hh = {};
          Object.keys(x.horas || {}).forEach(function (kk) { hh[kk] = Number(x.horas[kk]) || 0; });
          l.h = hh; l.est = { fuente: x.fuente, nota: x.nota }; l.auto = false; n++;
        });
        o.msg = 'TaloX estimó las horas de ' + n + ' actividades. Es una estimación: revisá y ajustá cada una antes de validar.' + (r.sin_horas ? ' Quedaron ' + r.sin_horas + ' sin horas: completalas vos.' : '');
      }
      renderOpciones();
      if (cb) cb(true);
    }).catch(function () { o.ocupada = false; o.msg = 'No se pudo conectar con TaloX. Probá de nuevo.'; renderOpciones(); if (cb) cb(false); });
  };
  var desdeTrabajo = function (i) {
    var o = st.op[i]; var medidas = {};
    (ESTR.parametros || []).forEach(function (m) {
      medidas[String(m.unidad).toLowerCase()] = m;
      if (m.valor != null && (o.params[m.codigo] === undefined || o.params[m.codigo] === '')) o.params[m.codigo] = m.valor;
    });
    o.lineas = []; o.armada = true; o.alcance = alcanceDeTrabajo();
    (ESTR.etapas || []).forEach(function (e) {
      (e.actividades || []).forEach(function (a) {
        var u = String(a.unidad || 'actividad'); var m = medidas[u.toLowerCase()];
        var q = m ? num(o.params[m.codigo]) : 1;
        o.lineas.push({ fase: e.nombre, actividad: a.actividad, unidad: u, cantidad: q > 0 ? q : 1, h: {}, ref: null, auto: false, est: null });
      });
    });
  };
  var escalarPorParametro = function (i, codigo) {
    var o = st.op[i]; var m = null; var p = prod();
    ((p && p.parametros_presupuesto) || []).forEach(function (q) { if (q.codigo === codigo) m = q; });
    var q = num(o.params[codigo]);
    if (!m || q <= 0) return;
    o.lineas.forEach(function (l, j) {
      if ((l.ref && l.auto) || norm(l.unidad) !== norm(m.unidad) || norm(l.unidad) === 'actividad') return;
      var c0 = num(l.cantidad);
      if (!l.hu && c0 > 0 && totLinea(l) > 0) { l.hu = {}; Object.keys(l.h).forEach(function (k) { l.hu[k] = (Number(l.h[k]) || 0) / c0; }); }
      l.cantidad = q;
      if (l.hu) { var hh = {}; Object.keys(l.hu).forEach(function (k) { var v = r5(l.hu[k] * q); if (v > 0) hh[k] = v; }); l.h = hh; }
      pintarLinea(i, j);
    });
  };
  var renderTrabajo = function () {
    var e = $('trabajo'); if (!e) return;
    var url = D.webhook + '/com-propuesta-trabajo?propuesta_id=' + P.id;
    if (estructuraLista()) {
      var n = 0; (ESTR.etapas || []).forEach(function (x) { n += (x.actividades || []).length; });
      e.innerHTML = '<div class=okb>Trabajo a realizar validado por ' + esc(ESTR.validada_por || '') + ': ' + (ESTR.etapas || []).length + ' etapas, ' + n + ' actividades y ' + (ESTR.parametros || []).length + ' medidas. <a' + at('href', url) + '>Editar el trabajo →</a></div>';
    } else {
      e.innerHTML = '<div class=aviso>Antes del presupuesto se define y valida el trabajo a realizar: etapas, actividades y las medidas que hacen variar las horas. <button type=button class=secb data-act=irtrabajo>Guardar el encuadre y definir el trabajo →</button></div>';
    }
  };
  var irTrabajo = function () {
    var msg = $('estado'); msg.className = 'msg';
    var tp = tipoDe(st.tipo);
    if (!tp) { msg.className = 'msg err'; msg.textContent = 'Elegí el tipo de propuesta.'; return; }
    if (faltaBase()) { msg.className = 'msg err'; msg.textContent = 'Elegí el servicio base (o A medida).'; return; }
    if (tp.requiere_especifica && !st.producto) { msg.className = 'msg err'; msg.textContent = 'Elegí la propuesta específica.'; return; }
    if (!$('por').value.trim()) { msg.className = 'msg err'; msg.textContent = 'Escribí tu nombre para guardar.'; return; }
    msg.textContent = 'Guardando el encuadre…';
    post('/com-propuesta-confirmar', armarBody()).then(function (r) {
      if (!(r && r.ok)) { msg.className = 'msg err'; msg.textContent = (r && r.error) || 'No se pudo guardar.'; return; }
      // El paso siguiente lo decide Supabase (en licitaciones, primero el contrato); si falla, va al trabajo a realizar.
      var irA = function (u) { window.location.href = (window.taloxConPase || String)(u); };
      var porDefecto = D.webhook + '/com-propuesta-trabajo?propuesta_id=' + P.id;
      fetch(D.webhook + '/com-propuesta-paso?propuesta_id=' + encodeURIComponent(P.id)).then(function (x) { return x.json(); }).then(function (j) {
        var sg = j && j.siguiente;
        irA(sg && sg.url && sg.codigo !== 'encuadre' ? sg.url : porDefecto);
      }).catch(function () { irA(porDefecto); });
    }).catch(function () { msg.className = 'msg err'; msg.textContent = 'Error de red.'; });
  };
  var guardar = function (validar) {
    var msg = $('estado'); msg.className = 'msg';
    var por = $('por').value.trim();
    var tp = tipoDe(st.tipo);
    if (!tp) { msg.className = 'msg err'; msg.textContent = 'Elegí el tipo de propuesta.'; return; }
    if (faltaBase()) { msg.className = 'msg err'; msg.textContent = 'Elegí el servicio base (o A medida).'; return; }
    if (tp.requiere_especifica && !st.producto) { msg.className = 'msg err'; msg.textContent = 'Elegí la propuesta específica.'; return; }
    if (!por) { msg.className = 'msg err'; msg.textContent = 'Escribí tu nombre para confirmar.'; return; }
    if (!$('aprobador').value.trim()) { msg.className = 'msg err'; msg.textContent = 'Escribí quién aprueba la propuesta (o «yo» si la aprobás vos).'; return; }
    if (validar) {
      for (var i = 0; i < st.n; i++) {
        var vacias = st.op[i].lineas.filter(function (l) { return String(l.actividad || '').trim() !== '' && (totLinea(l) <= 0 || num(l.cantidad) <= 0); });
        if (vacias.length) { msg.className = 'msg err'; msg.textContent = 'Opción ' + (i + 1) + ': hay actividades sin horas o sin cantidad (' + vacias[0].actividad.slice(0, 50) + '). Completalas antes de validar.'; return; }
        if (!st.op[i].lineas.length) { msg.className = 'msg err'; msg.textContent = 'Opción ' + (i + 1) + ' no tiene actividades.'; return; }
      }
    }
    if (validar && estructuraLista() && st.n > 0 && !baseVal) { msg.className = 'msg err'; msg.textContent = 'Primero validá el presupuesto base (arriba, dentro del presupuesto base).'; return; }
    $('confirmar').disabled = true; $('validar').disabled = true; msg.textContent = 'Guardando…';
    var libera = function () { $('confirmar').disabled = enviada; $('validar').disabled = enviada; };
    var antes = (estructuraLista() && st.n > 0 && !baseVal && st.op[BI].lineas.length) ? guardarBaseBorrador() : Promise.resolve({ ok: true });
    antes.then(function (jb) { return (jb && jb.ok) ? post('/com-propuesta-confirmar', armarBody()) : jb; }).then(function (j) {
      if (!(j && j.ok)) { msg.className = 'msg err'; msg.textContent = (j && j.error) || 'No se pudo guardar.'; libera(); return null; }
      if (!validar) { msg.className = 'msg ok'; msg.innerHTML = estructuraLista() ? 'Presupuesto guardado. Falta validarlo: al validarlo, TaloX redacta la propuesta solo.' : 'Encuadre guardado. <a href=' + Q + D.webhook + '/com-propuesta-trabajo?propuesta_id=' + P.id + Q + '>Siguiente: definir el trabajo a realizar →</a>'; if (!estructuraLista()) siguientePaso(msg); P.presupuesto_validado_el = null; renderBadge(); libera(); return null; }
      msg.textContent = 'Validando…';
      return post('/com-propuesta-validar', { propuesta_id: P.id, por: por }).then(function (v) {
        if (v && v.ok) { msg.className = 'msg ok'; msg.textContent = 'Presupuesto validado (' + v.lineas_validadas + ' líneas). Queda como referencia para próximas propuestas.'; P.presupuesto_validado_el = new Date().toISOString(); P.presupuesto_validado_por = por; renderBadge(); msg.textContent = 'Presupuesto validado (' + v.lineas_validadas + ' líneas).'; salirAlMuro(v.lineas_validadas); }
        else { msg.className = 'msg err'; msg.textContent = (v && v.error) || 'No se pudo validar.'; }
        libera();
      });
    }).catch(function () { msg.className = 'msg err'; msg.textContent = 'Error de red.'; libera(); });
  };

  // Tras validar el presupuesto el consultor no tiene nada más que hacer acá: se tapa la pantalla con lo que pasa ahora y se lo lleva al muro de TaloX.
  var salirAlMuro = function (lineas) {
    var DEST = 'https://lsd-xternum.github.io/talox-chat/index.html';
    var seg = 12;
    var cap = document.createElement('div');
    cap.setAttribute('style', 'position:fixed;inset:0;z-index:99999;background:rgba(244,246,243,.98);display:flex;align-items:center;justify-content:center;padding:20px;font-family:inherit;color:#1f2d26');
    cap.innerHTML = '<div style="max-width:560px;width:100%;background:#fff;border:1px solid #d5ddd7;border-left:6px solid #3f6b54;border-radius:10px;padding:26px 28px;box-shadow:0 6px 24px rgba(0,0,0,.08)">' +
      '<div style="font-size:22px;font-weight:700;margin-bottom:6px">✓ Presupuesto validado</div>' +
      '<div style="color:#55645b;margin-bottom:16px">' + (lineas ? lineas + ' líneas validadas. ' : '') + 'Ya no tenés que hacer nada más en esta pantalla.</div>' +
      '<div style="font-weight:700;margin-bottom:6px">Qué pasa ahora</div>' +
      '<ol style="margin:0 0 16px 18px;padding:0;line-height:1.55">' +
      '<li>TaloX redacta la propuesta, la audita y arma el documento en Drive. Tarda unos minutos.</li>' +
      '<li>Cuando está listo, te avisa en el muro de TaloX con el enlace al documento.</li>' +
      '<li>Si algo falla, el aviso del muro te ofrece Reintentar o Cancelar pedido.</li></ol>' +
      '<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><a id="ir-talox" href="' + DEST + '" style="background:#3f6b54;color:#fff;text-decoration:none;font-weight:700;padding:11px 18px;border-radius:8px">Ir a TaloX ahora</a>' +
      '<span id="ir-cuenta" style="color:#55645b;font-size:14px"></span></div></div>';
    document.body.appendChild(cap);
    var cuenta = $('ir-cuenta') || cap.querySelector('#ir-cuenta');
    var tick = function () {
      if (seg <= 0) { window.location.href = (window.taloxConPase || String)(DEST); return; }
      cuenta.textContent = 'Te llevo a TaloX en ' + seg + (seg === 1 ? ' segundo' : ' segundos');
      seg--; setTimeout(tick, 1000);
    };
    tick();
  };
  // Qué falta para el paso en curso (lo lee p4.js para el aviso de paso). modo: 'encuadre' (guardar y seguir) o 'validar' (validar el presupuesto).
  window.__ENC_FALTA__ = function (modo) {
    var m = []; var tp = tipoDe(st.tipo);
    if (!tp) m.push('elegí el tipo de propuesta');
    else if (tp.requiere_especifica && !st.producto) m.push('elegí la propuesta específica');
    if (faltaBase()) m.push('elegí el servicio base (o «A medida»)');
    if (D.leads && D.leads.length && !st.lead) m.push('elegí el lead');
    if (modo === 'validar') {
      for (var i = 0; i < st.n; i++) {
        if (!st.op[i].lineas.length) { m.push('la opción ' + (i + 1) + ' no tiene actividades'); continue; }
        var vac = st.op[i].lineas.filter(function (l) { return String(l.actividad || '').trim() !== '' && (totLinea(l) <= 0 || num(l.cantidad) <= 0); }).length;
        if (vac) m.push('la opción ' + (i + 1) + ' tiene ' + vac + (vac === 1 ? ' actividad' : ' actividades') + ' sin horas o sin cantidad');
      }
    }
    if (!$('aprobador').value.trim()) m.push('escribí quién aprueba la propuesta');
    if (!$('por').value.trim()) m.push('escribí tu nombre');
    return m;
  };
  $('dedicacion').checked = !!P.incluye_dedicacion;
  $('foco').value = P.foco_antecedentes || '';
  // Quién aprueba la propuesta: TaloX le crea la tarea de revisión en la tarjeta de la oportunidad cuando el documento está listo.
  (function () {
    var sec = $('foco').parentNode; var s6 = document.createElement('div'); s6.className = 'sec';
    s6.innerHTML = '<h2><span class=num>6</span>Quién aprueba</h2><p class=ayuda>Escribí nombre y apellido de quien revisa y aprueba la propuesta cuando esté lista. Si la aprobás vos, escribí «yo». Le llega una tarea de revisión en la tarjeta de la oportunidad.</p><input type=text id=aprobador placeholder=' + Q + 'nombre y apellido, o yo' + Q + '>';
    sec.parentNode.insertBefore(s6, sec.nextSibling);
    if (P.aprobador && P.aprobador.nombre) $('aprobador').value = P.aprobador.nombre;
  })();
  if (enviada) { $('aprobador').disabled = true; $('confirmar').disabled = true; $('validar').disabled = true; $('estado').textContent = 'Esta propuesta ya fue enviada: no se puede modificar.'; }
  window.__PRES_FALTA__ = function () {
    var r = { opciones: st.n, sinHoras: 0, porOpcion: [] };
    for (var i = 0; i < st.n; i++) { var c = 0; (st.op[i].lineas || []).forEach(function (l) { if (String(l.actividad || '').trim() !== '' && totLinea(l) <= 0) c++; }); r.porOpcion.push(c); r.sinHoras += c; }
    return r;
  };
  // ===== Presupuesto base + opciones derivadas (con el trabajo validado) =====
  // El base se arma con todo el trabajo validado y se valida primero. Cada opcion cambia solo los valores de las medidas y los bloques que entran;
  // las lineas de cada opcion se derivan del base (horas por unidad del base x cantidad de la opcion). Sin modelo.
  var BI = 3;
  [0, 1, 2].forEach(function (k) { var o = st.op[k]; o.excl = {}; var ex = o.params && o.params._excluidos; if (Array.isArray(ex)) ex.forEach(function (f) { o.excl[f] = true; }); if (o.params) delete o.params._excluidos; });
  st.op[BI] = nuevaOp();
  var BP = window.__BASEPRES__ || { lineas: [], validado_el: null, validado_por: '' };
  var baseVal = !!BP.validado_el;
  var medidasEstr = function () { return (ESTR && ESTR.parametros) || []; };
  var medidaDeUnidad = function (u) { var r = null; if (norm(u) === 'actividad') return null; medidasEstr().forEach(function (m) { if (norm(m.unidad) === norm(u)) r = m; }); return r; };
  var clonarLinea = function (l) { var h = {}; Object.keys(l.h || {}).forEach(function (k) { h[k] = l.h[k]; }); return { fase: l.fase, actividad: l.actividad, unidad: l.unidad, cantidad: l.cantidad, h: h, ref: null, auto: false, est: l.est || null }; };
  var cargarBase = function () {
    var b = st.op[BI]; b.params = {};
    if ((BP.lineas || []).length) {
      b.lineas = BP.lineas.map(function (l) {
        var h = {}; Object.keys(l.horas_categorias || {}).forEach(function (k) { h[k] = Number(l.horas_categorias[k]) || 0; });
        return { fase: l.fase || '', actividad: l.actividad || '', unidad: l.unidad || '', cantidad: l.cantidad == null ? '' : Number(l.cantidad), h: h, ref: null, auto: false, est: null };
      });
      b.armada = true;
    } else if (P.presupuesto_validado_el && st.op[0].lineas.length) {
      b.lineas = st.op[0].lineas.map(clonarLinea); b.armada = true; baseVal = true; BP.validado_por = P.presupuesto_validado_por || '';
    } else { desdeTrabajo(BI); b.params = {}; }
    medidasEstr().forEach(function (m) {
      var v = null; b.lineas.forEach(function (l) { if (v === null && norm(l.unidad) === norm(m.unidad) && num(l.cantidad) > 0) v = num(l.cantidad); });
      b.params[m.codigo] = v !== null ? v : (m.valor == null ? '' : m.valor);
    });
    b.alcance = '';
  };
  var baseParam = function (m) { var v = st.op[BI].params[m.codigo]; return (v === undefined || v === null) ? '' : v; };
  var fasesBase = function () { var r = []; st.op[BI].lineas.forEach(function (l) { var f = String(l.fase || '').trim(); if (f && r.indexOf(f) < 0) r.push(f); }); return r; };
  var derivar = function (i) {
    var o = st.op[i]; var b = st.op[BI]; var ex = o.excl || {}; o.lineas = [];
    b.lineas.forEach(function (l) {
      var f = String(l.fase || '').trim();
      if (ex[f] || String(l.actividad || '').trim() === '') return;
      var m = medidaDeUnidad(l.unidad); var c0 = num(l.cantidad); var q = c0;
      if (m) { var v = o.params[m.codigo]; q = (v === undefined || v === null || v === '') ? num(baseParam(m)) : num(v); }
      if (!(q > 0)) return;
      var h = {};
      CATS.forEach(function (c) { var t = num(l.h[c.codigo]); if (t > 0) { var x = r5((c0 > 0 ? t / c0 : t) * q); if (x > 0) h[c.codigo] = x; } });
      o.lineas.push({ fase: f, actividad: l.actividad, unidad: l.unidad, cantidad: q, h: h, ref: null, auto: false, est: null });
    });
  };
  var porBloque = function (i) {
    var o = st.op[i]; var ex = o.excl || {}; var rows = [];
    fasesBase().forEach(function (f) {
      var th = 0; var monto = 0; var n = 0;
      o.lineas.forEach(function (l) { if (String(l.fase || '').trim() === f) { n++; CATS.forEach(function (c) { var v = num(l.h[c.codigo]); th += v; monto += v * (Number(c.valor_hora) || 0); }); } });
      rows.push({ fase: f, incluido: !ex[f] && n > 0, excluido: !!ex[f], horas: th, monto: monto });
    });
    return rows;
  };
  var resumenLocal = function (i) {
    var o = st.op[i]; var NLL = String.fromCharCode(10); var rows = porBloque(i);
    var inc = rows.filter(function (r) { return r.incluido; }).map(function (r) { return r.fase; });
    var exc = rows.filter(function (r) { return !r.incluido; }).map(function (r) { return r.fase; });
    // Cada punto va en su propia línea con viñeta (nunca listas separadas por punto y coma): el documento las convierte en viñetas con flecha.
    var lista = function (rot, xs) { return [rot + ':'].concat(xs.map(function (x) { return '• ' + String(x).replace(/[.]+$/, ''); })); };
    var med = [];
    medidasEstr().forEach(function (m) {
      var usa = o.lineas.some(function (l) { return norm(l.unidad) === norm(m.unidad); });
      if (!usa) return;
      var v = o.params[m.codigo]; if (v === undefined || v === '') v = baseParam(m);
      if (num(v) > 0) med.push(m.etiqueta + ': ' + num(v));
    });
    // Las medidas (cantidades) no van en una lista aparte: se suman a "Incluye" como un punto más, con su cantidad.
    var incTodo = inc.concat(med);
    var L = incTodo.length ? lista('Incluye', incTodo) : ['Incluye: ningún bloque.'];
    if (exc.length) L = L.concat(lista('No incluye', exc));
    return L.join(NLL);
  };
  var sincAlcance = function (i) {
    var o = st.op[i];
    if (o.alcAuto === undefined) o.alcAuto = !String(o.alcance || '').trim() || String(o.alcance).indexOf('El trabajo se organiza en') === 0 || String(o.alcance).indexOf('Contempla todos') === 0;
    if (o.alcAuto) o.alcance = resumenLocal(i);
  };
  var paramsGuardar = function (i) {
    var o = st.op[i]; var r = {};
    medidasEstr().forEach(function (m) { var v = o.params[m.codigo]; r[m.codigo] = (v === undefined || v === '') ? baseParam(m) : v; });
    r._excluidos = Object.keys(o.excl || {}).filter(function (k) { return o.excl[k]; });
    return r;
  };
  var lineasBase = function () {
    var ls = [];
    st.op[BI].lineas.forEach(function (l) {
      if (String(l.actividad || '').trim() === '') return;
      var hc = {}; CATS.forEach(function (c) { var v = num(l.h[c.codigo]); if (v > 0) hc[c.codigo] = v; });
      ls.push({ fase: l.fase || '', actividad: String(l.actividad).trim(), unidad: l.unidad || '', cantidad: l.cantidad === '' ? null : num(l.cantidad), horas_categorias: hc });
    });
    return ls;
  };
  var inclusionDe = function (i) {
    var o = st.op[i]; var rows = porBloque(i); var E = window.__ESTR__ || {};
    var ents = function (f) { var r = []; (E.etapas || []).forEach(function (e) { if (String(e.nombre || '').trim() === f) r = (e.entregables || []).map(function (x) { return String(x); }); }); return r; };
    var med = [];
    medidasEstr().forEach(function (m) {
      var v = o.params[m.codigo]; if (v === undefined || v === '') v = baseParam(m);
      med.push({ etiqueta: m.etiqueta, unidad: m.unidad, valor: num(v), valor_base: num(baseParam(m)) });
    });
    return {
      incluidos: rows.filter(function (r) { return r.incluido; }).map(function (r) { return { bloque: r.fase, entregables: ents(r.fase) }; }),
      excluidos: rows.filter(function (r) { return !r.incluido; }).map(function (r) { return r.fase; }),
      medidas: med
    };
  };
  var htmlMedidas = function (i) {
    var o = st.op[i]; var h = '';
    medidasEstr().forEach(function (m) {
      var n = 0; st.op[BI].lineas.forEach(function (l) { if (norm(l.unidad) === norm(m.unidad)) n++; });
      var v = i === BI ? baseParam(m) : ((o.params[m.codigo] === undefined || o.params[m.codigo] === '') ? baseParam(m) : o.params[m.codigo]);
      h += '<label class=par>' + esc(m.etiqueta) + ' (se mide en: ' + esc(m.unidad) + ')<input type=number step=any min=0' + at('data-o', i) + at('data-p', m.codigo) + at('value', v) + '><span class=pex>' + (i === BI ? 'Valor del presupuesto base. Afecta a ' + n + (n === 1 ? ' actividad' : ' actividades') + '.' : 'En el base: ' + esc(baseParam(m)) + '. Poné otro valor, o 0 si esta opción no lo incluye.') + '</span></label>';
    });
    return h;
  };
  var htmlBloquesOp = function (i) {
    var o = st.op[i]; var ex = o.excl || {}; var h = '<div class=bloques>';
    fasesBase().forEach(function (f) { h += '<label class=op><input type=checkbox' + at('data-excl', i) + at('data-f', f) + (ex[f] ? '' : ' checked') + '> <strong>' + esc(f) + '</strong></label>'; });
    return h + '</div>';
  };
  var htmlTablaBloques = function (i) {
    var rows = porBloque(i); var tot = 0; var monto = 0;
    var h = '<div class=scroll><table class=tabla><thead><tr><th>Bloque</th><th>Horas</th><th>Monto a tarifa vigente</th></tr></thead><tbody>';
    rows.forEach(function (r) {
      tot += r.horas; monto += r.monto;
      h += '<tr' + (r.incluido ? '' : ' style=' + Q + 'opacity:.55' + Q) + '><td>' + esc(r.fase) + (r.incluido ? '' : ' <span class=cdet>· no incluido</span>') + '</td><td class=tl>' + (f1(r.horas) || '0') + '</td><td class=tl>' + money(r.monto) + '</td></tr>';
    });
    h += '<tr class=tot><td>Total</td><td class=tl>' + (f1(tot) || '0') + '</td><td class=tl>' + money(monto) + '</td></tr></tbody></table></div>';
    return h;
  };
  var repintarOpcion = function (i) {
    var o = st.op[i]; derivar(i); sincAlcance(i);
    var t = $('optab-' + i); if (t) t.innerHTML = htmlTablaBloques(i);
    var a = document.querySelector('textarea[data-o=' + Q + i + Q + '][data-k=' + Q + 'alcance' + Q + ']'); if (a && o.alcAuto) a.value = o.alcance;
  };
  var htmlPanelBase = function () {
    var b = st.op[BI]; var h = '<div class=opcion><h3>Presupuesto base</h3>';
    h += '<p class=ayuda>Es el presupuesto de todo el trabajo validado: todos los bloques y los valores de las medidas que definiste. Ajustá las horas, las medidas y las actividades y validalo. De él salen las opciones: cada una cambia solo los valores de las medidas y los bloques que incluye.</p>';
    if (baseVal) {
      var tot = 0; var monto = 0; b.lineas.forEach(function (l) { CATS.forEach(function (c) { var v = num(l.h[c.codigo]); tot += v; monto += v * (Number(c.valor_hora) || 0); }); });
      h += '<div class=okb>Presupuesto base validado por ' + esc(BP.validado_por || '') + ': ' + b.lineas.length + ' actividades, ' + (f1(tot) || '0') + ' horas, ' + money(monto) + ' a tarifa vigente. <button type=button class=secb data-act=reabrirbase' + (enviada ? ' disabled' : '') + '>Reabrir el presupuesto base</button></div>';
      return h + '</div>';
    }
    h += '<p class=ayuda><strong>Medidas que hacen variar las horas.</strong> Las actividades que se miden en esa unidad multiplican sus horas por el valor; al cambiarlo se recalculan.</p>' + htmlMedidas(BI);
    if (b.msg) h += b.ocupada ? '<div class=pens><span class=spin></span><span>' + esc(b.msg) + '</span></div>' : '<div class=resmsg>' + esc(b.msg) + '</div>';
    h += barraBase(BI) + tablaOpcion(BI);
    h += '<div class=bar><button type=button class=boton data-act=validarbase' + (b.ocupada || enviada ? ' disabled' : '') + '>✓ Validar presupuesto base</button><span class=ayuda>Escribí tu nombre (abajo) y validá: después aparecen las opciones.</span></div>';
    return h + '</div>';
  };
  var htmlOpcion = function (i) {
    var o = st.op[i]; derivar(i); sincAlcance(i);
    var h = '<div class=opcion><h3>Opción ' + (i + 1) + '</h3>';
    h += '<input type=text' + at('data-o', i) + at('data-k', 'nombre') + at('placeholder', 'Nombre (ej. Básica, Ampliada)') + at('value', o.nombre) + '>';
    h += '<p class=ayuda><strong>Qué cambia en esta opción.</strong> Solo dos cosas: los valores de las medidas y qué bloques entran. Las horas y las actividades salen del presupuesto base.</p>';
    h += htmlMedidas(i) + '<label class=etq>Bloques incluidos</label>' + htmlBloquesOp(i);
    h += '<label class=etq>Totales por bloque</label><div id=' + Q + 'optab-' + i + Q + '>' + htmlTablaBloques(i) + '</div>';
    h += '<label class=etq>Resumen de lo incluido y lo excluido <span class=pex>Es el texto que aparece en la propuesta bajo el nombre de esta opción. Se arma solo con tus definiciones; podés editarlo o pedirle a TaloX que lo redacte.</span></label>';
    h += '<textarea rows=5' + at('data-o', i) + at('data-k', 'alcance') + '>' + esc(o.alcance) + '</textarea>';
    h += '<div class=bar><button type=button class=secb data-act=resumen' + at('data-o', i) + (o.ocupada || enviada ? ' disabled' : '') + '>Redactar el resumen con TaloX</button></div>';
    if (o.msg) h += o.ocupada ? '<div class=pens><span class=spin></span><span>' + esc(o.msg) + '</span></div>' : '<div class=resmsg>' + esc(o.msg) + '</div>';
    return h + '</div>';
  };
  var renderOpcionesViejo = renderOpciones;
  var renderOpciones = function () {
    if (!estructuraLista()) return renderOpcionesViejo();
    var p = prod();
    var secN = $('nop') ? $('nop').parentNode : null;
    if (!p) { $('opciones').innerHTML = '<p class=ayuda>Elegí primero el tipo de propuesta.</p>'; return; }
    if (!st.op[BI].armada) cargarBase();
    var tit = $('opciones').parentNode.querySelector('h2');
    if (tit && tit.lastChild && tit.lastChild.nodeType === 3) tit.lastChild.nodeValue = 'Presupuesto base y opciones';
    var h = '';
    if (st.n === 0) h += '<p class=aviso>Sin precio: propuesta de validación de entendimiento y alcance.</p>';
    else {
      h += htmlPanelBase();
      if (!baseVal) h += '<p class=aviso>Las opciones se definen después de validar el presupuesto base.</p>';
      else for (var i = 0; i < st.n; i++) h += htmlOpcion(i);
    }
    $('opciones').innerHTML = h;
    if (secN) secN.style.display = (st.n === 0 || baseVal) ? '' : 'none';
  };

  window.__PRES_INPUT__ = function (i, d, t) {
    if (!estructuraLista() || i === BI) return false;
    var o = st.op[i];
    if (d.p !== undefined) { o.params[d.p] = t.value; repintarOpcion(i); return true; }
    if (d.k === 'alcance') o.alcAuto = false;
    return false;
  };
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset && t.dataset.excl !== undefined && t.dataset.excl !== '') {
      var i = +t.dataset.excl; var o = st.op[i]; o.excl = o.excl || {};
      o.excl[t.dataset.f] = !t.checked; repintarOpcion(i);
    }
  });
  var guardarBaseBorrador = function () { return post('/com-propuesta-base', { propuesta_id: P.id, lineas: lineasBase(), validar: false }); };
  var validarBase = function () {
    var msg = $('estado'); msg.className = 'msg'; var por = $('por').value.trim(); var b = st.op[BI];
    if (!por) { msg.className = 'msg err'; msg.textContent = 'Escribí tu nombre para validar.'; return; }
    if (!b.lineas.length) { msg.className = 'msg err'; msg.textContent = 'El presupuesto base no tiene actividades.'; return; }
    var vac = b.lineas.filter(function (l) { return String(l.actividad || '').trim() !== '' && (totLinea(l) <= 0 || num(l.cantidad) <= 0); });
    if (vac.length) { msg.className = 'msg err'; msg.textContent = 'Hay actividades sin horas o sin cantidad (' + String(vac[0].actividad).slice(0, 50) + '). Completalas antes de validar el base.'; return; }
    msg.textContent = 'Validando el presupuesto base…';
    post('/com-propuesta-base', { propuesta_id: P.id, lineas: lineasBase(), validar: true, por: por }).then(function (j) {
      if (!(j && j.ok)) { msg.className = 'msg err'; msg.textContent = (j && j.error) || 'No se pudo validar el presupuesto base.'; return; }
      baseVal = true; BP.validado_por = por; BP.validado_el = new Date().toISOString(); P.presupuesto_validado_el = null; renderBadge(); renderOpciones();
      msg.className = 'msg ok'; msg.textContent = 'Presupuesto base validado. Abajo definí las opciones: valores de las medidas y bloques que entran.';
    }).catch(function () { msg.className = 'msg err'; msg.textContent = 'Error de red.'; });
  };
  var reabrirBase = function () {
    if (!window.confirm('Reabrir el presupuesto base invalida su validación y la del presupuesto; habrá que validarlos de nuevo. Las opciones se recalculan desde el base. ¿Seguimos?')) return;
    var msg = $('estado'); msg.className = 'msg'; msg.textContent = 'Reabriendo…';
    guardarBaseBorrador().then(function (j) {
      if (!(j && j.ok)) { msg.className = 'msg err'; msg.textContent = (j && j.error) || 'No se pudo reabrir.'; return; }
      baseVal = false; BP.validado_el = null; P.presupuesto_validado_el = null; renderBadge(); renderOpciones(); msg.textContent = '';
    }).catch(function () { msg.className = 'msg err'; msg.textContent = 'Error de red.'; });
  };
  document.addEventListener('click', function (e) {
    var t = e.target; var a = t.dataset && t.dataset.act;
    if (a === 'validarbase') validarBase();
    else if (a === 'reabrirbase') reabrirBase();
    else if (a === 'resumen') proponerAlcance(+t.dataset.o, false);
  });
  var encFaltaViejo = window.__ENC_FALTA__;
  window.__ENC_FALTA__ = function (modo) {
    var m = encFaltaViejo ? encFaltaViejo(modo) : [];
    if (modo === 'validar' && estructuraLista() && st.n > 0) {
      if (!baseVal) {
        m = m.filter(function (x) { return x.indexOf('la opción') !== 0; });
        m.unshift('validá el presupuesto base (botón «✓ Validar presupuesto base», dentro del presupuesto base)');
      }
    }
    return m;
  };
  var presFaltaViejo = window.__PRES_FALTA__;
  window.__PRES_FALTA__ = function () {
    if (!estructuraLista()) return presFaltaViejo ? presFaltaViejo() : null;
    var r = { opciones: st.n, sinHoras: 0, porOpcion: [], nuevo: true, baseVal: baseVal, baseSinHoras: 0 };
    st.op[BI].lineas.forEach(function (l) { if (String(l.actividad || '').trim() !== '' && totLinea(l) <= 0) r.baseSinHoras++; });
    return r;
  };

  // Encuadre (antes de validar el trabajo): no se piden opciones, actividades ni horas; eso va con el presupuesto, al final.
  var enEncuadre = !estructuraLista() && !P.presupuesto_validado_el;
  renderBadge(); renderTrabajo(); renderLeads(); renderTipo(); renderBase();
  if (!enEncuadre) { renderN(); renderOpciones(); }
  // Al llegar con el trabajo validado, las horas ya vienen propuestas (criterios del flujo 04: referencias de la base y reparto por rol) y se guardan.
  (function () {
    if (true) return;
    var porEl = $('por'); if (porEl && !porEl.value.trim() && P.solicitante_nombre) porEl.value = P.solicitante_nombre;
    var pend = [];
    for (var i = 0; i < st.n; i++) { var o = st.op[i]; if ((o.lineas || []).length && !o.lineas.some(function (l) { return totLinea(l) > 0; })) pend.push(i); }
    if (!pend.length) return;
    var k = 0, ok = 0;
    var fin = function () {
      var msg = $('estado');
      if (!ok) { msg.className = 'msg err'; msg.textContent = 'TaloX no pudo proponer las horas. Tocá Estimar horas con TaloX en cada opción.'; return; }
      if (!$('por').value.trim()) { msg.className = 'msg'; msg.textContent = 'TaloX propuso las horas. Escribí tu nombre y tocá Guardar presupuesto para que queden guardadas.'; return; }
      post('/com-propuesta-confirmar', armarBody()).then(function (r) {
        msg.className = (r && r.ok) ? 'msg ok' : 'msg err';
        msg.textContent = (r && r.ok) ? 'TaloX propuso las horas y las dejó guardadas. Revisalas y ajustalas antes de validar.' : 'TaloX propuso las horas pero no se pudieron guardar: tocá Guardar presupuesto.';
      }).catch(function () { msg.className = 'msg err'; msg.textContent = 'TaloX propuso las horas pero no se pudieron guardar: tocá Guardar presupuesto.'; });
    };
    var sig = function (bien) {
      if (bien) ok++;
      if (k >= pend.length) { fin(); return; }
      proponer(pend[k++], 'horas', sig);
    };
    sig(false);
  })();
  (function () { var a0 = String(st.op[0].alcance || '').trim(); if (!enEncuadre && !enviada && !estructuraLista() && st.n > 0 && (st.producto || baseCodigo()) && st.lead && (a0 === '' || a0.indexOf('Contempla todos') === 0)) proponerAlcance(0, true); })();
  // Presupuesto base: al llegar con el trabajo validado, TaloX propone las horas del base y las deja guardadas.
  (function () {
    if (!estructuraLista() || enviada || P.presupuesto_validado_el || baseVal || st.n === 0) return;
    var b = st.op[BI]; if (!b.lineas.length || b.lineas.some(function (l) { return totLinea(l) > 0; })) return;
    var porEl = $('por'); if (porEl && !porEl.value.trim() && P.solicitante_nombre) porEl.value = P.solicitante_nombre;
    proponer(BI, 'horas', function (bien) {
      var msg = $('estado');
      if (!bien) { msg.className = 'msg err'; msg.textContent = 'TaloX no pudo proponer las horas del presupuesto base. Tocá Estimar horas con TaloX.'; return; }
      guardarBaseBorrador().then(function (r) {
        msg.className = (r && r.ok) ? 'msg ok' : 'msg err';
        msg.textContent = (r && r.ok) ? 'TaloX propuso las horas del presupuesto base y las dejó guardadas. Revisalas y ajustalas antes de validar.' : 'TaloX propuso las horas pero no se pudieron guardar: tocá Guardar presupuesto.';
      }).catch(function () { msg.className = 'msg err'; msg.textContent = 'TaloX propuso las horas pero no se pudieron guardar: tocá Guardar presupuesto.'; });
    });
  })();
})();
window.__ENC_OK__ = (window.__ENC_OK__ || 0) + 1;
