// Tiempo activo en cada pantalla de TaloX (chat y pantallas donde el consultor decide).
// Sirve para mejorar TaloX y medir el ahorro de tiempo, no para evaluar personas.
//
// Cuenta tiempo ACTIVO: pestaña visible y alguna interacción (mouse, teclado, scroll, toque) en el último minuto.
// También cuenta el tiempo total con la pantalla abierta y visible. Una fila por visita en Supabase (uso_pantalla).
// Se manda el acumulado de la visita (no incrementos), así repetir un envío nunca suma doble.
//
// Uso:
//   - Pantallas de n8n: se carga solo desde acceso/pantalla.js (o revisor/aviso.js) y se identifica por la ruta del webhook, los parámetros
//     de la URL (pedido_id, solicitud_id, propuesta_id, token) y el campo "por" si el consultor lo completó.
//   - Chat: TaloXTiempo.iniciar({ pantalla: 'chat', token: function () { return jwtDeLaSesion; } })
(function () {
  if (window.TaloXTiempo) return;
  var SB = 'https://afukapkxnllsqbrmjbig.supabase.co';
  var KEY = 'sb_publishable_djDzMqWfJl-G3tXL0C4ayg_ZNFB7o-D';
  var TICK = 5;            // segundos entre mediciones
  var ENVIAR_CADA = 30;    // segundos entre envíos mientras la pantalla se usa
  var VENTANA_ACTIVA = 60; // segundos desde la última interacción para seguir contando como activo

  var visita = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
  var cfg = null, activos = 0, totales = 0, ultimaInteraccion = Date.now(), desdeEnvio = 0, enviado = { a: -1, t: -1 }, timer = null;

  function consulta() {
    var q = {}; (location.search || '').replace(/^\?/, '').split('&').forEach(function (kv) { if (!kv) return; var p = kv.split('='); try { q[decodeURIComponent(p[0])] = decodeURIComponent((p[1] || '').replace(/\+/g, ' ')); } catch (e) {} });
    return q;
  }
  function nombrePantalla(q) {
    var seg = (location.pathname || '').split('/').filter(Boolean).pop() || 'pantalla';
    seg = seg.replace(/\.html?$/, '');
    return q.paso ? seg + ':' + q.paso : seg;
  }
  function ids(q) {
    var D = window.__DATOS__ || {}, P = D.pedido || {};
    return {
      pedido_id: q.pedido_id || P.pedido_id || D.pedido_id || '',
      solicitud_id: q.solicitud_id || D.solicitud_id || '',
      propuesta_id: q.propuesta_id || D.propuesta_id || (D.propuesta && D.propuesta.id) || '',
      token: q.token || q.t || ''
    };
  }
  function quienEs() {
    var el = document.getElementById('por') || document.getElementById('por-g');
    var v = el && el.value ? String(el.value).trim() : '';
    if (v) return v;
    try { return localStorage.getItem('talox_por') || ''; } catch (e) { return ''; }
  }
  function cuerpo() {
    var q = consulta(), i = ids(q);
    return {
      visita_id: visita, pantalla: (cfg && cfg.pantalla) || nombrePantalla(q),
      pedido_id: (cfg && cfg.pedido_id) || i.pedido_id, solicitud_id: (cfg && cfg.solicitud_id) || i.solicitud_id,
      propuesta_id: (cfg && cfg.propuesta_id) || i.propuesta_id, token: i.token,
      por: quienEs(), segundos_totales: totales, segundos_activos: activos
    };
  }
  function enviar(final) {
    if (totales === 0 || (enviado.a === activos && enviado.t === totales)) return;
    enviado = { a: activos, t: totales }; desdeEnvio = 0;
    var jwt = null; try { jwt = cfg && cfg.token ? cfg.token() : null; } catch (e) {}
    try {
      fetch(SB + '/rest/v1/rpc/uso_pantalla_latido', {
        method: 'POST', keepalive: true,
        headers: jwt ? { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + jwt } : { 'Content-Type': 'application/json', apikey: KEY },
        body: JSON.stringify({ p: cuerpo() })
      }).catch(function () { enviado = { a: -1, t: -1 }; });
    } catch (e) {}
  }
  function tick() {
    if (document.hidden) return;
    totales += TICK; desdeEnvio += TICK;
    if (Date.now() - ultimaInteraccion <= VENTANA_ACTIVA * 1000) activos += TICK;
    if (desdeEnvio >= ENVIAR_CADA) enviar(false);
  }
  function interaccion() { ultimaInteraccion = Date.now(); }

  function iniciar(opciones) {
    if (timer) return;
    cfg = opciones || {};
    ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'click', 'input'].forEach(function (ev) { window.addEventListener(ev, interaccion, { passive: true, capture: true }); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) enviar(true); else interaccion(); });
    window.addEventListener('pagehide', function () { enviar(true); });
    timer = setInterval(tick, TICK * 1000);
  }

  // Asocia la visita en curso a un pedido (por ejemplo una consulta al Arquitecto Jefe lanzada desde el chat).
  function asociar(datos) {
    cfg = cfg || {};
    if (datos && datos.pedido_id) cfg.pedido_id = datos.pedido_id;
    enviado = { a: -1, t: -1 }; enviar(false);
  }

  window.TaloXTiempo = { iniciar: iniciar, asociar: asociar };
  // Las pantallas de n8n no llaman a nada: al cargar este script empiezan solas. El chat lo inicia con su sesión.
  if (!window.__TALOX_TIEMPO_MANUAL__) iniciar({});
})();
