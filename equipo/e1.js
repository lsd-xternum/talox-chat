(function EQUIPO() {
  var D = window.__EQ__ || {};
  var WH = window.__WEBHOOK__ || '';
  var app = document.getElementById('app');
  var Q = String.fromCharCode(34);
  var esc = function (s) { return String(s == null ? '' : s).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split(Q).join('&quot;'); };
  var at = function (n, v) { return ' ' + n + '=' + Q + esc(v) + Q; };

  var css = document.createElement('style');
  css.textContent = 'body{font-family:Lato,Arial,sans-serif;background:#F4F6F2;color:#1D1D1B;margin:0}.pagina{max-width:980px;margin:0 auto;padding:20px 14px 150px}.tarjeta{background:#fff;border-radius:10px;box-shadow:0 1px 4px rgba(0,0,0,.12);overflow:hidden}.franja{height:6px;background:#2F6B4F}.cab{padding:18px 22px;border-bottom:1px solid #e6e9e3}.paso{font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:#2F6B4F;font-weight:700}h1{font-family:Montserrat,Arial,sans-serif;font-size:22px;margin:4px 0}.sub{color:#555;font-size:14px}.sec{padding:16px 22px;border-bottom:1px solid #eef0ea}.sec h2{font-family:Montserrat,Arial,sans-serif;font-size:16px;margin:0 0 6px}.ayuda{color:#666;font-size:13px;margin:4px 0 8px}.meta{display:block;color:#666;font-size:12px}.aviso{background:#FFF6DD;border-left:4px solid #E0A800;padding:8px 10px;font-size:13px;margin:8px 0}.okb{background:#E8F3EC;border-left:4px solid #2F6B4F;padding:8px 10px;font-size:13px;margin:8px 0}.errb{background:#FDECEA;border-left:4px solid #B00020;color:#7a0016;padding:8px 10px;font-size:13px;margin:8px 0}.item{border:1px solid #dde2d8;border-radius:8px;padding:8px 10px;margin:6px 0;overflow:hidden}.item .acc{float:right;display:flex;gap:6px}.item input[type=text]{width:100%;box-sizing:border-box;padding:6px;border:1px solid #cfd6c8;border-radius:6px;font:inherit;margin:6px 0 0}.bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0}.bar select{padding:7px;border:1px solid #cfd6c8;border-radius:6px;font:inherit;max-width:100%}.boton{background:#2F6B4F;color:#fff;border:0;border-radius:8px;padding:10px 18px;font-weight:700;cursor:pointer;font:inherit;font-weight:700}.boton:disabled{opacity:.5}.secb{background:#fff;border:1px solid #2F6B4F;color:#2F6B4F;border-radius:6px;padding:5px 10px;cursor:pointer;font:inherit}.x{background:#fff;border:1px solid #d9b3b3;color:#B00020;border-radius:6px;cursor:pointer;padding:4px 8px}.pie{position:fixed;left:0;right:0;bottom:0;background:#fff;border-top:1px solid #d9ded3;padding:10px 14px}.pie-i{max-width:980px;margin:0 auto;display:flex;gap:10px;align-items:center;flex-wrap:wrap}.pie input{width:190px;padding:8px;border:1px solid #cfd6c8;border-radius:6px;font:inherit}.pie .hint{flex:1 1 100%;font-size:13px;color:#555}.pie .hint.err{color:#B00020;font-weight:700}.msg{font-size:13px}';
  document.head.appendChild(css);
  var fonts = document.createElement('link'); fonts.rel = 'stylesheet'; fonts.href = 'https://fonts.googleapis.com/css2?family=Lato:wght@400;700&family=Montserrat:wght@600;700&display=swap'; document.head.appendChild(fonts);

  if (!D.ok) { app.innerHTML = '<div class=pagina><div class=errb>' + esc(D.error || 'No se pudo cargar la pantalla. Recargá la página; si sigue, avisá al equipo de TaloX.') + '</div></div>'; return; }

  var P = D.propuesta || {};
  var PZ = D.piezas || {};
  var M = D.menu || { etiquetas: [], experiencias: [], testimonios: [], consultores: [] };
  var SEL0 = D.sel || { ids: {}, justificaciones: {} };
  var ROLES = D.roles || {};
  var enviada = !!P.enviada_el;
  var J = SEL0.justificaciones || {};
  var ultimoMsg = '';
  var quitados = 0;

  var buscar = function (lista, id) { for (var i = 0; i < lista.length; i++) { if (lista[i].id === id) return lista[i]; } return null; };
  var ids = SEL0.ids || {};
  var sel = { consultores: [], testimonios: [], experiencias: [] };
  (ids.consultores || []).forEach(function (id) { var c = buscar(M.consultores, id); if (c) sel.consultores.push({ id: id, rol: ROLES[id] || c.rol || '' }); else quitados++; });
  (ids.testimonios || []).forEach(function (id) { if (buscar(M.testimonios, id)) sel.testimonios.push(id); else quitados++; });
  (ids.experiencias || []).forEach(function (id) { if (buscar(M.experiencias, id)) sel.experiencias.push(id); else quitados++; });

  var on = function (k) { return !!(PZ[k] && PZ[k].on); };
  var maxDe = function (k) { var m = PZ[k] && PZ[k].maximo; return m == null ? null : Number(m); };
  var NOM = { consultores: 'equipo', testimonios: 'testimonios', experiencias: 'experiencias' };
  var PIEZA = { consultores: 'equipo', testimonios: 'testimonios', experiencias: 'experiencias' };

  var RAMAS = [['estrategia', 'Estrategia'], ['personas', 'Personas'], ['trabajo', 'Trabajo'], ['transversal', 'Transversal']];
  var filt = { testimonios: { rama: '', et: '' }, experiencias: { rama: '', et: '' } };
  var etiquetasDe = function (rama) { return (M.etiquetas || []).filter(function (e) { return e.rama === rama; }); };
  var coincide = function (item, f) {
    if (f.et) return item.etiquetas.indexOf(f.et) !== -1;
    if (f.rama) { var cods = etiquetasDe(f.rama).map(function (e) { return e.codigo; }); return item.etiquetas.some(function (c) { return cods.indexOf(c) !== -1; }); }
    return false;
  };
  var cortar = function (s, n) { s = String(s || '').split('\n').join(' '); return s.length > n ? s.slice(0, n).trim() + '…' : s; };
  var txt = {
    experiencias: function (x) { return '<strong>' + esc(x.cliente) + '</strong> · ' + esc(cortar(x.proyecto, 90)) + (x.anio ? ' (' + esc(x.anio) + ')' : ''); },
    testimonios: function (x) { return '“' + esc(cortar(x.cita, 150)) + '”<span class=meta>' + esc(x.autor || '') + (x.organizacion ? (x.autor ? ' · ' : '') + esc(x.organizacion) : '') + '</span>'; }
  };
  var just = function (id) { var j = J[id]; return j && j.texto ? '<span class=meta>' + esc(j.texto) + (j.confianza ? ' (confianza ' + esc(j.confianza) + ')' : '') + '</span>' : ''; };

  var cuenta = function (k) { return sel[k].length; };
  // En equipo, testimonios y experiencias el maximo es solo lo que TaloX recomienda (el consultor decide).
  var contar = function (k) { var m = maxDe(PIEZA[k]); return cuenta(k) + (m != null ? ' · TaloX recomienda hasta ' + m : '') + ' elegidos'; };
  var sobran = function () { return 0; };

  var hay = function (k) { return on(PIEZA[k]); };

  var bloqueEquipo = function () {
    var h = '<div class=sec><h2>Equipo con roles <span class=meta style=display:inline>(' + contar('consultores') + ')</span></h2><p class=ayuda>Elegí quiénes integran el equipo y el rol de cada uno en esta propuesta. El orden de la lista es el orden en el documento. TaloX recomienda hasta ' + (maxDe('equipo') || 3) + ' personas para este tipo de propuesta; el consultor decide cuántas y quiénes.</p>';
    if (!sel.consultores.length) h += '<div class=aviso>Todavía no hay nadie elegido.</div>';
    sel.consultores.forEach(function (s, i) {
      var c = buscar(M.consultores, s.id); if (!c) return;
      h += '<div class=item><span class=acc>' + (enviada ? '' : '<button type=button class=secb' + at('data-a', 'subir') + at('data-i', i) + '>↑</button><button type=button class=secb' + at('data-a', 'bajar') + at('data-i', i) + '>↓</button><button type=button class=x' + at('data-a', 'qpers') + at('data-id', s.id) + '>×</button>') + '</span><strong>' + esc(c.nombre) + '</strong>' + just(s.id) + '<input type=text' + at('data-a', 'rol') + at('data-id', s.id) + at('value', s.rol) + at('placeholder', 'Rol en esta propuesta') + (enviada ? ' disabled' : '') + '></div>';
    });
    var libres = M.consultores.filter(function (c) { return !sel.consultores.some(function (s) { return s.id === c.id; }); });
    if (libres.length && !enviada) {
      h += '<div class=bar><select' + at('data-a', 'agpers') + '><option value=' + Q + Q + '>Agregar a una persona…</option>';
      libres.forEach(function (c) { h += '<option' + at('value', c.id) + '>' + esc(c.nombre) + (c.rol ? ' · ' + esc(c.rol) : '') + '</option>'; });
      h += '</select></div>';
    }
    return h + '</div>';
  };

  var bloqueLista = function (k, titulo, ayuda) {
    var h = '<div class=sec><h2>' + titulo + ' <span class=meta style=display:inline>(' + contar(k) + ')</span></h2><p class=ayuda>' + ayuda + '</p>';
    if (!sel[k].length) h += '<div class=aviso>No hay ninguno elegido.</div>';
    sel[k].forEach(function (id) {
      var x = buscar(M[k], id); if (!x) return;
      h += '<div class=item>' + (enviada ? '' : '<button type=button class=x style=float:right' + at('data-a', 'quitar') + at('data-t', k) + at('data-id', id) + '>×</button>') + txt[k](x) + just(id) + '</div>';
    });
    if (!enviada) {
      var f = filt[k];
      h += '<div class=bar><select' + at('data-a', 'rama') + at('data-t', k) + '><option value=' + Q + Q + '>Agregar otros: elegí el área…</option>';
      RAMAS.forEach(function (r) { h += '<option' + at('value', r[0]) + (f.rama === r[0] ? ' selected' : '') + '>' + r[1] + '</option>'; });
      h += '</select>';
      if (f.rama) {
        h += '<select' + at('data-a', 'et') + at('data-t', k) + '><option value=' + Q + Q + '>Todas las especialidades del área</option>';
        etiquetasDe(f.rama).forEach(function (e) { h += '<option' + at('value', e.codigo) + (f.et === e.codigo ? ' selected' : '') + '>' + esc(e.nombre) + '</option>'; });
        h += '</select>';
      }
      h += '</div>';
      if (f.rama) {
        var res = M[k].filter(function (x) { return sel[k].indexOf(x.id) === -1 && coincide(x, f); });
        if (!res.length) h += '<p class=ayuda>No hay más para esa selección.</p>';
        res.slice(0, 40).forEach(function (x) {
          h += '<div class=item><button type=button class=secb style=float:right' + at('data-a', 'agregar') + at('data-t', k) + at('data-id', x.id) + '>+ Agregar</button>' + txt[k](x) + '</div>';
        });
        if (res.length > 40) h += '<p class=ayuda>Hay ' + res.length + ' resultados; mostrando 40. Acotá con la especialidad.</p>';
      }
    }
    return h + '</div>';
  };

  // Qué falta para confirmar y qué botón tocar
  var falta = function () {
    var por = (document.getElementById('por') || {}).value || '';
    var m = [];
    ['consultores', 'testimonios', 'experiencias'].forEach(function (k) {
      if (!hay(k)) return;
      var s = sobran(k);
      if (s > 0) m.push('hay ' + s + ' de más en ' + NOM[k] + ' (máximo ' + maxDe(PIEZA[k]) + '): sacá ' + s + ' con la ×');
    });
    if (hay('consultores') && !sel.consultores.length) m.push('elegí al menos una persona del equipo');
    if (!por.trim()) m.push('escribí tu nombre');
    return m;
  };
  var pintarPie = function () {
    var h = document.getElementById('hint'); if (!h) return;
    var m = falta();
    var b = document.getElementById('confirmar');
    if (enviada) { h.className = 'hint'; h.textContent = 'Esta propuesta ya fue enviada: no se puede modificar.'; if (b) b.disabled = true; return; }
    if (m.length) { h.className = 'hint err'; h.textContent = 'Falta: ' + m.join('; ') + '.'; if (b) b.disabled = true; }
    else { h.className = 'hint'; h.innerHTML = 'Todo listo. Tocá <strong>✓ Confirmar equipo y antecedentes</strong>: después sigue el presupuesto y te aviso en el muro de TaloX.'; if (b) b.disabled = false; }
  };

  var pintar = function () {
    var h = '<div class=pagina><div class=tarjeta><div class=franja></div><div class=cab><div class=paso>TaloX-Com · Equipo y antecedentes</div><h1>' + esc(P.titulo || 'Propuesta comercial') + '</h1><div class=sub>Cliente: <strong>' + esc(P.cliente || '') + '</strong></div></div>';
    h += '<div class=sec>';
    if (P.antecedentes_confirmados_el) h += '<div class=okb>Ya confirmaste esta selección. Podés ajustarla y volver a confirmar.</div>';
    else if (SEL0.origen === 'agente') h += '<div class=aviso>TaloX eligió esta selección para esta propuesta (el motivo figura debajo de cada ítem). Revisala y confirmala.</div>';
    else h += '<div class=aviso>Esta es una selección inicial por reglas (más recientes y afines al servicio). Ajustala a mano o pedile a TaloX una sugerencia con el lead y las fuentes.</div>';
    if (quitados) h += '<div class=aviso>' + quitados + ' ítem(s) de la selección anterior ya no están disponibles y se quitaron.</div>';
    if (!enviada) h += '<div class=bar><button type=button class=secb' + at('data-a', 'sugerir') + '>Pedir sugerencia a TaloX</button><span class=msg id=sug_msg>' + esc(ultimoMsg) + '</span></div>';
    h += '<p class=ayuda>Qué piezas aplican se define en Estructura y alcance (las apagadas no se muestran).</p></div>';
    var alguna = false;
    if (hay('consultores')) { h += bloqueEquipo(); alguna = true; }
    if (hay('testimonios')) { h += bloqueLista('testimonios', 'Testimonios', 'Aparecen en una página de la parte corporativa. TaloX recomienda hasta ' + (maxDe('testimonios') || 5) + ': podés agregar o quitar los que quieras.'); alguna = true; }
    if (hay('experiencias')) { h += bloqueLista('experiencias', 'Experiencias', 'Aparecen en la parte corporativa. TaloX recomienda hasta ' + (maxDe('experiencias') || 8) + ': podés agregar o quitar los que quieras.'); alguna = true; }
    if (!alguna) h += '<div class=sec><div class=aviso>Ninguna de estas piezas está encendida para esta propuesta. Confirmá para seguir.</div></div>';
    h += '</div></div><div class=pie><div class=pie-i><div id=hint class=hint></div><input type=text id=por placeholder="tu nombre"><span class=msg id=estado></span><span style=flex:1></span><button type=button class=boton id=confirmar>✓ Confirmar equipo y antecedentes</button></div></div>';
    var porPrev = (document.getElementById('por') || {}).value;
    app.innerHTML = h;
    var por = document.getElementById('por'); por.value = porPrev != null ? porPrev : (P.solicitante_nombre || '');
    por.addEventListener('input', pintarPie);
    document.getElementById('confirmar').addEventListener('click', confirmar);
    pintarPie();
  };

  var estado = function (t, ok) { var e = document.getElementById('estado'); if (e) { e.className = 'msg ' + (ok ? '' : 'err'); e.textContent = t; } };

  var pantallaHecho = function () {
    var Q = String.fromCharCode(34);
    var partes = [];
    if (hay('consultores')) partes.push(sel.consultores.length + ' persona(s) del equipo');
    if (hay('testimonios')) partes.push(sel.testimonios.length + ' testimonio(s)');
    if (hay('experiencias')) partes.push(sel.experiencias.length + ' experiencia(s)');
    app.innerHTML = '<div class=pagina><div class=tarjeta><div class=franja></div><div style=' + Q + 'text-align:center;padding:56px 24px 40px' + Q + '><div style=' + Q + 'width:64px;height:64px;border-radius:50%;background:#3d6650;color:#fff;font-size:34px;line-height:64px;margin:0 auto 18px' + Q + '>\u2713</div>' +
      '<h2 style=' + Q + 'font-size:22px;margin:0 0 8px' + Q + '>Equipo y antecedentes confirmados</h2>' +
      '<p style=' + Q + 'max-width:560px;margin:10px auto 0;line-height:1.6;font-size:15px' + Q + '>Sigue el presupuesto: TaloX te avisa en el muro cuando est\u00e9 para revisar. Pod\u00e9s cerrar esta p\u00e1gina.</p>' +
      (partes.length ? '<p style=' + Q + 'max-width:560px;margin:18px auto 0;line-height:1.6' + Q + '><strong>Qued\u00f3 confirmado:</strong> ' + esc(partes.join(', ')) + '.</p>' : '') +
      (enviada ? '' : '<p style=' + Q + 'margin-top:26px' + Q + '><button type=button class=secb data-a=seguir>Cambiar la selecci\u00f3n</button></p>') +
      '</div></div></div>';
    window.scrollTo(0, 0);
  };

  var confirmar = function () {
    var m = falta(); if (m.length) { estado('Falta: ' + m.join('; ') + '.', false); return; }
    var b = document.getElementById('confirmar'); b.disabled = true; estado('Guardando…', true);
    var body = { propuesta_id: P.id, por: document.getElementById('por').value.trim(), consultores: sel.consultores.map(function (s) { return { id: s.id, rol: s.rol }; }), testimonios: sel.testimonios, experiencias: sel.experiencias };
    fetch(WH + '/com-propuesta-equipo-guardar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        if (r && r.ok) { estado('Listo. Sigue el presupuesto: TaloX te avisa en el muro cuando esté para revisar. Podés cerrar esta página.', true); P.antecedentes_confirmados_el = new Date().toISOString(); b.disabled = false; pantallaHecho(); }
        else { estado((r && r.error) || 'No se pudo guardar.', false); b.disabled = false; }
      })
      .catch(function () { estado('Error de red. Probá de nuevo.', false); b.disabled = false; });
  };

  app.addEventListener('click', function (e) {
    var t = e.target; var d = t.dataset || {};
    if (enviada || !d.a) return;
    if (d.a === 'seguir') { pintar(); return; }
    if (d.a === 'sugerir') {
      var mm = document.getElementById('sug_msg'); t.disabled = true;
      if (mm) mm.textContent = 'TaloX está eligiendo… puede tardar hasta un minuto.';
      fetch(WH + '/com-antecedentes-sugerir', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ propuesta_id: P.id, foco: '' }) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!j || !j.ok || !j.antecedentes) { ultimoMsg = 'No se pudo sugerir: ' + ((j && j.error) || 'respuesta vacía') + '. Quedó la selección anterior.'; pintar(); return; }
          var a = j.antecedentes; SEL0 = a; J = a.justificaciones || {}; quitados = 0;
          sel.consultores = (a.ids.consultores || []).filter(function (id) { return buscar(M.consultores, id); }).map(function (id) { return { id: id, rol: ROLES[id] || buscar(M.consultores, id).rol || '' }; });
          sel.testimonios = (a.ids.testimonios || []).filter(function (id) { return buscar(M.testimonios, id); });
          sel.experiencias = (a.ids.experiencias || []).filter(function (id) { return buscar(M.experiencias, id); });
          ultimoMsg = j.nota ? 'Listo. Nota de TaloX: ' + j.nota : 'Listo.'; pintar();
        })
        .catch(function () { ultimoMsg = 'No se pudo conectar. Probá de nuevo.'; pintar(); });
      return;
    }
    if (d.a === 'quitar') { sel[d.t] = sel[d.t].filter(function (x) { return x !== d.id; }); pintar(); }
    else if (d.a === 'agregar') { if (sel[d.t].indexOf(d.id) === -1) sel[d.t].push(d.id); pintar(); }
    else if (d.a === 'qpers') { sel.consultores = sel.consultores.filter(function (s) { return s.id !== d.id; }); pintar(); }
    else if (d.a === 'subir' || d.a === 'bajar') {
      var i = Number(d.i), j2 = d.a === 'subir' ? i - 1 : i + 1;
      if (j2 >= 0 && j2 < sel.consultores.length) { var tmp = sel.consultores[i]; sel.consultores[i] = sel.consultores[j2]; sel.consultores[j2] = tmp; pintar(); }
    }
  });
  app.addEventListener('change', function (e) {
    var t = e.target; var d = t.dataset || {};
    if (!d.a) return;
    if (d.a === 'rama') { filt[d.t].rama = t.value; filt[d.t].et = ''; pintar(); }
    else if (d.a === 'et') { filt[d.t].et = t.value; pintar(); }
    else if (d.a === 'agpers' && t.value) { var c = buscar(M.consultores, t.value); if (c) sel.consultores.push({ id: c.id, rol: ROLES[c.id] || c.rol || '' }); pintar(); }
  });
  app.addEventListener('input', function (e) {
    var t = e.target; var d = t.dataset || {};
    if (d.a === 'rol') { sel.consultores.forEach(function (s) { if (s.id === d.id) s.rol = t.value; }); }
  });

  pintar();
})();
