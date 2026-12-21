const ctx = $('Preparar Contexto HITL 2').first().json;
const targetUrl = $execution.resumeUrl;

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const cliente = ctx.mandato_operativo?.cliente_oficial || 'Cliente';
const proyecto = ctx.mandato_operativo?.proyecto_asana || 'Proyecto';
const solicitante = ctx.solicitante?.nombre || 'Consultor';
const entregable = ctx.entregable_info || {};
const auditoria = ctx.auditoria || {};
const contenidoCorto = ctx.contenido_corto || { secciones: [] };
const tablasDinamicas = ctx.tablas_dinamicas || ctx.contenido_corto?.tablas_dinamicas || {};

const isLargo = entregable.tipo_revision === 'largo';

const badgeColor = auditoria.score >= 8 ? 'var(--verde-texto)' : (auditoria.score >= 6 ? '#D97706' : 'var(--error)');
const badgeBg = auditoria.score >= 8 ? '#EBF5EC' : (auditoria.score >= 6 ? '#FEF3C7' : '#FEE2E2');

const scoreHtml = `
  <div class="caja-auditoria" style="border-left-color: ${badgeColor};">
    <div class="caja-auditoria-cab">
      <h4>🛡️ Control de Calidad y Auditoría XTERNUM</h4>
      <span class="score-badge" style="background:${badgeBg}; color:${badgeColor};">Score: ${auditoria.score || 'N/A'}/10</span>
    </div>
    <div class="caja-auditoria-det">
      <strong>Estado:</strong> ${esc(auditoria.estado || 'Evaluado')}<br>
      <strong>Observaciones:</strong>
      <ul style="margin:4px 0 0 0; padding-left:18px;">
        ${(auditoria.observaciones || []).map(o => `<li>${esc(typeof o === 'object' ? (o.motivo || JSON.stringify(o)) : o)}</li>`).join('')}
      </ul>
    </div>
  </div>
`;

let tablasHtml = '';
if (tablasDinamicas && typeof tablasDinamicas === 'object' && Object.keys(tablasDinamicas).length > 0) {
  const bloquesTablas = [];
  for (const [nombreTabla, filas] of Object.entries(tablasDinamicas)) {
    if (Array.isArray(filas) && filas.length > 0) {
      const primerFila = filas[0] || {};
      const columnas = Object.keys(primerFila);
      if (columnas.length > 0) {
        const ths = columnas.map(c => `<th>${esc(c.replace(/_/g, ' ').toUpperCase())}</th>`).join('');
        const trs = filas.map(f => {
          const tds = columnas.map(c => `<td>${esc(typeof f[c] === 'object' ? JSON.stringify(f[c]) : (f[c] ?? ''))}</td>`).join('');
          return `<tr>${tds}</tr>`;
        }).join('');

        bloquesTablas.push(`
          <div class="bloque-form" style="margin-bottom:20px;">
            <div class="bloque-form-cab">
              <h3>📊 ${esc(nombreTabla.replace(/_/g, ' ').toUpperCase())} (${filas.length})</h3>
            </div>
            <div class="bloque-form-cuerpo" style="overflow-x:auto;">
              <table class="doc-table" style="margin:0;">
                <thead><tr>${ths}</tr></thead>
                <tbody>${trs}</tbody>
              </table>
            </div>
          </div>
        `);
      }
    }
  }
  if (bloquesTablas.length > 0) {
    tablasHtml = `
      <section class="seccion">
        <h2><span class="num">3</span>Tablas Dinámicas y Matrices Metodológicas</h2>
        <p class="ayuda">Matrices estructuradas compiladas por el especialista técnico para inyección en el entregable:</p>
        ${bloquesTablas.join('')}
      </section>
    `;
  }
}

let bodyHtml = '';

