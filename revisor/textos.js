// Textos y vocabulario comunes de TODAS las pantallas de TaloX (revisor de plantillas, especialistas, pedido, HITL 1 y 2, encuadre de propuesta).
// Lo que se repite en varias pantallas se redacta una sola vez aquí; cada pantalla lo usa y no inventa su propia versión.
//
// GLOSARIO (usar siempre estas palabras, con este sentido):
//   plantilla     El documento modelo en Google Docs, con campos {{así}} que TaloX completa.
//   entregable    El documento que TaloX produce a partir de una plantilla, para un cliente o para uso interno.
//   contrato      La ficha que explica a TaloX cómo completar cada campo de una plantilla (se revisa en el revisor de plantillas).
//   campo         Cada {{etiqueta}} de la plantilla. Bloque: sección que se repite. Tabla: tabla que TaloX completa con filas.
//   instrucción   Lo que se le explica a TaloX para que redacte un campo, un bloque o una tabla. (No: consigna, pauta, "instrucción metodológica".)
//   validar       Revisar un campo, bloque o tabla y darlo por correcto. Aprobar: publicar la plantilla en el catálogo de TaloX.
//   alta          El registro de dónde se ofrece una plantilla (producto, especialista, área, descripción).
//   especialista  El flujo de TaloX que redacta un tipo de entregable.
//   pedido        Lo que el consultor le pide a TaloX: un producto con sus entregables. (No: solicitud.) "Encargo" es el trabajo que contrató el cliente.
//   insumos       Material de entrada (documentos del cliente, datos del pedido, trabajo validado).
// TRATO: de tú, sin voseo ("revisa", "elige", "escribe"), "aquí" y no "acá". Marca: <b>XTERNUM</b> siempre en mayúsculas y negrita.
// MENSAJES: un error dice qué no se pudo hacer, por qué (si se sabe) y qué hacer después. Los resultados van en minúsculas tras la primera palabra:
//   "Plantilla aprobada", "Pedido cancelado" (no "Plantilla Aprobada").
(function () {
  if (window.TaloXTextos) return;
  var CLAVE = 'talox_nombre';          // una sola clave para el nombre de quien revisa, en todas las pantallas
  var CLAVE_VIEJA = 'talox_revisor';   // la que usaba el revisor de plantillas antes de unificar

  function leerNombre() {
    try { return localStorage.getItem(CLAVE) || localStorage.getItem(CLAVE_VIEJA) || ''; } catch (e) { return ''; }
  }
  function guardarNombre(v) {
    try { localStorage.setItem(CLAVE, v || ''); } catch (e) {}
  }

  window.TaloXTextos = {
    marca: '<b>XTERNUM</b>',
    etiquetaNombre: 'Tu nombre',
    pedirNombre: '¿Quién lo hace? Escribe tu nombre: queda registrado junto a lo que validas o apruebas.',
    nombre: leerNombre,
    guardarNombre: guardarNombre,
    // "No se pudo <acción>: <motivo>. Si se repite, avisa al equipo de TaloX."
    error: function (accion, detalle) {
      var d = String(detalle == null ? '' : detalle).trim();
      if (!d || /^error del servidor$/i.test(d)) d = 'no hubo respuesta del servidor';
      else if (/failed to fetch|networkerror|load failed/i.test(d)) d = 'no hubo conexión con TaloX';
      var base = 'No se pudo ' + accion + ': ' + d.replace(/\.+$/, '') + '.';
      return /recarga/i.test(d) ? base : base + ' Si se repite, avisa al equipo de TaloX.';
    }
  };
})();
