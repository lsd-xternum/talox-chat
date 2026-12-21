# Pantallas de decisión (HITL) de TaloX

`puertas/` tiene el código del nodo «Armar pagina» de las puertas del motor de rutas en n8n:

- `00d-armar-pagina.js`: puerta de datos (flujo «TaloX - 00d Puerta de datos»), antes HITL 1.
- `00e-armar-pagina.js`: puerta de revisión (flujo «TaloX - 00e Puerta de revisión»), antes HITL 2.

Llevan el diseño, la estructura y los textos de las pantallas originales (`originales/`, copiadas de los flujos 02, 03 y 06 antes de su retiro), adaptados a los datos del motor. Cargan los mismos scripts compartidos: `hitl1/archivos.js`, `revisor/textos.js`, `revisor/dialogos.js`, `revisor/hitl-dialogos.js` y `revisor/avisos-hitl.js`.

Regla: una pantalla no se reemplaza sin trasladar su diseño, sus textos y su uso. Si cambia una puerta, se cambia acá y en el nodo de n8n.