if (isLargo) {
  bodyHtml = `
    <section class="seccion">
      <h2><span class="num">2</span>Revisión Documental Completa</h2>
      <p class="ayuda">El entregable extenso ha sido redactado y auditado. Procede a revisarlo directamente en su entorno nativo de Google Docs para ver el formato final, usar comentarios o control de cambios.</p>
      
      <div class="resumen-box">
        <span class="lbl">Resumen Ejecutivo del Documento</span>
        <p>${esc(entregable.resumen_ejecutivo || 'Documento extenso listo para revisión.')}</p>
      </div>

      <div style="text-align:center; margin-top:24px; padding:32px; border:2px dashed var(--borde); border-radius:12px; background:#FAFCF9;">
        <h3 style="margin-bottom:12px; font-size:16px; color:var(--negro);">Documento Borrador Generado</h3>
        <a href="${esc(entregable.google_doc_url)}" target="_blank" class="btn-gdoc">
          <svg style="width:20px;height:20px;vertical-align:text-bottom;margin-right:6px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
          Abrir Borrador en Google Docs ↗
        </a>
        <p style="font-size:13px; color:var(--suave); margin-top:12px;">Al aprobarlo en la barra inferior, el sistema le quitará la marca de agua y lo moverá a entregables finales.</p>
      </div>
    </section>
    ${tablasHtml}
  `;
} else {
  let seccionesHtml = '';
  if (Array.isArray(contenidoCorto.secciones)) {
    seccionesHtml = contenidoCorto.secciones.map((sec, i) => `
      <div class="bloque-form">
        <div class="bloque-form-cab">
          <h3>${esc(sec.titulo || 'Sección ' + (i+1))}</h3>
        </div>
        <div class="bloque-form-cuerpo">
          <table class="doc-table" style="margin:0;">
            ${(sec.campos || []).map(c => `
              <tr>
                <th class="col-label">${esc(c.label || c.id)}</th>
                <td>
                  ${c.tipo === 'input' 
                    ? `<input type="text" data-campo-id="${esc(c.id)}" value="${esc(c.valor)}">` 
                    : `<textarea rows="4" data-campo-id="${esc(c.id)}">${esc(c.valor)}</textarea>`
                  }
                </td>
              </tr>
            `).join('')}
          </table>
        </div>
      </div>
    `).join('');
  }
  
  bodyHtml = `
    <section class="seccion">
      <h2><span class="num">2</span>Inspección y Edición Directa</h2>
      <p class="ayuda">Artefacto de formato ágil. Edita el texto directamente en las cajas y aprueba para inyectarlo en su plantilla final.</p>
      ${seccionesHtml || '<p style="color:var(--suave);">No se recibieron secciones editables para este entregable.</p>'}
    </section>
    ${tablasHtml}
  `;
}

