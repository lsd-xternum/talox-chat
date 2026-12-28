// Textos de las pantallas HITL 1 y HITL 2. Esas pantallas las genera el flujo de n8n con su propio HTML; en vez de reescribirlo
// aquí se unifica lo que ve el consultor (vocabulario del glosario de textos.js: pedido, entregable, instrucción; trato de tú; errores con salida).
// Cada entrada cambia un texto exacto de la pantalla; lo que no figura aquí no se toca. Si la pantalla cambia su redacción, esa línea deja de aplicar y el texto original sigue viéndose.
(function () {
  var TX = window.TaloXTextos || { error: function (a, d) { return 'No se pudo ' + a + (d ? ': ' + d : '.') + ' Si se repite, avisa al equipo de TaloX.'; } };

  var EXACTO = {
    // cabecera
    'XTERNUM · Validación de Encuadre': 'XTERNUM · Encuadre del pedido',
    'XTERNUM · Revisión Final': 'XTERNUM · Revisión del borrador',
    'Triage y Encuadre · Validación Metodológica': 'Encuadre del pedido · Validación',
    'Aseguramiento de Calidad · Revisión Final': 'Revisión del borrador',
    // HITL 1
    'Diagnóstico y Resumen del Encargo': 'Resumen del pedido',
    'Síntesis ejecutiva de la necesidad interpretada desde Asana y Slack.': 'Lo que TaloX entendió del pedido, a partir de Asana y Slack.',
    '✓ Encuadre Metodológico Inicial Óptimo': '✓ Sin observaciones',
    'La solicitud cuenta con los elementos necesarios para activar la redacción técnica sin discrepancias detectadas.': 'El pedido tiene todo lo necesario para empezar a redactar; TaloX no detectó problemas.',
    'Resumen Ejecutivo para el Consultor': 'Resumen para el consultor',
    'Enrutamiento Técnico del Especialista': 'Servicio y especialistas',
    'Clasificación oficial del catálogo y agentes técnicos asignados para la ejecución.': 'Qué servicio del catálogo se aplica y qué especialistas lo producen.',
    'Servicio Oficial': 'Servicio',
    'Pipeline Técnico': 'Especialistas, en orden',
    'Objetivo Concreto': 'Objetivo del trabajo',
    'Auditor de Calidad:': 'Auditor de calidad:',
    'Insumos y Materia Prima (Google Drive)': 'Insumos de Google Drive',
    'Clasifica cada archivo como Documento Principal, Documento de Contexto, o descártalo si no aplica:': 'Elige cómo usar cada archivo: documento principal, documento de contexto, o no incluirlo.',
    'Clasificación:': 'Cómo usarlo:',
    '🎯 Documento Principal': '🎯 Documento principal',
    '📚 Doc de Contexto': '📚 Documento de contexto',
    '📂 Sin documentos localizados en Google Drive': '📂 No se encontraron documentos en Google Drive',
    'No se encontraron archivos en las carpetas de este cliente/proyecto. Puedes avanzar si el entregable se redactará con investigación pública/autónoma, o subir la documentación a Drive y solicitar un re-triage con el botón inferior.': 'No hay archivos en las carpetas de este cliente o proyecto. Puedes continuar si TaloX va a investigar por su cuenta, o subir los documentos a Drive y pedir una nueva clasificación con el botón de abajo.',
    'Esquema y Variables de Trabajo': 'Datos del entregable',
    'Parámetros clave identificados para la matriz o entregable final:': 'Datos clave que TaloX usará en el entregable. Corrígelos si hace falta:',
    'No se requieren variables fijas adicionales para este servicio.': 'Este servicio no necesita datos adicionales.',
    'Variables transversales identificadas:': 'Otros datos identificados:',
    'Instrucciones Adicionales para el Especialista (Opcional)': 'Instrucciones adicionales para el especialista (opcional)',
    'Añade directivas metodológicas o enfoques clave antes de lanzar la redacción:': 'Añade indicaciones o enfoques clave antes de que empiece la redacción:',
    '🔄 Re-clasificar con Feedback': '🔄 Clasificar de nuevo',
    '✕ Cancelar Encargo': '✕ Cancelar pedido',
    '✓ Aprobar y Lanzar Especialistas': '✓ Aprobar y empezar la redacción',
    'Enviando aprobación...': 'Aprobando...',
    'Enviando feedback a IA...': 'Enviando tu indicación...',
    'Cancelando solicitud...': 'Cancelando el pedido...',
    '¡Encuadre Aprobado!': '¡Encuadre aprobado!',
    'La configuración metodológica ha sido validada y se ha notificado al orquestador para activar el pipeline de especialistas.': 'Listo: TaloX empieza a redactar el entregable. Podrás revisar el borrador cuando esté listo.',
    '¡Solicitud de Ajuste Enviada!': '¡Indicación enviada!',
    'Solicitud Cancelada': 'Pedido cancelado',
    'El encargo ha quedado detenido definitivamente sin activar especialistas ni consumir ejecuciones posteriores.': 'El pedido quedó detenido: TaloX no redactará nada más para él.',
    // HITL 2
    'Revisión Documental Completa': 'Revisión del documento',
    'El entregable extenso ha sido redactado y auditado. Procede a revisarlo directamente en su entorno nativo de Google Docs para ver el formato final, usar comentarios o control de cambios.': 'El entregable ya está redactado y auditado. Revísalo en Google Docs, donde ves el formato final y puedes usar comentarios o control de cambios.',
    'Resumen Ejecutivo del Documento': 'Resumen del documento',
    'Documento extenso listo para revisión.': 'Documento listo para revisión.',
    'Documento Borrador Generado': 'Borrador generado',
    'Abrir Borrador en Google Docs ↗': 'Abrir el borrador en Google Docs ↗',
    'Al aprobarlo en la barra inferior, el sistema le quitará la marca de agua y lo moverá a entregables finales.': 'Al aprobarlo con el botón de abajo, TaloX le quita la marca de agua y lo mueve a entregables finales.',
    'Inspección y Edición Directa': 'Revisión y edición',
    'Artefacto de formato ágil. Edita el texto directamente en las cajas y aprueba para inyectarlo en su plantilla final.': 'Edita el texto directamente en las cajas; al aprobar, TaloX lo coloca en la plantilla.',
    'Tablas Dinámicas y Matrices Metodológicas': 'Tablas',
    'Matrices estructuradas compiladas por el especialista técnico para inyección en el entregable:': 'Tablas que armó el especialista y que irán en el entregable:',
    '🛡️ Control de Calidad y Auditoría XTERNUM': '🛡️ Auditoría de calidad',
    '🔄 Re-iterar con IA': '🔄 Redactar de nuevo',
    '✕ Cancelar / Frenar Publicación': '✕ Frenar la publicación',
    '✓ Aprobar y Publicar Entregable Final': '✓ Aprobar y publicar el entregable',
    'Iterando...': 'Pidiendo una nueva redacción...',
    '¡Entregable Publicado!': '¡Entregable publicado!',
    'La revisión ha concluido. El documento final fue guardado en la carpeta de cuarentena y el encargo cerrado con éxito.': 'La revisión terminó. El documento final se guardó en la carpeta de cuarentena y el pedido se cerró con éxito.',
    '¡Iteración Solicitada!': '¡Cambios pedidos!',
    'Publicación Abortada': 'Publicación frenada',
    'El entregable fue detenido. No se marcará como publicado.': 'El entregable quedó detenido y no se marca como publicado.',
    // avisos (alert)
    'Por favor ingresa una indicación de ajuste para que la IA pueda re-clasificar el encargo.': 'Escribe qué quieres corregir para que TaloX pueda clasificar el pedido de nuevo.',
    'Por favor ingresa una indicación de ajuste para que la IA pueda re-escribir el borrador.': 'Escribe qué quieres cambiar para que TaloX pueda redactar de nuevo el borrador.',
    'Error al aprobar en el servidor.': TX.error('aprobar el entregable', ''),
    'Error al iterar en el servidor.': TX.error('pedir una nueva redacción', ''),
    'Error al cancelar en el servidor.': TX.error('frenar la publicación', '')
  };
  // Textos que cambian solo al principio (el resto es dato de cada pedido)
  var PREFIJO = [
    ['⚠️ Diagnóstico y Observaciones de Triage', '⚠️ Observaciones de TaloX sobre el pedido'],
    ['Criterio IA: ', 'Por qué lo sugiere TaloX: '],
    ['Score: ', 'Puntaje: '],
    ['El feedback ha sido remitido al agente de Triage para re-clasificar el encargo considerando: ', 'TaloX volverá a clasificar el pedido teniendo en cuenta: '],
    ['El agente técnico volverá a redactar el contenido considerando: ', 'El especialista volverá a redactar teniendo en cuenta: ']
  ];
  var PLACEHOLDER = {
    '¿Re-clasificar con IA? Ej: No es análisis de escenarios, clasificar como perfil de cargo...': '¿Quieres que TaloX clasifique el pedido de nuevo? Cuéntale qué corregir. Ej: no es análisis de escenarios, es un perfil de cargo.',
    '¿Reescribir con IA? Ej: Bajar un poco el tono formal, o detallar más la etapa 2...': '¿Quieres que TaloX redacte de nuevo? Cuéntale qué cambiar. Ej: bajar el tono formal, o detallar más la etapa 2.'
  };

  function limpio(t) { return String(t).replace(/\s+/g, ' ').trim(); }
  function texto(t) {
    var c = limpio(t);
    // La guía de la pantalla nombra el botón con su rótulo anterior
    if (c.indexOf('«Re-iterar con IA»') > -1) return t.replace('«Re-iterar con IA»', '«Redactar de nuevo»');
    if (EXACTO.hasOwnProperty(c)) return EXACTO[c];
    for (var i = 0; i < PREFIJO.length; i++) if (c.indexOf(PREFIJO[i][0]) === 0) return PREFIJO[i][1] + c.slice(PREFIJO[i][0].length);
    // Identificadores internos de n8n (16 letras/números): no le dicen nada al consultor
    var e = /^(\d+)\. [A-Za-z0-9]{16}$/.exec(c);
    if (e) return 'Paso ' + e[1];
    if (/^[A-Za-z0-9]{16}$/.test(c)) return 'asignado';
    var m = /^Error en el envío: (.*)$/.exec(c);
    if (m) return TX.error('enviar tu respuesta', m[1]);
    return t;
  }
  window.TaloXTextosHitl = { texto: texto };

  var trabajando = false;
  function aplicar() {
    if (trabajando) return;
    trabajando = true;
    try {
      var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
      var nodos = [], n;
      while ((n = w.nextNode())) { if (n.parentNode && !/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName)) nodos.push(n); }
      nodos.forEach(function (x) {
        var nuevo = texto(x.nodeValue);
        if (nuevo !== x.nodeValue) { var lead = (x.nodeValue.match(/^\s*/) || [''])[0], trail = (x.nodeValue.match(/\s*$/) || [''])[0]; x.nodeValue = lead + nuevo + trail; }
      });
      document.querySelectorAll('[placeholder]').forEach(function (e) { var p = limpio(e.getAttribute('placeholder')); if (PLACEHOLDER[p]) e.setAttribute('placeholder', PLACEHOLDER[p]); });
      var t = texto(document.title); if (t !== document.title) document.title = t;
    } finally { trabajando = false; }
  }
  aplicar();
  try { new MutationObserver(function () { aplicar(); }).observe(document.body, { childList: true, subtree: true, characterData: true }); } catch (e) {}
})();

