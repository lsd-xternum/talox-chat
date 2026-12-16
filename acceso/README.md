# Acceso a las pantallas y acciones de TaloX en n8n

Regla: **todo webhook de n8n que use un consultor (una pantalla o un botón) nace con la puerta de acceso**. No hay webhooks de consultor abiertos.

## Por qué así

n8n entrega sus páginas aisladas (CSP `sandbox` sin `allow-same-origin`): no guardan cookies ni pueden leer la sesión del muro. Por eso la identidad viaja como un **pase de pantalla**:

1. El muro abre toda pantalla de n8n a través de `acceso/ir.html?a=<url>` (index.html reescribe esos enlaces solo).
2. `ir.html` pide un pase a la función `talox-pase` con la sesión de Google del consultor (dominio **xternum**.com) y abre la pantalla con `?tx=<pase>`. El pase dura 12 horas y vive en `pases_pantalla` (solo service_role).
3. La página carga `acceso/pantalla.js` al principio del `<head>`. Ese script agrega el pase a todo pedido que la pantalla haga a n8n (fetch, XHR, enlaces, formularios, ventanas). La navegación por código usa `window.taloxConPase(url)`.
4. Cada webhook llama a `talox-autorizar` con la credencial de servicio de Supabase y recibe `{autorizado, email, nombre}`. Acepta la sesión (`Authorization: Bearer`, lo que manda el muro) o el pase (`tx`).

## Cómo se arma un webhook nuevo

Con `herramientas/puerta_acceso.py` (genera las operaciones de `update_workflow`):

```
Webhook → Autorizar (x) → ¿Autorizado? (x) ─ sí → Entrada (x) → lo que hacía el webhook
                                         └ no → Sin sesión (x)
```

- **Autorizar (x)**: HTTP POST a `talox-autorizar`, credencial `Supabase xternum-conocimiento (LSD)`, `onError: continueRegularOutput`, cuerpo `{ sesion: headers.authorization, pase: query.tx }`.
- **Entrada (x)**: Code `return $('<webhook>').all();` (el resto del flujo ve el pedido original).
- **Sin sesión (x)** según el tipo:
  - pantalla (GET que sirve HTML): página "Abrí esta pantalla desde TaloX" con el botón a `ir.html`.
  - acción con nodo de respuesta: 401 `{ ok:false, error:'sin_acceso', mensaje }`.
  - acción en modo `lastNode`: Code que devuelve ese mismo objeto.
- Toda respuesta HTML de una pantalla inyecta `acceso/pantalla.js` con `.replace(/<head([^>]*)>/i, ...)`.
- Si un flujo llama por HTTP a otro webhook de consultor, reenvía el `tx` que recibió.
- La identidad para registrar quién hizo algo sale de `Autorizar (x)` (`email`, `nombre`), nunca del cuerpo que manda la pantalla.

Pruebas mínimas antes de publicar: sin pase (debe dar la página de acceso o 401 sin ejecutar nada) y con un pase de prueba en `pases_pantalla` (debe servir la pantalla con `pantalla.js`). El pase de prueba se borra al terminar.

## Qué no lleva esta puerta

Los webhooks que no usa un consultor: los que llaman otros flujos o funciones de la base (`ruta-avance`, especialistas, `com-fotos-equipo`, sincronizaciones) y los de Slack. Esos se protegen con una clave interna o la firma de Slack (pendiente).