const LOGO = '<svg class="logo" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="XTERNUM" viewBox="0 0 248.6 126.6"><path fill="#231F20" d="M 243.98 97.24 C 243.98 96.75 243.76 96.43 243.1 96.43 L 242.39 96.43 L 242.39 98.12 L 243.1 98.12 C 243.72 98.12 243.98 97.81 243.98 97.24 M 243.07 99.15 L 242.39 99.15 L 242.39 101.26 L 240.86 101.26 L 240.86 95.41 L 243.23 95.41 C 244.72 95.41 245.47 96.06 245.47 97.27 C 245.47 97.99 245.1 98.53 244.47 98.83 L 245.83 101.26 L 244.19 101.26 Z M 247.37 98.46 C 247.37 95.47 245.43 93.94 243.01 93.94 C 240.54 93.94 238.62 95.47 238.62 98.46 C 238.62 101.45 240.54 102.98 243.01 102.98 C 245.43 102.98 247.37 101.45 247.37 98.46 M 237.4 98.46 C 237.4 94.91 240.11 92.88 243.01 92.88 C 245.87 92.88 248.62 94.91 248.62 98.46 C 248.62 101.98 245.87 104.04 243.01 104.04 C 240.11 104.04 237.4 101.98 237.4 98.46"/><path fill="#231F20" d="M 11.09 109.36 L 0.38 93.04 L 10.71 93.04 L 17.64 104.26 L 24 93.04 L 32.88 93.04 L 23.12 108.85 L 34.08 126.11 L 23.94 126.11 L 16.5 113.83 L 9.14 126.11 L 0 126.11 Z M 11.09 109.36"/><path fill="#231F20" d="M 34.88 93.04 L 39.37 93.04 L 44.55 84.22 L 48.62 84.22 L 48.62 93.04 L 55.3 93.04 L 55.3 99.22 L 48.62 99.22 L 48.62 116.16 C 48.62 117.76 48.96 118.82 49.63 119.37 C 50.31 119.92 51.4 120.19 52.91 120.19 L 55.43 120.19 L 55.43 125.73 C 54.71 125.94 53.89 126.14 52.97 126.33 C 52.05 126.52 50.94 126.61 49.63 126.61 C 46.43 126.61 43.91 125.91 42.1 124.51 C 40.28 123.1 39.37 120.67 39.37 117.23 L 39.37 99.22 L 34.88 99.22 Z M 34.88 93.04"/><path fill="#231F20" d="M 73.08 98.33 C 72.28 98.33 71.53 98.45 70.81 98.68 C 70.09 98.91 69.44 99.32 68.86 99.9 C 68.27 100.49 67.78 101.28 67.38 102.27 C 66.98 103.26 66.69 104.53 66.53 106.08 L 78.87 106.08 C 78.79 103.14 78.25 101.12 77.27 100 C 76.28 98.89 74.88 98.33 73.08 98.33 M 66.4 111.62 C 66.53 113.25 66.81 114.6 67.25 115.69 C 67.69 116.77 68.28 117.63 69.01 118.28 C 69.75 118.93 70.63 119.38 71.66 119.63 C 72.69 119.88 73.83 120 75.09 120 C 76.98 120 78.64 119.74 80.07 119.21 C 81.5 118.69 82.76 118.03 83.85 117.23 L 86.68 123.31 C 86.01 123.69 85.27 124.07 84.44 124.45 C 83.62 124.83 82.7 125.18 81.68 125.5 C 80.64 125.82 79.47 126.07 78.15 126.27 C 76.82 126.45 75.35 126.55 73.71 126.55 C 68.29 126.55 64.14 125.05 61.27 122.05 C 58.39 119.04 56.95 114.94 56.95 109.74 C 56.95 107.09 57.37 104.69 58.18 102.55 C 59 100.41 60.14 98.61 61.58 97.14 C 63.03 95.67 64.73 94.53 66.68 93.74 C 68.64 92.94 70.77 92.54 73.08 92.54 C 77.95 92.54 81.64 93.87 84.16 96.54 C 86.68 99.2 87.94 103.29 87.94 108.79 C 87.94 109.38 87.92 109.95 87.87 110.52 C 87.84 111.09 87.82 111.45 87.82 111.62 Z M 66.4 111.62"/><path fill="#231F20" d="M 104.2 100.92 C 102.61 101.34 101.37 101.78 100.49 102.24 L 100.49 126.11 L 91.23 126.11 L 91.23 93.04 L 97.5 93.04 C 97.76 93.38 98.03 93.76 98.33 94.17 C 98.58 94.51 98.88 94.92 99.22 95.4 C 99.55 95.89 99.93 96.42 100.36 97.01 C 101.41 95.92 102.69 94.93 104.2 94.05 C 105.71 93.17 107.5 92.73 109.55 92.73 C 110.18 92.73 110.86 92.83 111.57 93.04 L 111.57 100.29 L 110 100.29 C 107.73 100.29 105.8 100.49 104.2 100.92"/><path fill="#231F20" d="M 122.83 93.8 C 123.05 94.1 123.33 94.46 123.69 94.9 C 124.05 95.34 124.51 95.9 125.06 96.57 C 126.6 95.44 128.43 94.48 130.54 93.7 C 132.65 92.93 134.81 92.54 137.02 92.54 C 138.21 92.54 139.35 92.67 140.44 92.95 C 141.54 93.22 142.5 93.7 143.3 94.4 C 144.11 95.09 144.75 96.03 145.23 97.23 C 145.72 98.43 145.96 99.95 145.96 101.8 L 145.96 126.11 L 136.71 126.11 L 136.71 104.13 C 136.71 102.49 136.38 101.38 135.73 100.79 C 135.09 100.2 134.05 99.9 132.64 99.9 C 131.21 99.9 129.88 100.06 128.62 100.38 C 127.37 100.69 126.22 101.04 125.18 101.42 L 125.18 126.11 L 115.92 126.11 L 115.92 93.04 L 122.2 93.04 C 122.37 93.21 122.58 93.46 122.83 93.8"/><path fill="#231F20" d="M 164.64 119.62 C 165.8 119.62 167 119.45 168.21 119.12 C 169.42 118.78 170.52 118.4 171.53 117.99 L 171.53 93.04 L 180.78 93.04 L 180.78 126.11 L 174.51 126.11 C 174.17 125.77 173.85 125.42 173.55 125.04 C 173.26 124.7 172.96 124.37 172.67 124.03 C 172.37 123.69 172.06 123.36 171.72 123.02 C 170.17 124.12 168.41 124.97 166.43 125.6 C 164.44 126.24 162.44 126.55 160.44 126.55 C 159.05 126.55 157.76 126.4 156.57 126.11 C 155.39 125.81 154.37 125.32 153.5 124.63 C 152.63 123.94 151.96 123.02 151.47 121.88 C 150.99 120.76 150.75 119.33 150.75 117.61 L 150.75 93.04 L 160 93.04 L 160 115.22 C 160 117.03 160.41 118.21 161.22 118.78 C 162.03 119.34 163.18 119.62 164.64 119.62"/><path fill="#231F20" d="M 192.54 93.99 C 192.75 94.32 193.04 94.69 193.4 95.09 C 193.76 95.49 194.17 95.96 194.64 96.51 C 196.11 95.41 197.86 94.48 199.89 93.7 C 201.93 92.93 204.06 92.54 206.28 92.54 C 208.01 92.54 209.57 92.84 210.98 93.45 C 212.39 94.06 213.44 95.16 214.16 96.76 C 215.84 95.46 217.75 94.43 219.89 93.67 C 222.03 92.92 224.19 92.54 226.38 92.54 C 227.55 92.54 228.66 92.69 229.69 92.98 C 230.71 93.27 231.63 93.78 232.43 94.49 C 233.22 95.2 233.85 96.16 234.32 97.35 C 234.78 98.55 235.01 100.03 235.01 101.8 L 235.01 126.11 L 225.75 126.11 L 225.75 104.13 C 225.75 102.53 225.46 101.43 224.87 100.82 C 224.29 100.21 223.31 99.9 221.93 99.9 C 220.59 99.9 219.33 100.08 218.14 100.41 C 216.95 100.75 215.87 101.1 214.92 101.48 L 214.92 126.11 L 205.66 126.11 L 205.66 104.13 C 205.66 102.53 205.37 101.43 204.78 100.82 C 204.2 100.21 203.21 99.9 201.84 99.9 C 200.5 99.9 199.25 100.08 198.08 100.41 C 196.91 100.75 195.83 101.08 194.82 101.42 L 194.82 126.11 L 185.57 126.11 L 185.57 93.04 L 191.84 93.04 C 192.02 93.34 192.25 93.65 192.54 93.99"/><path fill="#72BE44" d="M 187.61 84.22 L 211.29 42.11 L 163.09 42.11 Z M 187.61 84.22"/><path fill="#00A551" d="M 187.61 0 L 211.29 42.11 L 163.09 42.11 Z M 187.61 0"/><path fill="#B2D235" d="M 234.95 84.22 L 187.61 84.22 L 211.28 42.11 Z M 234.95 84.22"/><path fill="#8BC53F" d="M 234.96 0 L 187.62 0 L 211.29 42.11 Z M 234.96 0"/><path fill="#00A551" d="M 138.57 84.22 L 114.89 42.11 L 163.09 42.11 Z M 138.57 84.22"/><path fill="#72BE44" d="M 138.57 0 L 114.89 42.11 L 163.09 42.11 Z M 138.57 0"/><path fill="#8BC53F" d="M 91.22 84.22 L 138.56 84.22 L 114.89 42.11 Z M 91.22 84.22"/><path fill="#B2D235" d="M 91.23 0 L 138.57 0 L 114.9 42.11 Z M 91.23 0"/></svg>';

