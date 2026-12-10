# Pantalla del encuadre (TaloX-Com)

Codigo del cliente de la pantalla de encuadre y presupuesto. Lo sirve GitHub Pages y lo carga el flujo
"TaloX-Com - 01 HITL-C Encuadre de propuesta" (nodo "Ensamblar pantalla") con `<script src=.../encuadre/pN.js?v=N>`.

- p0: pantalla principal (encuadre, tipo, opciones, presupuesto por capitulos, trabajo validado, etc.)
- p1: boton Redactar y seguimiento del borrador
- p3: seccion Antecedentes y equipo (los datos los inyecta el nodo en `window.__ANT_DATA__`)
- p4: botones segun la etapa
- p5: paso 1/2/3
- p6: cronometro
- p7: pantalla del paso Fuentes (el flujo la arma aparte en el nodo "Adaptar al paso", con `window.__FUENTES__`)

No hay datos de propuestas aca: los datos (`window.__DATOS__`, `window.__ESTR__`, `window.__ANT_DATA__`) los pone el flujo.
Cada archivo suma 1 a `window.__ENC_OK__`; si faltan partes, la pantalla muestra un aviso.
Al cambiar un archivo, subir el `V` del nodo para romper la cache.