// Pantallas HITL 1 y HITL 2 (generadas por los flujos 02 y 03 de n8n): sustituye los cuadros del navegador por los avisos propios de TaloX.
// No reescribe la lógica de las pantallas: muestra el aviso o la pregunta con dialogos.js y, una vez respondida, llama a la función original
// de la página con la respuesta ya resuelta. Requiere cargar antes dialogos.js. Si algo no está, la página sigue con sus cuadros nativos.
(function () {
  var D = window.TaloXDialogo;
  if (!D) return;

  // Los avisos (alert) no devuelven nada, así que se pueden reemplazar directamente
  window.alert = function (texto) { D.aviso(window.TaloXTextosHitl ? window.TaloXTextosHitl.texto(String(texto == null ? '' : texto)) : String(texto == null ? '' : texto)); };

  // Ejecuta la función original de la página con un confirm/prompt ya respondido
  function conRespuesta(nombre, valor, fn) {
    var orig = window[nombre];
    window[nombre] = function () { return valor; };
    try { fn(); } finally { window[nombre] = orig; }
  }

  var originales = {
    enviarAprobacion: window.enviarAprobacion,
    cancelarEncargo: window.cancelarEncargo
  };

  // Aprobar con HITL 1: si no hay ningún archivo seleccionado, la página pregunta si continuar sin insumos del cliente
  if (typeof originales.enviarAprobacion === 'function') {
    window.enviarAprobacion = function () {
      // Las puertas del motor validan primero lo obligatorio (plantilla, datos, nivel): así el aviso de lo que falta llega antes que la pregunta por los archivos.
      if (typeof window.validarAntesDeAprobar === 'function' && !window.validarAntesDeAprobar()) return;
      var sels = document.querySelectorAll('.selector-rol-archivo');
      var alguno = Array.prototype.some.call(sels, function (s) { return s.value !== 'omitir'; });
      if (sels.length > 0 && !alguno) {
        D.confirmar('No elegiste ningún archivo de Google Drive.\n¿Quieres continuar sin insumos del cliente? TaloX investigará y redactará por su cuenta.', { si: 'Continuar sin insumos', no: 'Volver' }).then(function (ok) {
          if (ok) conRespuesta('confirm', true, originales.enviarAprobacion);
        });
        return;
      }
      originales.enviarAprobacion();
    };
  }

  // Cancelar: la página pide el motivo; vacío es válido (la página pone un motivo por defecto), cancelar el cuadro no envía nada
  if (typeof originales.cancelarEncargo === 'function') {
    window.cancelarEncargo = function () {
      var etiqueta = document.querySelector('.boton-rechazo');
      var texto = etiqueta && /publicaci/i.test(etiqueta.textContent) ? 'Cuenta por qué frenas la publicación (opcional).' : 'Cuenta brevemente por qué cancelas este pedido (opcional).';
      D.pedirTexto(texto, { etiqueta: 'Motivo', si: 'Confirmar', no: 'Volver' }).then(function (m) {
        if (m === null) return;
        conRespuesta('prompt', m, originales.cancelarEncargo);
      });
    };
  }
})();