const CSS = `:root{
  --verde:#00A551; --verde-2:#62BA46; --verde-3:#8BC53F; --verde-4:#B2D235; --verde-texto:#00843F;
  --violeta:#62499A; --magenta:#A8007C; --turquesa:#006C97;
  --negro:#1D1D1B; --texto:#3C3C3B; --suave:#706F6F; --borde:#DADADA; --fondo:#F4F6F2; --blanco:#FFFFFF;
  --error:#B3261E; --error-fondo:#FDF2F2; --error-borde:#F87171; --aviso-fondo:#FFF7E0; --aviso-borde:#E8C35A;
}
*{box-sizing:border-box}
html,body{margin:0}
body{font-family:"Lato",Arial,sans-serif;color:var(--texto);background:var(--fondo);font-size:15px;line-height:1.5}
h1,h2,h3,.titulo{font-family:"Montserrat",Arial,sans-serif;color:var(--negro);margin:0}
.pagina{max-width:1080px;margin:0 auto;padding:24px 16px 200px}
.tarjeta{background:var(--blanco);border-radius:14px;box-shadow:0 1px 3px rgba(0,0,0,.06);overflow:hidden}
.franja{height:6px;background:linear-gradient(90deg,var(--verde-4),var(--verde-3),var(--verde-2),var(--verde))}
.cabecera{display:flex;align-items:center;justify-content:space-between;gap:24px;padding:24px 32px;border-bottom:1px solid var(--borde);flex-wrap:wrap}
.cabecera .logo{width:150px;height:auto;flex:none}
.cabecera .paso{font-family:"Montserrat",Arial,sans-serif;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--verde-texto)}
.cabecera h1{font-size:24px;font-weight:700;margin-top:4px}
.cabecera .sub{color:var(--suave);margin-top:2px}
.cabecera .textos{flex:1;min-width:240px}
.cuerpo{padding:8px 32px 32px}
.seccion{padding-top:28px}
.seccion h2{font-size:17px;font-weight:700;display:flex;align-items:center;gap:10px;margin-bottom:14px}
.seccion h2 .num{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;background:var(--negro);color:#fff;font-size:13px}
.ayuda{color:var(--suave);font-size:14px;margin:4px 0 14px}

.caja-auditoria{background:var(--fondo);border:1px solid var(--borde);border-left:5px solid;border-radius:8px;padding:16px 20px;margin-bottom:20px}
.caja-auditoria-cab{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}
.caja-auditoria-cab h4{font-family:"Montserrat",Arial,sans-serif;font-size:15px;margin:0;color:var(--negro)}
.score-badge{font-weight:700;font-size:13px;padding:4px 10px;border-radius:20px;font-family:"Montserrat",Arial,sans-serif}
.caja-auditoria-det{font-size:13.5px;line-height:1.6}

.resumen-box{background:#F7F8F6;border:1px solid var(--borde);border-left:4px solid var(--turquesa);border-radius:8px;padding:14px 18px;margin-bottom:20px}
.resumen-box .lbl{display:block;font-size:12px;text-transform:uppercase;color:var(--turquesa);letter-spacing:0.05em;margin-bottom:4px;font-weight:700;font-family:"Montserrat",Arial,sans-serif}
.resumen-box p{margin:0;font-size:14.5px;color:var(--negro);line-height:1.6}

table.doc-table{width:100%;border-collapse:collapse;margin-top:8px;margin-bottom:16px;background:#fff}
table.doc-table th,table.doc-table td{border:1px solid var(--borde);padding:10px 14px;font-size:14px;text-align:left;vertical-align:top}
table.doc-table th{background-color:#F7F8F6;color:var(--negro);font-family:"Montserrat",Arial,sans-serif;font-size:13px;font-weight:700}
table.doc-table th.col-label{width:22%}

input[type=text],textarea{
  width:100%;font:inherit;color:var(--negro);background:#fff;border:1px solid var(--borde);
  border-radius:8px;padding:9px 12px;transition:border-color .15s, outline .15s;line-height:1.5;resize:none;
}
input[type=text]:focus,textarea:focus{outline:2px solid var(--verde);outline-offset:1px;border-color:var(--verde);background:#fff}

.bloque-form{border:1px solid var(--borde);border-radius:12px;margin-top:16px;overflow:hidden;background:#fff}
.bloque-form-cab{padding:12px 18px;background:#F7F8F6;border-left:6px solid var(--verde-2);border-bottom:1px solid var(--borde)}
.bloque-form-cab h3{font-size:14.5px;font-weight:700;color:var(--negro)}
.bloque-form-cuerpo{padding:14px 18px}

.btn-gdoc{display:inline-flex;align-items:center;justify-content:center;background:#0F9D58;color:#fff;text-decoration:none;font-family:"Montserrat",Arial,sans-serif;font-weight:700;font-size:14px;padding:12px 24px;border-radius:8px;transition:background .15s;}
.btn-gdoc:hover{background:#0b8043}

.pie{position:fixed;left:0;right:0;bottom:0;background:#fff;border-top:1px solid var(--borde);box-shadow:0 -4px 12px rgba(0,0,0,.08);z-index:10}
.pie-interior{max-width:1080px;margin:0 auto;padding:14px 32px;display:flex;flex-direction:column;gap:12px}
.iteracion-caja{display:flex;align-items:center;gap:10px;background:var(--fondo);border:1px solid var(--borde);border-left:4px solid var(--turquesa);border-radius:8px;padding:10px 16px}
.iteracion-caja input{font-size:13.5px;padding:8px 12px;background:#fff;flex:1}
.fila-acciones-finales{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}

.boton-iterar{
  font-family:"Montserrat",Arial,sans-serif;font-weight:700;font-size:13px;letter-spacing:.02em;
  background:#fff;color:var(--turquesa);border:1.5px solid var(--turquesa);border-radius:8px;padding:9px 16px;
  cursor:pointer;white-space:nowrap;transition:all .15s;
}
.boton-iterar:hover{background:#EBF3F8}

.boton-rechazo{
  font-family:"Montserrat",Arial,sans-serif;font-weight:700;font-size:13.5px;letter-spacing:.02em;
  background:#fff;color:var(--error);border:1.5px solid var(--error-borde);border-radius:8px;padding:11px 18px;
  cursor:pointer;transition:all .15s;white-space:nowrap;
}
.boton-rechazo:hover{background:var(--error-fondo);border-color:var(--error)}

.boton{
  font-family:"Montserrat",Arial,sans-serif;font-weight:700;font-size:13.5px;letter-spacing:.02em;
  background:var(--verde-texto);color:#fff;border:none;border-radius:8px;padding:12px 26px;
  cursor:pointer;transition:background .15s;white-space:nowrap;
}
.boton:hover{background:#006E34}

.confirmacion{text-align:center;padding:64px 32px}
.confirmacion .tilde{width:64px;height:64px;border-radius:50%;background:var(--verde);color:#fff;font-size:34px;line-height:64px;margin:0 auto 18px}
.confirmacion .cruz{width:64px;height:64px;border-radius:50%;background:var(--error);color:#fff;font-size:34px;line-height:64px;margin:0 auto 18px}
.confirmacion h2{font-size:22px}
.confirmacion p{color:var(--suave);max-width:560px;margin:10px auto 0;line-height:1.6}

@media (max-width:768px){
  .cabecera,.cuerpo{padding-left:18px;padding-right:18px}
  .pie-interior{padding:12px 18px}
  .cabecera .logo{order:-1;width:110px}
  .iteracion-caja{flex-direction:column;align-items:stretch}
  .fila-acciones-finales{flex-direction:column;width:100%}
  .boton,.boton-rechazo{width:100%}
}
`;

