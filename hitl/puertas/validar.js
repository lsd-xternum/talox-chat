// Pantalla de validación de la puerta de revisión (00e, modo "validar").
// Bloques, listas y qué se puede editar salen del esquema (talox_config), no de este archivo.
// El flujo 00e deja esquema y registro en window.TALOX_VALIDAR y carga este script.
(function () {
function cliente(E, R0, G) {
  var R = JSON.parse(JSON.stringify(R0 || {})), tocado = false;
  var el = function (t, a, h) {
    var x = document.createElement(t);
    for (var k in a || {}) x.setAttribute(k, a[k]);
    if (h != null) x.textContent = h;
    return x;
  };
  var sumar = function (p) { for (var i = 1; i < arguments.length; i++) p.appendChild(arguments[i]); return p; };
  var vacio = function (v) { return v == null || String(v).trim() === ''; };
  var boton = function (texto, alClic) { var quita = texto.indexOf('✕') === 0; var b = el('button', { type: 'button', 'class': (quita ? 'boton-rechazo v-quitar' : 'boton-iterar') + ' v-mini' }, texto); b.onclick = alClic; return b; };
  var cambio = function () { tocado = true; resumen(); };
  var T = E.textos || {};
  var BOTON = T.boton || '✓ Validar y redactar';
  var leer = function (o, ruta) { return String(ruta).split('.').reduce(function (x, k) { return x == null ? x : x[k]; }, o); };
  var sitio = function (ruta) { var p = String(ruta).split('.'), k = p.pop(), o = R; p.forEach(function (x) { o = o[x] || (o[x] = {}); }); return { o: o, k: k }; };

  function botones(col, fila) {
    var g = el('div', { 'class': 'v-botones', role: 'group', 'aria-label': col.etiqueta });
    var pintar = function () {
      var actual = fila[col.id] == null ? col.por_defecto : fila[col.id];
      Array.prototype.forEach.call(g.children, function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === String(actual))); });
    };
    col.opciones.forEach(function (o) {
      var b = el('button', { type: 'button', 'class': 'v-op' }, o.t);
      b.dataset.v = o.v;
      b.onclick = function () { fila[col.id] = o.v; pintar(); cambio(); };
      g.appendChild(b);
    });
    pintar();
    return g;
  }

  // afirmaciones que sostienen un dato: cerradas por defecto y marcables para separarlas en otro elemento
  function fuentes(col, fila) {
    var lista = fila[col.id] || [];
    if (!lista.length) return el('div', { 'class': 'v-nota' }, 'Sin citas en los documentos.');
    var det = el('details', { 'class': 'v-fuentes' });
    det.appendChild(el('summary', {}, lista.length === 1 ? '1 afirmación que lo sostiene' : lista.length + ' afirmaciones que lo sostienen'));
    lista.forEach(function (f) {
      var c = el('input', { type: 'checkbox' });
      c.checked = !!f._marcada;
      c.onchange = function () { f._marcada = c.checked; };
      var txt = sumar(el('span'), el('span', {}, '«' + (f.cita || '') + '»'), el('small', {}, [f.documento, f.tipo].filter(Boolean).join(' · ')));
      sumar(det, sumar(el('label', { 'class': 'v-cita' }), c, txt));
    });
    return det;
  }

  // sub-objeto de la fila (ej. componente a favor y en contra): puede no existir y agregarse
  function grupo(col, fila) {
    var caja = el('div', { 'class': 'v-panel v-' + (col.tono || 'neutro') });
    var pintar = function () {
      caja.textContent = '';
      caja.appendChild(el('div', { 'class': 'v-panel-tit' }, col.etiqueta));
      if (!fila[col.id]) {
        caja.appendChild(boton('+ Agregar ' + col.etiqueta.toLowerCase(), function () {
          var f = {};
          col.columnas.forEach(function (c) { if (c.en_alta != null) f[c.id] = c.en_alta; });
          fila[col.id] = f; cambio(); pintar();
        }));
        return;
      }
      col.columnas.forEach(function (c) {
        sumar(caja, el('div', { 'class': 'v-etq' }, c.etiqueta), control(c, fila[col.id]));
      });
    };
    pintar();
    return caja;
  }

  function control(col, fila) {
    var v = fila[col.id], x;
    if (col.tipo === 'botones') return botones(col, fila);
    if (col.tipo === 'fuentes') return fuentes(col, fila);
    if (col.tipo === 'grupo') return grupo(col, fila);
    if (col.tipo === 'lectura' && !(col.en_nuevas && fila._nueva)) return el('div', { 'class': 'v-fijo' }, vacio(v) ? '—' : v);
    if (col.tipo === 'opciones') {
      x = el('select');
      var ops = col.opciones.map(function (o) { return typeof o === 'object' ? o : { v: o, t: o }; });
      if (!ops.some(function (o) { return String(o.v) === String(v == null ? '' : v); })) ops.unshift({ v: v == null ? '' : v, t: vacio(v) ? 'Elegir…' : v });
      ops.forEach(function (o) { x.appendChild(el('option', { value: o.v }, o.t)); });
    } else x = col.tipo === 'parrafo' ? el('textarea', { rows: 3 }) : el('input', { type: 'text' });
    x.value = v == null ? '' : v;
    x.setAttribute('aria-label', col.etiqueta);
    if (col.ayuda) x.setAttribute('placeholder', col.ayuda);
    x.addEventListener('input', function () { fila[col.id] = x.value; cambio(); });
    return x;
  }

  function campos(cols, fila) {
    var g = el('div', { 'class': 'v-grilla' });
    cols.forEach(function (c) {
      var caja = el('div', { 'class': c.tipo === 'parrafo' || c.tipo === 'lista' || c.ancho ? 'v-ancho' : '' });
      if (c.tipo === 'grupo') return sumar(g, sumar(caja, control(c, fila)));
      sumar(g, sumar(caja, el('div', { 'class': 'v-etq' }, c.etiqueta), c.tipo === 'lista' ? filas(c, fila, c.id) : control(c, fila)));
    });
    return g;
  }

  function filas(b, donde, clave) {
    var cont = el('div');
    var pintar = function () {
      cont.textContent = '';
      var lista = Array.isArray(donde[clave]) ? donde[clave] : (donde[clave] = []);
      lista.forEach(function (f, i) {
        var ficha = sumar(el('div', { 'class': 'ficha' }), campos(b.columnas, f));
        if (b.quitar || f._nueva) ficha.appendChild(boton('✕ Quitar', function () { lista.splice(i, 1); cambio(); pintar(); }));
        cont.appendChild(ficha);
      });
      if (b.agregar) cont.appendChild(boton('+ Agregar ' + (b.singular || 'fila'), function () {
        var f = { _nueva: true };
        b.columnas.forEach(function (c) { if (c.en_alta != null) f[c.id] = c.en_alta; });
        lista.push(f); cambio(); pintar();
      }));
    };
    pintar();
    return cont;
  }

  // una fila por elemento: se abre solo la que se quiere tocar, agrupada por el valor más alto de las rutas indicadas
  function plegables(b, lista) {
    var P = b.plegable, cont = el('div');
    var nivel = function (f) {
      var vs = P.grupos.rutas.map(function (r) { return leer(f, r); });
      return P.grupos.orden.filter(function (n) { return vs.indexOf(n) >= 0; })[0] || P.grupos.orden[P.grupos.orden.length - 1];
    };
    var cabecera = function (sum, f) {
      sum.textContent = '';
      sum.appendChild(el('span', { 'class': 'v-nombre' }, f[P.titulo] || 'Sin título'));
      // «salvo» apaga la marca cuando otro campo del mismo lado la levanta (ej. el consultor afirma tener fuentes)
      if (P.marca && P.marca.rutas.some(function (r) {
        if (leer(f, r) !== P.marca.valor) return false;
        var s = P.marca.salvo, base = String(r).slice(0, String(r).lastIndexOf('.') + 1);
        return !(s && leer(f, base + s.campo) === s.valor && !vacio(leer(f, base + s.texto)));
      })) sum.appendChild(el('span', { 'class': 'v-marca' }, P.marca.texto));
      if (P.aporte && P.aporte.some(function (r) { return !vacio(leer(f, r)); })) sum.appendChild(el('span', { 'class': 'v-marca' }, 'con tu aporte'));
      (P.resumen || []).forEach(function (r) {
        var v = leer(f, r.ruta);
        sum.appendChild(el('span', { 'class': 'v-chip' + (v ? ' v-' + r.tono : ' v-hueco') }, v ? r.texto + ' ' + v : ''));
      });
    };
    var mover = function (origen, destino) {
      (b.columnas || []).filter(function (c) { return c.tipo === 'grupo'; }).forEach(function (g) {
        var a = origen[g.id], d = destino[g.id];
        if (!a) return;
        if (!d) { destino[g.id] = a; return; }
        g.columnas.forEach(function (c) {
          if (c.tipo === 'fuentes') d[c.id] = (d[c.id] || []).concat(a[c.id] || []);
          else if (c.tipo === 'parrafo' && !vacio(a[c.id])) d[c.id] = [d[c.id], a[c.id]].filter(function (x) { return !vacio(x); }).join(' ');
        });
        (b.listas_al_unir || []).forEach(function (k) { if (a[k]) d[k] = (d[k] || []).concat(a[k]); });
      });
    };
    var separar = function (f) {
      var nuevo = { _nueva: true, _abierta: true }, hubo = false, vacia = false;
      (b.columnas || []).filter(function (c) { return c.tipo === 'grupo'; }).forEach(function (g) {
        g.columnas.filter(function (c) { return c.tipo === 'fuentes'; }).forEach(function (c) {
          var x = f[g.id];
          if (!x) return;
          var si = (x[c.id] || []).filter(function (q) { return q._marcada; });
          if (!si.length) return;
          hubo = true;
          x[c.id] = x[c.id].filter(function (q) { return !q._marcada; });
          si.forEach(function (q) { delete q._marcada; });
          var n = {};
          n[c.id] = si;
          (b.listas_al_unir || []).forEach(function (k) {
            var ids = si.map(function (q) { return q.id; });
            if (!x[k]) return;
            n[k] = x[k].filter(function (i) { return ids.indexOf(i) >= 0; });
            x[k] = x[k].filter(function (i) { return ids.indexOf(i) < 0; });
          });
          g.columnas.forEach(function (cc) { if (cc.en_alta != null) n[cc.id] = cc.en_alta; });
          var texto = g.columnas.filter(function (cc) { return cc.tipo === 'parrafo'; })[0];
          if (texto) n[texto.id] = si.map(function (q) { return q.cita; }).filter(Boolean).join(' ');
          if (x.efecto) n.efecto = x.efecto;
          nuevo[g.id] = n;
        });
      });
      if (!hubo) return alert('Primero abre las afirmaciones y marca las que van en el elemento nuevo. Después pulsa «Separar las marcadas».');
      nuevo[P.titulo] = (f[P.titulo] || 'Elemento') + ' (separado)';
      (b.copiar_al_separar || []).forEach(function (k) { if (f[k]) nuevo[k] = JSON.parse(JSON.stringify(f[k])); });
      lista.splice(lista.indexOf(f) + 1, 0, nuevo); cambio(); pintar();
    };
    var ficha = function (f) {
      var det = el('details', { 'class': 'v-el' }), sum = el('summary'), dentro = el('div', { 'class': 'v-el-cuerpo' });
      cabecera(sum, f);
      sumar(det, sum, dentro);
      var armar = function () {
        if (dentro.firstChild) return;
        dentro.appendChild(campos(b.columnas, f));
        var barra = el('div', { 'class': 'v-barra' });
        if (b.separar) barra.appendChild(boton('Separar las marcadas', function () { f._abierta = true; separar(f); }));
        if (b.unir && lista.length > 1) {
          var sel = el('select', { 'aria-label': 'Unir con otro elemento' });
          sel.appendChild(el('option', { value: '' }, 'Unir con otro…'));
          lista.forEach(function (o, i) { if (o !== f) sel.appendChild(el('option', { value: i }, o[P.titulo] || 'Sin título')); });
          sel.onchange = function () {
            var d = lista[Number(sel.value)];
            if (sel.value === '' || !window.confirm('«' + f[P.titulo] + '» pasa a formar parte de «' + d[P.titulo] + '». ¿Seguir?')) { sel.value = ''; return; }
            mover(f, d); lista.splice(lista.indexOf(f), 1); d._abierta = true; cambio(); pintar();
          };
          barra.appendChild(sel);
        }
        if (b.quitar) barra.appendChild(boton('✕ Quitar', function () {
          if (!window.confirm('¿Quitar «' + (f[P.titulo] || 'este elemento') + '»? No entra en el documento.')) return;
          lista.splice(lista.indexOf(f), 1); cambio(); pintar();
        }));
        dentro.appendChild(barra);
        dentro.addEventListener('input', function () { cabecera(sum, f); });
        dentro.addEventListener('click', function () { cabecera(sum, f); });
      };
      det.addEventListener('toggle', function () { f._abierta = det.open; if (det.open) armar(); });
      if (f._abierta) { det.open = true; armar(); }
      return det;
    };
    var cerrados = {};
    var pintar = function () {
      cont.textContent = '';
      if (b.agregar) cont.appendChild(boton('+ Agregar ' + (b.singular || 'elemento'), function () {
        var f = { _nueva: true, _abierta: true };
        b.columnas.forEach(function (c) { if (c.en_alta != null) f[c.id] = c.en_alta; });
        lista.unshift(f); cambio(); pintar();
      }));
      var nuevas = lista.filter(function (f) { return f._nueva; });
      var tramos = [{ t: 'Agregados por ti', l: nuevas, cerrado: false, k: '_n' }].concat(P.grupos.orden.map(function (n) {
        return { t: P.grupos.titulos[n] || n, l: lista.filter(function (f) { return !f._nueva && nivel(f) === n; }), cerrado: (P.grupos.cerrados || []).indexOf(n) >= 0, k: n };
      }));
      tramos.forEach(function (t) {
        if (!t.l.length) return;
        var g = el('details', { 'class': 'bloque-form' });
        g.open = cerrados[t.k] == null ? !t.cerrado : !cerrados[t.k];
        g.addEventListener('toggle', function () { cerrados[t.k] = !g.open; });
        sumar(g, sumar(el('summary', { 'class': 'bloque-form-cab' }), el('h3', {}, t.t + ' (' + t.l.length + ')')));
        var dentro = el('div', { 'class': 'bloque-form-cuerpo' });
        t.l.forEach(function (f) { dentro.appendChild(ficha(f)); });
        g.appendChild(dentro);
        cont.appendChild(g);
      });
    };
    pintar();
    return cont;
  }

  var aviso = el('div', { 'class': 'resumen-box' });
  function resumen() {
    if (E.pendientes) {
      var q = 0, P0 = E.pendientes;
      (leer(R, P0.bloque) || []).forEach(function (f) {
        P0.grupos.forEach(function (g) { if (f[g] && (vacio(f[g][P0.columna]) || f[g][P0.columna] === P0.valor)) q++; });
      });
      aviso.textContent = (q ? P0.texto + ': ' + q + '. ' : '') + 'Cuando termines, pulsa «' + BOTON.replace('✓ ', '') + '».';
      return;
    }
    var partes = (E.destacar || []).map(function (r) {
      var n = 0;
      E.bloques.forEach(function (b) {
        if (r.bloque !== '*' && r.bloque !== b.id) return;
        [].concat(R[b.id] || []).forEach(function (f) {
          if (r.valores.indexOf(f[r.columna]) >= 0) n++;
          (b.columnas || []).forEach(function (c) { if (c.tipo === 'lista') (f[c.id] || []).forEach(function (s) { if (r.valores.indexOf(s[r.columna]) >= 0) n++; }); });
        });
      });
      return n ? r.texto + ': ' + n : '';
    }).filter(Boolean);
    aviso.textContent = partes.length ? 'Conviene mirar primero: ' + partes.join(' · ') : 'No hay puntos marcados para mirar.';
  }

  var T_ = 'font-family:"Montserrat",Arial,sans-serif;font-weight:700';
  var estilo = el('style', {}, ['.v-grilla{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}.v-ancho{grid-column:1/-1}',
    '.v-etq{'+T_+';font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:var(--verde-texto);margin:0 0 4px}',
    '.v-grilla select,.v-barra select{font:inherit;color:var(--negro);background:#fff;border:1px solid var(--borde);border-radius:8px;padding:9px 12px}.v-grilla select{width:100%}',
    '.v-grilla textarea{field-sizing:content;min-height:4.6em}.v-fijo{padding:6px 0;color:var(--negro);font-size:14.5px}',
    '.v-mini{margin-top:8px;white-space:normal}.v-quitar{padding:8px 14px;font-size:13px}',
    'summary.bloque-form-cab{cursor:pointer;list-style:none;display:flex;align-items:center;gap:8px}summary.bloque-form-cab h3{flex:1}details:not([open])>summary.bloque-form-cab{border-bottom:0}summary.bloque-form-cab::after{content:"▾";color:var(--suave)}details:not([open])>summary.bloque-form-cab::after{content:"▸"}',
    '.v-el{border-bottom:1px solid var(--borde)}.v-el:last-child{border-bottom:0}.v-el>summary{display:flex;align-items:center;gap:8px;padding:10px 0;cursor:pointer;font-size:14.5px;color:var(--negro);list-style:none}.v-el>summary::before{content:"▸";color:var(--suave)}.v-el[open]>summary::before{content:"▾"}.v-el[open]>summary{font-weight:700}',
    '.v-nombre{flex:1;min-width:0}.v-marca{font-size:11.5px;font-weight:700;color:var(--turquesa);background:#EAF3F7;border-radius:999px;padding:2px 10px}',
    '.v-chip{font-size:12px;font-weight:700;border-radius:999px;padding:2px 0;width:80px;text-align:center;flex:none}.v-chip.v-bien{background:#F3FAF5;color:var(--verde-texto)}.v-chip.v-mal{background:#FBEAF5;color:var(--magenta)}',
    '.v-el-cuerpo{padding:4px 0 16px}.v-el-cuerpo>.v-grilla{grid-template-columns:repeat(auto-fit,minmax(360px,1fr))}',
    '.v-panel{border:1px solid var(--borde);border-left:5px solid var(--borde);border-radius:8px;padding:12px 14px;height:100%;background:#FBFBFA}.v-panel.v-bien{border-left-color:var(--verde)}.v-panel.v-mal{border-left-color:var(--magenta)}.v-panel .v-etq{margin-top:12px}.v-panel-tit{'+T_+';font-size:14px;color:var(--negro)}',
    '.v-botones{display:flex;flex-wrap:wrap;gap:6px}.v-op{font:inherit;font-size:13px;color:var(--negro);padding:5px 11px;border:1.5px solid var(--borde);border-radius:8px;background:#fff;cursor:pointer}.v-op:hover{border-color:var(--verde-3)}.v-op[aria-pressed=true]{background:#F3FAF5;border-color:var(--verde);color:var(--verde-texto);font-weight:700}',
    '.v-fuentes summary,.v-nota{font-size:13px;font-weight:700;color:var(--turquesa);cursor:pointer;margin-top:10px}.v-cita{display:flex;gap:8px;margin-top:6px;font-size:13.5px;line-height:1.5}.v-cita input{flex:none;margin-top:3px;accent-color:var(--verde)}.v-cita small{display:block;color:var(--suave)}',
    '.v-barra{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:12px}.v-barra .v-mini{margin-top:0}.v-barra select{max-width:260px}',
    '.v-guardado{font-size:13.5px;font-weight:700;color:var(--verde-texto);margin:0 0 8px}.v-acciones{display:flex;gap:12px;flex-wrap:wrap;align-items:center}'].join(''));

  document.head.appendChild(estilo);
  var cuerpo = document.querySelector('.cuerpo');
  cuerpo.textContent = '';
  var guia = sumar(el('div', { 'class': 'guia-caja' }), el('h4', {}, 'Cómo validar'),
    el('p', {}, T.guia || 'Corrige lo que esté mal, agrega lo que falte y quita lo que sobre. Con estos datos se redacta el documento. Cuando termines, pulsa «Validar y redactar». Si hay que armar todo de nuevo, escribe qué cambiar abajo y pulsa «Rehacer».'));
  sumar(cuerpo, guia, aviso);
  E.bloques.forEach(function (b, num) {
    var sec = sumar(el('section', { 'class': 'seccion' }), sumar(el('h2'), el('span', { 'class': 'num' }, num + 1), el('span', {}, b.titulo)));
    var det = el('details', { 'class': 'bloque-form' });
    if (b.abierto) det.open = true;
    var n = b.tipo === 'campos' || b.plegable ? '' : ' (' + (leer(R, b.id) || []).length + ')';
    var s = sitio(b.id);
    var dentro = el('div', { 'class': 'bloque-form-cuerpo' });
    if (b.tipo === 'campos') dentro.appendChild(campos(b.columnas, s.o[s.k] || (s.o[s.k] = {})));
    else dentro.appendChild(b.plegable ? plegables(b, s.o[s.k] || (s.o[s.k] = [])) : filas(b, s.o, s.k));
    (E.opciones || []).filter(function (o) { return o.bloque === b.id; }).forEach(function (o) {
      R.opciones = R.opciones || {};
      if (R.opciones[o.id] == null) R.opciones[o.id] = !!o.valor;
      var c = el('input', { type: 'checkbox' });
      c.checked = R.opciones[o.id];
      c.onchange = function () { R.opciones[o.id] = c.checked; cambio(); };
      sumar(dentro, sumar(el('label', { style: 'display:flex;gap:8px;margin-top:12px;font-size:14px' }), c, el('span', {}, o.etiqueta)));
    });
    if (b.plegable) { dentro.className = ''; sumar(cuerpo, sumar(sec, dentro)); }
    else sumar(cuerpo, sumar(sec, sumar(det, sumar(el('summary', { 'class': 'bloque-form-cab' }), el('h3', {}, (b.subtitulo || 'Ver y corregir') + n)), dentro)));
  });
  resumen();

  // guardar y seguir después: queda en el paso pendiente, el pedido sigue esperando
  var estado = el('div', { 'class': 'v-guardado', 'aria-live': 'polite' });
  var cuando = function (iso) {
    var d = new Date(iso);
    return isNaN(d) ? '' : d.toLocaleString('es-UY', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
  };
  if (G) estado.textContent = 'Retomas lo que se guardó el ' + cuando(G.el) + (G.por ? ' (' + G.por + ')' : '') + '.';
  cuerpo.insertBefore(estado, aviso);
  var fila = document.querySelector('.fila-acciones-finales');
  if (fila) {
    var guardar = el('button', { type: 'button', 'class': 'boton-iterar', id: 'btnGuardar' }, 'Guardar y seguir después');
    guardar.onclick = function () {
      var copia = JSON.parse(JSON.stringify(R, function (k, v) { return k === '_abierta' || k === '_marcada' ? undefined : v; }));
      var antes = JSON.stringify(copia);
      guardar.disabled = true; guardar.textContent = 'Guardando…';
      var listo = function () { guardar.disabled = false; guardar.textContent = 'Guardar y seguir después'; };
      fetch(location.origin + '/webhook/puerta-borrador', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ejecucion_id: D.ejecucion_id, token: D.token, registro: copia }) })
        .then(function (r) { return r.json().catch(function () { return {}; }); })
        .then(function (j) {
          listo();
          if (!j || !j.ok) return alert((j && (j.motivo || j.mensaje)) || 'No se pudo guardar. No cierres la pantalla y prueba de nuevo.');
          tocado = antes !== JSON.stringify(JSON.parse(JSON.stringify(R, function (k, v) { return k === '_abierta' || k === '_marcada' ? undefined : v; })));
          G = { el: j.guardado_el };
          estado.textContent = 'Guardado el ' + cuando(j.guardado_el) + '. Puedes cerrar y volver desde el muro de TaloX.';
        })
        .catch(function (err) { listo(); alert('No se pudo guardar: ' + err.message + '. No cierres la pantalla y prueba de nuevo.'); });
    };
    var ap = document.getElementById('btnAprobar'), grupoAcc = el('div', { 'class': 'v-acciones' });
    fila.insertBefore(grupoAcc, ap);
    sumar(grupoAcc, guardar, ap);
  }

  var paso = document.querySelector('.cabecera .paso');
  if (paso) paso.textContent = E.titulo;
  var ok = document.getElementById('btnAprobar'), otra = document.getElementById('btnIterar'), fb = document.getElementById('feedbackInput');
  var rotulo = function () { ok.textContent = BOTON; };
  rotulo(); otra.textContent = 'Rehacer'; fb.placeholder = 'Si hay que armarlo de nuevo, escribe aquí qué cambiar';
  var desbloquear = window.desbloquearBotones;
  window.desbloquearBotones = function () { desbloquear(); rotulo(); };

  window.enviarAprobacion = function () {
    var falta = null;
    E.bloques.forEach(function (b) {
      [].concat(leer(R, b.id) || []).forEach(function (f, i) {
        (b.columnas || []).forEach(function (c) { if (c.requerido && vacio(f[c.id]) && !falta) falta = 'Falta «' + c.etiqueta + '» en ' + b.titulo + ', ficha ' + (i + 1); });
      });
    });
    if (falta) return alert(falta + '. Complétalo o quita la ficha y pulsa de nuevo «' + BOTON.replace('✓ ', '') + '».');
    var limpio = JSON.parse(JSON.stringify(R, function (k, v) { return k === '_abierta' || k === '_marcada' ? undefined : k === '_nueva' ? (T.marcar_nuevas ? v : undefined) : v; }));
    bloquearBotones('Guardando…');
    decidir({ ejecucion_id: D.ejecucion_id, token: D.token, decision: 'aprobado', datos: { registro: limpio } }).then(function (j) {
      if (j && j.ok) { tocado = false; confirmar(T.listo_titulo || 'Datos validados', T.listo || 'TaloX redacta el documento con lo que validaste y te avisa en el muro cuando esté para revisar.', true); }
      else fallo(j);
    }).catch(function (err) { alert('Error en el envío: ' + err.message); window.desbloquearBotones(); });
  };
  var rehacer = window.solicitarIteracion;
  window.solicitarIteracion = function () {
    if ((tocado || G) && !window.confirm('Si rehaces, se pierden las correcciones que hiciste a mano. ¿Seguir?')) return;
    tocado = false; rehacer();
  };
  window.addEventListener('beforeunload', function (e) { if (tocado) { e.preventDefault(); e.returnValue = ''; } });
}
var C = window.TALOX_VALIDAR;
var G = C.guardado;
cliente(C.esquema, G ? G.registro : C.registro, G);
var pie = document.querySelector('.pie');
if (pie) pie.style.display = '';
}());