const htmlPage = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>XTERNUM · Revisión Final</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Lato:wght@400;700&family=Montserrat:wght@600;700&display=swap" rel="stylesheet">
  <style>${CSS}</style>
</head>
<body>

  <form id="revisionForm">
    <div class="pagina">
      <div class="tarjeta">
        <div class="franja"></div>
        
        <header class="cabecera">
          <div class="textos">
            <div class="paso">Aseguramiento de Calidad · Revisión Final</div>
            <h1>${esc(entregable.nombre || 'Entregable de Consultoría')}</h1>
            <div class="sub">
              Cliente: <strong>${esc(cliente)}</strong> · Proyecto: <strong>${esc(proyecto)}</strong> · Solicitante: <strong>${esc(solicitante)}</strong>
            </div>
          </div>
          ${LOGO}
        </header>

        <main id="contenido">
          <div class="cuerpo">
            
            <section class="seccion">
              <h2><span class="num">1</span>Reporte de Auditoría</h2>
              ${scoreHtml}
            </section>

            ${bodyHtml}

          </div>
        </main>
      </div>
    </div>

    <div class="pie">
      <div class="pie-interior">
        
        <div class="iteracion-caja">
          <input type="text" id="feedbackInput" placeholder="¿Reescribir con IA? Ej: Bajar un poco el tono formal, o detallar más la etapa 2...">
          <button type="button" class="boton-iterar" id="btnIterar" onclick="solicitarIteracion()">
            🔄 Re-iterar con IA
          </button>
        </div>

        <div class="fila-acciones-finales">
          <button type="button" class="boton-rechazo" id="btnCancelar" onclick="cancelarEncargo()">
            ✕ Cancelar / Frenar Publicación
          </button>
          <button type="button" class="boton" id="btnAprobar" onclick="enviarAprobacion()">
            ✓ Aprobar y Publicar Entregable Final
          </button>
        </div>

      </div>
    </div>
  </form>

<script>
  function autoAlto(t) {
    t.style.height = 'auto';
    t.style.height = (t.scrollHeight + 4) + 'px';
  }

  function inicializarAlturas() {
    document.querySelectorAll('textarea').forEach(function(el) {
      autoAlto(el);
      el.addEventListener('input', function() { autoAlto(el); });
    });
  }

  window.addEventListener('DOMContentLoaded', inicializarAlturas);
  window.addEventListener('load', inicializarAlturas);
  window.addEventListener('resize', inicializarAlturas);

  function bloquearBotones(mensaje) {
    var botones = document.querySelectorAll('.boton, .boton-rechazo, .boton-iterar');
    botones.forEach(function(b) {
      b.disabled = true;
      b.style.opacity = '0.5';
      b.style.cursor = 'not-allowed';
    });
    if (mensaje) {
      var btnAp = document.getElementById('btnAprobar');
      if (btnAp) btnAp.textContent = mensaje;
    }
  }

  function desbloquearBotones() {
    var botones = document.querySelectorAll('.boton, .boton-rechazo, .boton-iterar');
    botones.forEach(function(b) {
      b.disabled = false;
      b.style.opacity = '1';
      b.style.cursor = 'pointer';
    });
    var btnAp = document.getElementById('btnAprobar');
    if (btnAp) btnAp.textContent = '✓ Aprobar y Publicar Entregable Final';
  }

  function confirmar(titulo, mensaje, esExito) {
    var cuerpo = document.getElementById('contenido');
    var icono = esExito ? '<div class="tilde">✓</div>' : '<div class="cruz">✕</div>';
    cuerpo.innerHTML = '<div class="confirmacion">' + icono + '<h2>' + titulo + '</h2><p>' + mensaje + '</p></div>';
    var pie = document.querySelector('.pie');
    if (pie) pie.remove();
    window.scrollTo(0, 0);
  }

  function enviarAprobacion() {
    bloquearBotones('Publicando...');
    
    var camposAjustados = {};
    document.querySelectorAll('input[data-campo-id], textarea[data-campo-id]').forEach(function(inp) {
      camposAjustados[inp.getAttribute('data-campo-id')] = inp.value.trim();
    });

    var payload = {
      decision: 'aprobado',
      solicitud_id: '${esc(ctx.solicitud_id)}',
      campos_ajustados: camposAjustados
    };

    fetch('${targetUrl}', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
    .then(function(res) {
      if(res.ok) {
        confirmar('¡Entregable Publicado!', 'La revisión ha concluido. El documento final fue guardado en la carpeta de cuarentena y el encargo cerrado con éxito.', true);
      } else {
        alert('Error al aprobar en el servidor.');
        desbloquearBotones();
      }
    })
    .catch(function(err) {
      alert('Error en el envío: ' + err.message);
      desbloquearBotones();
    });
  }

  function solicitarIteracion() {
    var feedback = document.getElementById('feedbackInput').value.trim();
    if (!feedback) {
      alert('Por favor ingresa una indicación de ajuste para que la IA pueda re-escribir el borrador.');
      document.getElementById('feedbackInput').focus();
      return;
    }

    bloquearBotones('Iterando...');
    var payload = {
      decision: 'iterar',
      solicitud_id: '${esc(ctx.solicitud_id)}',
      feedback_consultor: feedback
    };

    fetch('${targetUrl}', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
    .then(function(res) {
      if(res.ok) {
        confirmar('¡Iteración Solicitada!', 'El agente técnico volverá a redactar el contenido considerando: ' + feedback, true);
      } else {
        alert('Error al iterar en el servidor.');
        desbloquearBotones();
      }
    })
    .catch(function(err) {
      alert('Error en el envío: ' + err.message);
      desbloquearBotones();
    });
  }

  function cancelarEncargo() {
    var motivo = prompt('Motivo por el cual frenas la publicación:');
    if (motivo === null) return;
    if (!motivo.trim()) motivo = 'Publicación frenada por el consultor sin motivo.';

    bloquearBotones('Cancelando...');
    var payload = {
      decision: 'cancelado',
      solicitud_id: '${esc(ctx.solicitud_id)}',
      motivo_cancelacion: motivo.trim()
    };

    fetch('${targetUrl}', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
    .then(function(res) {
      if(res.ok) {
        confirmar('Publicación Abortada', 'El entregable fue detenido. No se marcará como publicado.', false);
      } else {
        alert('Error al cancelar en el servidor.');
        desbloquearBotones();
      }
    })
    .catch(function(err) {
      alert('Error en el envío: ' + err.message);
      desbloquearBotones();
    });
  }
</script>

</body>
</html>`;

return [{ json: { htmlPage } }];