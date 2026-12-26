import { gfetch, limpiarTexto, idDeArchivo, MIME_DOC, MIME_SHEET, XT_RE } from "./util.ts";

// ---- Modificar archivos existentes en su mismo archivo (mismo id y misma url) ----

type BloqueDoc = { tipo: string; texto: string };
function limpiarBloques(b: unknown): BloqueDoc[] {
  return (Array.isArray(b) ? b : []).slice(0, 400)
    .map((x: any) => ({ tipo: ["h1", "h2", "h3", "p", "li"].includes(x?.tipo) ? x.tipo : "p", texto: limpiarTexto(x?.texto).replace(/\r?\n/g, " ").trim() }))
    .filter((x: BloqueDoc) => x.texto);
}

const textoParrafo = (p: any) => (p.paragraph?.elements || []).map((e: any) => e.textRun?.content || "").join("");
const nivelTitulo = (p: any): number => {
  const m = /^HEADING_(\d)$/.exec(p.paragraph?.paragraphStyle?.namedStyleType || "");
  return m ? Number(m[1]) : 0;
};

async function leerCuerpo(gtoken: string, id: string): Promise<any[] | null> {
  const campos = "body.content(startIndex,endIndex,table(rows),paragraph(paragraphStyle.namedStyleType,elements.textRun.content))";
  const d = await gfetch(gtoken, `https://docs.googleapis.com/v1/documents/${id}?fields=${encodeURIComponent(campos)}`);
  return d.ok ? (d.json?.body?.content || []) : null;
}

// Requests para escribir bloques en la posición start, con el estilo de XTERNUM. Si borrarHasta viene, antes se borra [start, borrarHasta).
function reqsInsertar(start: number, bloques: BloqueDoc[], borrarHasta?: number): any[] {
  let texto = "";
  const rangos: Array<{ tipo: string; s: number; e: number }> = [];
  for (const b of bloques) {
    const s = start + texto.length;
    texto += b.texto + "\n";
    rangos.push({ tipo: b.tipo, s, e: start + texto.length });
  }
  const estilo: Record<string, string> = { h1: "HEADING_1", h2: "HEADING_2", h3: "HEADING_3", p: "NORMAL_TEXT", li: "NORMAL_TEXT" };
  const reqs: any[] = [];
  if (borrarHasta && borrarHasta > start) reqs.push({ deleteContentRange: { range: { startIndex: start, endIndex: borrarHasta } } });
  reqs.push({ insertText: { location: { index: start }, text: texto } });
  reqs.push({ updateTextStyle: { range: { startIndex: start, endIndex: start + texto.length }, textStyle: {}, fields: "bold,italic,underline,strikethrough,foregroundColor,backgroundColor,fontSize,weightedFontFamily" } });
  for (const r of rangos) {
    reqs.push({ updateParagraphStyle: { range: { startIndex: r.s, endIndex: r.e }, paragraphStyle: { namedStyleType: estilo[r.tipo] }, fields: "namedStyleType" } });
    reqs.push(r.tipo === "li"
      ? { createParagraphBullets: { range: { startIndex: r.s, endIndex: r.e }, bulletPreset: "BULLET_DISC_CIRCLE_SQUARE" } }
      : { deleteParagraphBullets: { range: { startIndex: r.s, endIndex: r.e } } });
  }
  for (const m of texto.matchAll(/\bXTERNUM\b/g)) {
    const s = start + (m.index || 0);
    reqs.push({ updateTextStyle: { range: { startIndex: s, endIndex: s + 7 }, textStyle: { bold: true }, fields: "bold" } });
  }
  return reqs;
}

// Capítulo = un título y todo lo que sigue hasta el próximo título del mismo nivel o superior, o hasta la marca final ++++++.
function buscarCapitulo(cont: any[], nombre: string) {
  const buscado = nombre.trim().toLowerCase();
  const i = cont.findIndex((p) => nivelTitulo(p) > 0 && textoParrafo(p).trim().toLowerCase() === buscado);
  if (i < 0) return null;
  const nivel = nivelTitulo(cont[i]);
  const marca = [...cont].reverse().find((p) => p.paragraph && textoParrafo(p).includes("++++++"));
  let fin = marca ? marca.startIndex : cont[cont.length - 1].endIndex - 1;
  for (let j = i + 1; j < cont.length; j++) {
    const n = nivelTitulo(cont[j]);
    if (n > 0 && n <= nivel) { fin = cont[j].startIndex; break; }
  }
  fin = Math.min(fin, marca ? marca.startIndex : fin);
  return { inicioCuerpo: cont[i].endIndex as number, fin: fin as number };
}

// Texto de todos los párrafos (incluidos los de tablas) con sus posiciones.
function recogerRuns(cont: any[], out: Array<{ s: number; t: string }> = []) {
  for (const el of cont || []) {
    for (const e of el.paragraph?.elements || []) { if (e.textRun?.content) out.push({ s: e.startIndex, t: e.textRun.content }); }
    for (const fila of el.table?.tableRows || []) for (const c of fila.tableCells || []) recogerRuns(c.content, out);
  }
  return out;
}

// XTERNUM siempre va en negrita: se aplica a todas las menciones del documento después de editarlo.
async function negritaXternum(gtoken: string, id: string) {
  const campos = "body.content(startIndex,endIndex,paragraph(elements(startIndex,textRun.content)),table(tableRows(tableCells(content(paragraph(elements(startIndex,textRun.content))))))";
  const d = await gfetch(gtoken, `https://docs.googleapis.com/v1/documents/${id}?fields=${encodeURIComponent(campos)}`);
  if (!d.ok) return;
  const reqs: any[] = [];
  for (const r of recogerRuns(d.json?.body?.content || [])) {
    for (const m of r.t.matchAll(XT_RE)) {
      const s = r.s + (m.index || 0);
      reqs.push({ updateTextStyle: { range: { startIndex: s, endIndex: s + 7 }, textStyle: { bold: true }, fields: "bold" } });
    }
  }
  if (reqs.length) await gfetch(gtoken, `https://docs.googleapis.com/v1/documents/${id}:batchUpdate`, { method: "POST", body: JSON.stringify({ requests: reqs.slice(0, 400) }) });
}

// Agrega una tabla en la posición pos: se inserta vacía, se rellena de la última celda a la primera y se pone en negrita el encabezado.
async function insertarTabla(gtoken: string, id: string, pos: number, filas: string[][]): Promise<string | null> {
  const batch = (requests: any[]) => gfetch(gtoken, `https://docs.googleapis.com/v1/documents/${id}:batchUpdate`, { method: "POST", body: JSON.stringify({ requests }) });
  const nc = Math.max(...filas.map((f) => f.length));
  const ins = await batch([{ insertTable: { location: { index: Math.max(pos - 1, 1) }, rows: filas.length, columns: nc } }]);
  if (!ins.ok) return "no pude insertar la tabla.";
  const leer = async () => {
    const d = await gfetch(gtoken, `https://docs.googleapis.com/v1/documents/${id}?fields=${encodeURIComponent("body.content(startIndex,endIndex,table(tableRows(tableCells(startIndex,endIndex,content(startIndex,endIndex)))))")}`);
    if (!d.ok) return null;
    return (d.json?.body?.content || []).find((p: any) => p.table && p.startIndex >= pos - 1) || null;
  };
  let t = await leer();
  if (!t) return "la tabla se insertó pero no pude leerla para llenarla.";
  const reqs: any[] = [];
  for (let r = filas.length - 1; r >= 0; r--) {
    for (let c = nc - 1; c >= 0; c--) {
      const txt = filas[r][c];
      const celda = t.table.tableRows[r]?.tableCells?.[c];
      if (txt && celda) reqs.push({ insertText: { location: { index: celda.content[0].startIndex }, text: txt } });
    }
  }
  if (reqs.length) { const f = await batch(reqs); if (!f.ok) return "la tabla se insertó pero no pude cargar los textos."; }
  t = await leer();
  if (t) {
    const neg: any[] = (t.table.tableRows[0]?.tableCells || []).filter((c: any) => c.endIndex - 1 > c.startIndex + 1).map((c: any) => ({ updateTextStyle: { range: { startIndex: c.startIndex + 1, endIndex: c.endIndex - 1 }, textStyle: { bold: true }, fields: "bold" } }));
    if (neg.length) await batch(neg);
  }
  return null;
}

// Mueve un capítulo (con sus subcapítulos) sin reescribirlo: se copia con su estilo y se borra del lugar de origen.
async function moverCapitulo(gtoken: string, id: string, capitulo: string, despuesDe: string, antesDe: string): Promise<string | null> {
  const campos = "body.content(startIndex,endIndex,table,paragraph(paragraphStyle.namedStyleType,bullet.nestingLevel,elements(textRun(content,textStyle(bold,italic)))))";
  const d = await gfetch(gtoken, `https://docs.googleapis.com/v1/documents/${id}?fields=${encodeURIComponent(campos)}`);
  if (!d.ok) return "no pude leer el documento.";
  const cont: any[] = d.json?.body?.content || [];
  const i = cont.findIndex((p) => nivelTitulo(p) > 0 && textoParrafo(p).trim().toLowerCase() === capitulo.trim().toLowerCase());
  if (i < 0) return `no encontré un título llamado "${capitulo.slice(0, 60)}".`;
  const cap = buscarCapitulo(cont, capitulo);
  if (!cap) return "no pude ubicar el capítulo.";
  const ini: number = cont[i].startIndex, fin: number = cap.fin;
  let pos: number;
  if (despuesDe) {
    const dest = buscarCapitulo(cont, despuesDe);
    if (!dest) return `no encontré un título llamado "${despuesDe.slice(0, 60)}".`;
    pos = dest.fin;
  } else if (antesDe) {
    const j = cont.findIndex((p) => nivelTitulo(p) > 0 && textoParrafo(p).trim().toLowerCase() === antesDe.trim().toLowerCase());
    if (j < 0) return `no encontré un título llamado "${antesDe.slice(0, 60)}".`;
    pos = cont[j].startIndex;
  } else return "falta indicar despues_de o antes_de.";
  if (pos > ini && pos < fin) return "el destino está dentro del mismo capítulo, no hay nada que mover.";
  if (pos === ini || pos === fin) return "el capítulo ya está en ese lugar.";
  // Si el capítulo tiene tabla no se copia: se mueve, en cambio, lo que lo separa del destino (el orden final es el mismo).
  let a = ini, b = fin, p0 = pos;
  if (cont.some((p) => p.table && p.startIndex >= ini && p.endIndex <= fin)) {
    const [a2, b2, p2] = pos < ini ? [pos, ini, fin] : [fin, pos, ini];
    if (cont.some((p) => p.table && p.startIndex >= a2 && p.endIndex <= b2)) return await moverConTablas(gtoken, id, cont, ini, fin, pos, capitulo);
    a = a2; b = b2; p0 = p2;
  }
  const tramo = cont.filter((p) => p.startIndex >= a && p.endIndex <= b);
  const items = tramo.filter((p) => p.paragraph).map((p) => {
    const n = nivelTitulo(p);
    const runs = (p.paragraph.elements || []).filter((e: any) => e.textRun?.content).map((e: any) => ({ t: String(e.textRun.content).replace(/\n/g, ""), b: !!e.textRun.textStyle?.bold, i: !!e.textRun.textStyle?.italic })).filter((r: any) => r.t);
    return { tipo: n ? `h${Math.min(n, 3)}` : (p.paragraph.bullet ? "li" : "p"), runs };
  });
  let texto = "";
  const rangos: Array<{ tipo: string; s: number; e: number }> = [];
  const estilos: any[] = [];
  for (const it of items) {
    const s = p0 + texto.length;
    for (const r of it.runs) {
      const rs = p0 + texto.length;
      texto += r.t;
      if (r.b || r.i) estilos.push({ updateTextStyle: { range: { startIndex: rs, endIndex: rs + r.t.length }, textStyle: { bold: r.b || undefined, italic: r.i || undefined }, fields: [r.b ? "bold" : "", r.i ? "italic" : ""].filter(Boolean).join(",") } });
    }
    texto += "\n";
    rangos.push({ tipo: it.tipo, s, e: p0 + texto.length });
  }
  const estilo: Record<string, string> = { h1: "HEADING_1", h2: "HEADING_2", h3: "HEADING_3", p: "NORMAL_TEXT", li: "NORMAL_TEXT" };
  const reqs: any[] = [
    { insertText: { location: { index: p0 }, text: texto } },
    { updateTextStyle: { range: { startIndex: p0, endIndex: p0 + texto.length }, textStyle: {}, fields: "bold,italic,underline,strikethrough,foregroundColor,backgroundColor,fontSize,weightedFontFamily" } },
  ];
  for (const r of rangos) {
    reqs.push({ updateParagraphStyle: { range: { startIndex: r.s, endIndex: r.e }, paragraphStyle: { namedStyleType: estilo[r.tipo] }, fields: "namedStyleType" } });
    reqs.push(r.tipo === "li"
      ? { createParagraphBullets: { range: { startIndex: r.s, endIndex: r.e }, bulletPreset: "BULLET_DISC_CIRCLE_SQUARE" } }
      : { deleteParagraphBullets: { range: { startIndex: r.s, endIndex: r.e } } });
  }
  reqs.push(...estilos);
  const desp = p0 <= a ? texto.length : 0;
  reqs.push({ deleteContentRange: { range: { startIndex: a + desp, endIndex: b + desp } } });
  const r = await gfetch(gtoken, `https://docs.googleapis.com/v1/documents/${id}:batchUpdate`, { method: "POST", body: JSON.stringify({ requests: reqs }) });
  return r.ok ? null : "no pude mover el capítulo.";
}

const ESTILO_TXT = ["bold", "italic", "underline", "strikethrough", "foregroundColor", "backgroundColor", "fontSize", "weightedFontFamily"];

// Una tabla del documento con sus textos y su formato, para volver a armarla en otro lugar.
function datosTabla(el: any) {
  const t = el.table;
  const filasApi: any[] = t.tableRows || [];
  const columnas: number = t.columns || Math.max(1, ...filasApi.map((f: any) => (f.tableCells || []).length));
  const anchos: Array<number | null> = (t.tableStyle?.tableColumnProperties || []).map((c: any) => (c.widthType === "FIXED_WIDTH" && c.width?.magnitude ? c.width.magnitude : null));
  const filas = filasApi.map((fila: any) => (fila.tableCells || []).map((c: any) => {
    const runs: Array<{ t: string; est: any }> = [];
    for (const par of c.content || []) {
      for (const e of par.paragraph?.elements || []) {
        if (!e.textRun?.content) continue;
        const est: any = {};
        for (const k of ESTILO_TXT) if (e.textRun.textStyle?.[k] !== undefined) est[k] = e.textRun.textStyle[k];
        runs.push({ t: String(e.textRun.content), est });
      }
    }
    if (runs.length) { const u = runs[runs.length - 1]; u.t = u.t.replace(/\n$/, ""); if (!u.t) runs.pop(); }
    const fondo = c.tableCellStyle?.backgroundColor?.color?.rgbColor ? c.tableCellStyle.backgroundColor : null;
    const alin = c.content?.[0]?.paragraph?.paragraphStyle?.alignment || null;
    return { runs, fondo, alin };
  }));
  return { filas, anchos, columnas };
}

// Inserta una tabla en idx (dentro de un párrafo), la llena con los textos y le devuelve su formato. fin = donde termina la tabla.
async function recrearTabla(gtoken: string, id: string, idx: number, dt: any): Promise<{ error?: string; fin: number; aviso?: string }> {
  const batch = (requests: any[]) => gfetch(gtoken, `https://docs.googleapis.com/v1/documents/${id}:batchUpdate`, { method: "POST", body: JSON.stringify({ requests }) });
  const nf: number = dt.filas.length, nc: number = dt.columnas;
  if (!nf || !nc) return { error: "una tabla del capítulo está vacía.", fin: idx };
  const ins = await batch([{ insertTable: { location: { index: idx }, rows: nf, columns: nc } }]);
  if (!ins.ok) return { error: "no pude insertar una tabla en el destino.", fin: idx };
  const buscar = async () => ((await leerTablas(gtoken, id)) || []).find((p: any) => p.startIndex >= idx) || null;
  let t = await buscar();
  if (!t) return { error: "inserté una tabla pero no pude leerla.", fin: idx };
  const reqs: any[] = [];
  for (let r = nf - 1; r >= 0; r--) {
    for (let c = nc - 1; c >= 0; c--) {
      const celda = dt.filas[r]?.[c];
      const tx = celda ? celda.runs.map((x: any) => x.t).join("") : "";
      const dest = t.table.tableRows[r]?.tableCells?.[c];
      if (tx && dest) reqs.push({ insertText: { location: { index: dest.content[0].startIndex }, text: tx } });
    }
  }
  if (reqs.length) { const f = await batch(reqs); if (!f.ok) return { error: "inserté la tabla pero no pude cargar sus textos.", fin: idx }; }
  t = await buscar();
  if (!t) return { error: "cargué la tabla pero no pude releerla.", fin: idx };
  const estilos: any[] = [];
  const soloTexto: any[] = [];
  for (let r = 0; r < nf; r++) {
    for (let c = 0; c < nc; c++) {
      const celda = dt.filas[r]?.[c];
      const dest = t.table.tableRows[r]?.tableCells?.[c];
      if (!celda || !dest) continue;
      let off: number = dest.content[0].startIndex;
      for (const run of celda.runs) {
        const campos = Object.keys(run.est);
        if (campos.length && run.t.length) {
          const rq = { updateTextStyle: { range: { startIndex: off, endIndex: off + run.t.length }, textStyle: run.est, fields: campos.join(",") } };
          estilos.push(rq);
          const basicos = campos.filter((k) => k === "bold" || k === "italic");
          if (basicos.length) soloTexto.push({ updateTextStyle: { range: rq.updateTextStyle.range, textStyle: Object.fromEntries(basicos.map((k) => [k, run.est[k]])), fields: basicos.join(",") } });
        }
        off += run.t.length;
      }
      if (celda.fondo) estilos.push({ updateTableCellStyle: { tableRange: { tableCellLocation: { tableStartLocation: { index: t.startIndex }, rowIndex: r, columnIndex: c }, rowSpan: 1, columnSpan: 1 }, tableCellStyle: { backgroundColor: celda.fondo }, fields: "backgroundColor" } });
      const largo = celda.runs.reduce((s: number, x: any) => s + x.t.length, 0);
      if (celda.alin && celda.alin !== "START" && largo) estilos.push({ updateParagraphStyle: { range: { startIndex: dest.content[0].startIndex, endIndex: dest.content[0].startIndex + largo }, paragraphStyle: { alignment: celda.alin }, fields: "alignment" } });
    }
  }
  (dt.anchos || []).forEach((w: number | null, c: number) => {
    if (w && c < nc) estilos.push({ updateTableColumnProperties: { tableStartLocation: { index: t.startIndex }, columnIndices: [c], tableColumnProperties: { widthType: "FIXED_WIDTH", width: { magnitude: w, unit: "PT" } }, fields: "width,widthType" } });
  });
  let aviso: string | undefined;
  if (estilos.length) {
    const e = await batch(estilos);
    if (!e.ok) {
      aviso = "una tabla quedó con el formato simplificado";
      if (soloTexto.length) await batch(soloTexto);
    }
  }
  t = await buscar();
  return { fin: t ? t.endIndex : idx, aviso };
}

const itemDeParrafo = (p: any) => {
  const n = nivelTitulo(p);
  const runs = (p.paragraph.elements || []).filter((e: any) => e.textRun?.content).map((e: any) => ({ t: String(e.textRun.content).replace(/\n/g, ""), b: !!e.textRun.textStyle?.bold, i: !!e.textRun.textStyle?.italic })).filter((r: any) => r.t);
  return { tipo: n ? `h${Math.min(n, 3)}` : (p.paragraph.bullet ? "li" : "p"), runs };
};

// Requests para escribir un grupo de párrafos en start. Con fusion el último párrafo se une al párrafo vacío que ya está ahí (el que Docs deja después de una tabla).
function reqsGrupoMover(start: number, items: any[], fusion: boolean) {
  let texto = "";
  const rangos: Array<{ tipo: string; s: number; e: number }> = [];
  const estilos: any[] = [];
  items.forEach((it: any, k: number) => {
    const s = start + texto.length;
    for (const r of it.runs) {
      const rs = start + texto.length;
      texto += r.t;
      if (r.b || r.i) estilos.push({ updateTextStyle: { range: { startIndex: rs, endIndex: rs + r.t.length }, textStyle: { bold: r.b || undefined, italic: r.i || undefined }, fields: [r.b ? "bold" : "", r.i ? "italic" : ""].filter(Boolean).join(",") } });
    }
    const ultimo = k === items.length - 1;
    if (!(fusion && ultimo)) texto += "\n";
    rangos.push({ tipo: it.tipo, s, e: start + texto.length + (fusion && ultimo ? 1 : 0) });
  });
  const siguiente = start + texto.length + (fusion ? 1 : 0);
  if (!texto) return { reqs: [] as any[], siguiente };
  const estilo: Record<string, string> = { h1: "HEADING_1", h2: "HEADING_2", h3: "HEADING_3", p: "NORMAL_TEXT", li: "NORMAL_TEXT" };
  const reqs: any[] = [
    { insertText: { location: { index: start }, text: texto } },
    { updateTextStyle: { range: { startIndex: start, endIndex: start + texto.length }, textStyle: {}, fields: "bold,italic,underline,strikethrough,foregroundColor,backgroundColor,fontSize,weightedFontFamily" } },
  ];
  for (const r of rangos) {
    reqs.push({ updateParagraphStyle: { range: { startIndex: r.s, endIndex: r.e }, paragraphStyle: { namedStyleType: estilo[r.tipo] }, fields: "namedStyleType" } });
    reqs.push(r.tipo === "li"
      ? { createParagraphBullets: { range: { startIndex: r.s, endIndex: r.e }, bulletPreset: "BULLET_DISC_CIRCLE_SQUARE" } }
      : { deleteParagraphBullets: { range: { startIndex: r.s, endIndex: r.e } } });
  }
  reqs.push(...estilos);
  return { reqs, siguiente };
}

// Mueve un capítulo con tablas cuando también hay tablas en lo que lo separa del destino: arma una copia en el destino
// (los párrafos con su estilo y cada tabla con sus textos y su formato) y recién después borra el original, verificando que sea el correcto.
async function moverConTablas(gtoken: string, id: string, cont: any[], ini: number, fin: number, pos: number, capitulo: string): Promise<string | null> {
  const batch = (requests: any[]) => gfetch(gtoken, `https://docs.googleapis.com/v1/documents/${id}:batchUpdate`, { method: "POST", body: JSON.stringify({ requests }) });
  const elems = cont.filter((p) => p.startIndex >= ini && p.endIndex <= fin && (p.table || p.paragraph));
  type Seg = { tipo: "pars"; items: any[]; fusion: boolean } | { tipo: "tabla"; dt: any; directa: boolean };
  const segs: Seg[] = [];
  let tras = false;
  for (let k = 0; k < elems.length; k++) {
    const el = elems[k];
    if (el.table) { segs.push({ tipo: "tabla", dt: datosTabla(el), directa: tras }); tras = true; continue; }
    const it = itemDeParrafo(el);
    if (tras && !it.runs.length && (k === elems.length - 1 || elems[k + 1].table)) continue;
    const ult = segs[segs.length - 1];
    if (ult && ult.tipo === "pars" && !tras) ult.items.push(it);
    else segs.push({ tipo: "pars", items: [it], fusion: tras });
    tras = false;
  }
  const fin0: number = cont[cont.length - 1].endIndex;
  const parcial = "Se alcanzó a copiar solo una parte del capítulo en el destino y el original sigue intacto: hay que borrar esa copia incompleta (o volver atrás con el historial de versiones).";
  const avisos: string[] = [];
  let cursor = pos;
  for (const s of segs) {
    if (s.tipo === "pars") {
      const g = reqsGrupoMover(cursor, s.items, s.fusion);
      if (g.reqs.length) { const r = await batch(g.reqs); if (!r.ok) return `no pude armar el capítulo en el destino. ${parcial}`; }
      cursor = g.siguiente;
    } else {
      const r = await recrearTabla(gtoken, id, s.directa ? cursor : cursor - 1, s.dt);
      if (r.error) return `${r.error} ${parcial}`;
      if (r.aviso) avisos.push(r.aviso);
      cursor = r.fin;
    }
  }
  const nuevo = await leerCuerpo(gtoken, id);
  if (!nuevo || !nuevo.length) return `armé la copia pero no pude releer el documento para borrar el original. ${parcial}`;
  const ult: number = nuevo[nuevo.length - 1].endIndex;
  const crecio = ult - fin0;
  const s0 = pos < ini ? ini + crecio : ini, e0 = pos < ini ? fin + crecio : fin;
  const h = nuevo.find((p: any) => p.startIndex === s0);
  const okTitulo = h && nivelTitulo(h) > 0 && textoParrafo(h).trim().toLowerCase() === capitulo.trim().toLowerCase();
  const okFin = nuevo.some((p: any) => p.startIndex === e0) || e0 === ult - 1;
  if (!okTitulo || !okFin) return `armé la copia pero no pude confirmar cuál es el original para borrarlo, así que el capítulo quedó duplicado: hay que borrar a mano uno de los dos.`;
  const del = await batch([{ deleteContentRange: { range: { startIndex: s0, endIndex: e0 } } }]);
  if (!del.ok) return `armé la copia pero no pude borrar el original, así que el capítulo quedó duplicado: hay que borrar a mano uno de los dos.`;
  return avisos.length ? `OK_AVISO:${[...new Set(avisos)].join(", ")}` : null;
}

async function leerTablas(gtoken: string, id: string): Promise<any[] | null> {
  const d = await gfetch(gtoken, `https://docs.googleapis.com/v1/documents/${id}?fields=${encodeURIComponent("body.content(startIndex,endIndex,table(tableRows(tableCells(startIndex,endIndex,content(startIndex,endIndex)))))")}`);
  return d.ok ? (d.json?.body?.content || []).filter((p: any) => p.table) : null;
}

// ---- Aspecto: fuente, tamano, color, interlineado, espaciado, alineacion y bordes de tabla (v50) ----
const NIVELES_ESTILO: Record<string, string> = { h1: "HEADING_1", h2: "HEADING_2", h3: "HEADING_3" };
function rgbDeHex(h: unknown): any | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(h ?? "").trim());
  if (!m) return null;
  const v = parseInt(m[1], 16);
  return { red: ((v >> 16) & 255) / 255, green: ((v >> 8) & 255) / 255, blue: (v & 255) / 255 };
}
const ptDe = (v: number) => ({ magnitude: v, unit: "PT" });
function estiloDeOp(op: any): { text: any; tf: string[]; par: any; pf: string[]; error?: string } {
  const text: any = {}, tf: string[] = [], par: any = {}, pf: string[] = [];
  const mal = (m: string) => ({ text, tf, par, pf, error: m });
  if (op.fuente !== undefined) { text.weightedFontFamily = { fontFamily: String(op.fuente).slice(0, 60) }; tf.push("weightedFontFamily"); }
  if (op.tamano !== undefined) { const v = Number(op.tamano); if (!(v >= 1 && v <= 400)) return mal("el tamano tiene que estar entre 1 y 400 puntos."); text.fontSize = ptDe(v); tf.push("fontSize"); }
  if (op.color !== undefined) { const c = rgbDeHex(op.color); if (!c) return mal("el color va en hexadecimal, por ejemplo #1F3864."); text.foregroundColor = { color: { rgbColor: c } }; tf.push("foregroundColor"); }
  if (op.fondo !== undefined) { const c = rgbDeHex(op.fondo); if (!c) return mal("el fondo va en hexadecimal, por ejemplo #FFFF00."); text.backgroundColor = { color: { rgbColor: c } }; tf.push("backgroundColor"); }
  if (op.negrita !== undefined) { text.bold = !!op.negrita; tf.push("bold"); }
  if (op.cursiva !== undefined) { text.italic = !!op.cursiva; tf.push("italic"); }
  if (op.subrayado !== undefined) { text.underline = !!op.subrayado; tf.push("underline"); }
  if (op.interlineado !== undefined) { const v = Number(op.interlineado); if (!(v >= 50 && v <= 500)) return mal("el interlineado va en porcentaje entre 50 y 500 (100 es simple)."); par.lineSpacing = v; pf.push("lineSpacing"); }
  if (op.espacio_antes !== undefined) { const v = Number(op.espacio_antes); if (!(v >= 0 && v <= 400)) return mal("espacio_antes va en puntos."); par.spaceAbove = ptDe(v); pf.push("spaceAbove"); }
  if (op.espacio_despues !== undefined) { const v = Number(op.espacio_despues); if (!(v >= 0 && v <= 400)) return mal("espacio_despues va en puntos."); par.spaceBelow = ptDe(v); pf.push("spaceBelow"); }
  if (op.alineacion !== undefined) {
    const m: Record<string, string> = { izquierda: "START", centro: "CENTER", derecha: "END", justificado: "JUSTIFIED" };
    const a = m[String(op.alineacion).toLowerCase()];
    if (!a) return mal("la alineacion es izquierda, centro, derecha o justificado.");
    par.alignment = a; pf.push("alignment");
  }
  return { text, tf, par, pf };
}
function parrafosDeCuerpo(content: any[], enTabla = false, out: any[] = []): any[] {
  for (const el of content || []) {
    if (el.paragraph) {
      const txt = (el.paragraph.elements || []).map((e: any) => e.textRun?.content || "").join("");
      out.push({ s: el.startIndex, e: el.endIndex, nm: el.paragraph.paragraphStyle?.namedStyleType || "NORMAL_TEXT", lista: !!el.paragraph.bullet, enTabla, txt });
    } else if (el.table) {
      for (const f of el.table.tableRows || []) for (const c of f.tableCells || []) parrafosDeCuerpo(c.content, true, out);
    }
  }
  return out;
}

async function aplicarOpsDocumento(gtoken: string, id: string, ops: any[], plantillaId?: string): Promise<{ aplicadas: string[]; error?: string }> {
  const aplicadas: string[] = [];
  const batch = (requests: any[]) => gfetch(gtoken, `https://docs.googleapis.com/v1/documents/${id}:batchUpdate`, { method: "POST", body: JSON.stringify({ requests }) });
  for (let i = 0; i < ops.length; i++) {
    const op = ops[i] || {};
    const n = `Operación ${i + 1}`;
    if (op.op === "reemplazar") {
      const buscar = String(op.buscar ?? "");
      if (!buscar) return { aplicadas, error: `${n}: falta el texto a buscar.` };
      const r = await batch([{ replaceAllText: { containsText: { text: buscar, matchCase: true }, replaceText: limpiarTexto(op.por, 4000) } }]);
      if (!r.ok) return { aplicadas, error: `${n}: no pude reemplazar el texto.` };
      const veces = r.json?.replies?.[0]?.replaceAllText?.occurrencesChanged || 0;
      if (!veces) return { aplicadas, error: `${n}: no encontré el texto "${buscar.slice(0, 60)}" tal cual (distingue mayúsculas).` };
      aplicadas.push(`Reemplazado "${buscar.slice(0, 40)}" (${veces} vez/veces)`);
    } else if (op.op === "reescribir_capitulo" || op.op === "agregar_en_capitulo" || op.op === "agregar_al_final") {
      const bloques = limpiarBloques(op.bloques);
      if (!bloques.length) return { aplicadas, error: `${n}: faltan los bloques de contenido.` };
      const cont = await leerCuerpo(gtoken, id);
      if (!cont) return { aplicadas, error: `${n}: no pude leer el documento.` };
      let reqs: any[];
      if (op.op === "agregar_al_final") {
        const marca = [...cont].reverse().find((p) => p.paragraph && textoParrafo(p).includes("++++++"));
        const pos = marca ? marca.startIndex : cont[cont.length - 1].endIndex - 1;
        reqs = reqsInsertar(pos, bloques);
        aplicadas.push(`Agregado al final (${bloques.length} bloques)`);
      } else {
        const cap = buscarCapitulo(cont, String(op.capitulo ?? ""));
        if (!cap) return { aplicadas, error: `${n}: no encontré un título llamado "${String(op.capitulo ?? "").slice(0, 60)}".` };
        if (op.op === "reescribir_capitulo") {
          const dentro = cont.filter((p) => p.startIndex >= cap.inicioCuerpo && p.endIndex <= cap.fin);
          const nT = dentro.filter((p) => p.table).length;
          if (!nT) {
            reqs = reqsInsertar(cap.inicioCuerpo, bloques, cap.fin);
            aplicadas.push(`Reescrito el capítulo "${op.capitulo}"`);
          } else {
            // Con tablas: el texto nuevo reemplaza al texto viejo y las tablas quedan como están. Docs no deja borrar entero el párrafo que toca una tabla: de esos se borra solo el texto.
            const k0 = dentro.findIndex((p) => p.table);
            if (k0 <= 0) return { aplicadas, error: `${n}: el capítulo "${String(op.capitulo).slice(0, 60)}" empieza directamente con una tabla. Para sumarle texto usá agregar_en_capitulo y para cambiar la tabla editar_celda, agregar_fila_tabla o eliminar_fila_tabla. No se cambió nada.` };
            reqs = [];
            for (let k = dentro.length - 1; k >= 0; k--) {
              const p = dentro[k];
              if (!p.paragraph) continue;
              if (k === k0 - 1) {
                if (p.endIndex - 1 > p.startIndex) reqs.push({ deleteContentRange: { range: { startIndex: p.startIndex, endIndex: p.endIndex - 1 } } });
                reqs.push(...reqsGrupoMover(p.startIndex, bloques.map((b: BloqueDoc) => ({ tipo: b.tipo, runs: [{ t: b.texto, b: false, i: false }] })), true).reqs);
                continue;
              }
              if (k > k0) {
                const vacio = textoParrafo(p).trim() === "";
                const tocaTabla = !!dentro[k - 1]?.table || !!dentro[k + 1]?.table;
                if (vacio && dentro[k - 1]?.table) continue;
                if (tocaTabla) { if (p.endIndex - 1 > p.startIndex) reqs.push({ deleteContentRange: { range: { startIndex: p.startIndex, endIndex: p.endIndex - 1 } } }); continue; }
              }
              reqs.push({ deleteContentRange: { range: { startIndex: p.startIndex, endIndex: p.endIndex } } });
            }
            aplicadas.push(`Reescrito el capítulo "${op.capitulo}" conservando sus ${nT} tabla(s) (el texto nuevo queda antes de las tablas)`);
          }
        } else {
          reqs = reqsInsertar(cap.fin, bloques);
          aplicadas.push(`Agregado al final del capítulo "${op.capitulo}" (${bloques.length} bloques)`);
        }
      }
      const r = await batch(reqs);
      if (!r.ok) { aplicadas.pop(); return { aplicadas, error: `${n}: no pude escribir los cambios.` }; }
    } else if (op.op === "eliminar_capitulo") {
      const cont = await leerCuerpo(gtoken, id);
      if (!cont) return { aplicadas, error: `${n}: no pude leer el documento.` };
      const nombreCap = String(op.capitulo ?? "");
      const i = cont.findIndex((p) => nivelTitulo(p) > 0 && textoParrafo(p).trim().toLowerCase() === nombreCap.trim().toLowerCase());
      const cap = buscarCapitulo(cont, nombreCap);
      if (i < 0 || !cap) return { aplicadas, error: `${n}: no encontr\u00e9 un t\u00edtulo llamado "${nombreCap.slice(0, 60)}".` };
      if (cap.fin <= cont[i].startIndex) return { aplicadas, error: `${n}: no hay nada que eliminar.` };
      const nTablas = cont.filter((p) => p.table && p.startIndex >= cont[i].startIndex && p.endIndex <= cap.fin).length;
      if (nTablas && op.incluye_tablas !== true) return { aplicadas, error: `${n}: el capítulo "${nombreCap.slice(0, 60)}" tiene ${nTablas} tabla(s) y se perderían. Para cambiarlo de lugar usá mover_capitulo, que conserva las tablas. Para sacarlo del documento con sus tablas, repetí la operación con incluye_tablas true. No se cambió nada.` };
      const r = await batch([{ deleteContentRange: { range: { startIndex: cont[i].startIndex, endIndex: cap.fin } } }]);
      if (!r.ok) return { aplicadas, error: `${n}: no pude eliminar el cap\u00edtulo.` };
      aplicadas.push(`Eliminado el cap\u00edtulo "${nombreCap}" con sus subcap\u00edtulos`);
    } else if (op.op === "eliminar_parrafo") {
      const cont = await leerCuerpo(gtoken, id);
      if (!cont) return { aplicadas, error: `${n}: no pude leer el documento.` };
      const b = String(op.buscar ?? "").trim().toLowerCase();
      if (!b) return { aplicadas, error: `${n}: falta el texto del p\u00e1rrafo.` };
      const hits = cont.filter((p) => p.paragraph && !textoParrafo(p).includes("++++++") && textoParrafo(p).toLowerCase().includes(b));
      if (hits.length !== 1) return { aplicadas, error: `${n}: el texto aparece en ${hits.length} p\u00e1rrafos y tiene que ser uno solo. Us\u00e1 un fragmento m\u00e1s espec\u00edfico.` };
      const r = await batch([{ deleteContentRange: { range: { startIndex: hits[0].startIndex, endIndex: hits[0].endIndex } } }]);
      if (!r.ok) return { aplicadas, error: `${n}: no pude eliminar el p\u00e1rrafo.` };
      aplicadas.push(`Eliminado el p\u00e1rrafo "${textoParrafo(hits[0]).trim().slice(0, 40)}"`);
    } else if (op.op === "cambiar_nivel") {
      const cont = await leerCuerpo(gtoken, id);
      if (!cont) return { aplicadas, error: `${n}: no pude leer el documento.` };
      const t = String(op.titulo ?? "").trim().toLowerCase();
      const estilo: Record<string, string> = { h1: "HEADING_1", h2: "HEADING_2", h3: "HEADING_3", p: "NORMAL_TEXT" };
      if (!t || !estilo[String(op.nivel)]) return { aplicadas, error: `${n}: faltan el t\u00edtulo o el nivel (h1, h2, h3 o p).` };
      const hits = cont.filter((p) => p.paragraph && textoParrafo(p).trim().toLowerCase() === t);
      if (hits.length !== 1) return { aplicadas, error: `${n}: encontr\u00e9 ${hits.length} p\u00e1rrafos con ese texto exacto y tiene que ser uno.` };
      const r = await batch([{ updateParagraphStyle: { range: { startIndex: hits[0].startIndex, endIndex: hits[0].endIndex }, paragraphStyle: { namedStyleType: estilo[String(op.nivel)] }, fields: "namedStyleType" } }]);
      if (!r.ok) return { aplicadas, error: `${n}: no pude cambiar el nivel.` };
      aplicadas.push(`"${String(op.titulo).slice(0, 40)}" pasa a ${op.nivel}`);
    } else if (op.op === "formato_texto") {
      const buscar = String(op.buscar ?? "");
      if (!buscar || (op.negrita === undefined && op.cursiva === undefined)) return { aplicadas, error: `${n}: faltan el texto o el formato (negrita, cursiva).` };
      const campos = "body.content(startIndex,endIndex,paragraph(elements(startIndex,textRun.content)),table(tableRows(tableCells(content(paragraph(elements(startIndex,textRun.content))))))";
      const d = await gfetch(gtoken, `https://docs.googleapis.com/v1/documents/${id}?fields=${encodeURIComponent(campos)}`);
      if (!d.ok) return { aplicadas, error: `${n}: no pude leer el documento.` };
      const reqs: any[] = [];
      const style: any = {}; const fl: string[] = [];
      if (op.negrita !== undefined) { style.bold = !!op.negrita; fl.push("bold"); }
      if (op.cursiva !== undefined) { style.italic = !!op.cursiva; fl.push("italic"); }
      for (const r of recogerRuns(d.json?.body?.content || [])) {
        let k = r.t.indexOf(buscar);
        while (k >= 0) { reqs.push({ updateTextStyle: { range: { startIndex: r.s + k, endIndex: r.s + k + buscar.length }, textStyle: style, fields: fl.join(",") } }); k = r.t.indexOf(buscar, k + buscar.length); }
      }
      if (!reqs.length) return { aplicadas, error: `${n}: no encontr\u00e9 el texto "${buscar.slice(0, 60)}" tal cual.` };
      const r = await batch(reqs.slice(0, 400));
      if (!r.ok) return { aplicadas, error: `${n}: no pude aplicar el formato.` };
      aplicadas.push(`Formato aplicado a "${buscar.slice(0, 40)}" (${reqs.length} vez/veces)`);
    } else if (op.op === "aplicar_estilo") {
      const est = estiloDeOp(op);
      if (est.error) return { aplicadas, error: `${n}: ${est.error}` };
      const hayBorde = op.borde_color !== undefined || op.borde_ancho !== undefined || op.fondo_celda !== undefined;
      if (!est.tf.length && !est.pf.length && !hayBorde) return { aplicadas, error: `${n}: falta indicar qu\u00e9 aspecto cambiar (fuente, tamano, color, fondo, negrita, cursiva, subrayado, interlineado, espacio_antes, espacio_despues, alineacion, borde_color, borde_ancho, fondo_celda).` };
      const donde = String(op.donde ?? "").toLowerCase();
      if (!["nivel", "capitulo", "texto", "tabla", "todo"].includes(donde)) return { aplicadas, error: `${n}: donde tiene que ser nivel, capitulo, texto, tabla o todo.` };
      if (op.a_los !== undefined && !["h1", "h2", "h3", "p", "li"].includes(String(op.a_los))) return { aplicadas, error: `${n}: a_los tiene que ser h1, h2, h3, p o li.` };
      const campos = "body.content(startIndex,endIndex,paragraph(paragraphStyle.namedStyleType,bullet.listId,elements(startIndex,endIndex,textRun.content)),table(rows,columns,tableRows(tableCells(content(startIndex,endIndex,paragraph(paragraphStyle.namedStyleType,bullet.listId,elements(startIndex,endIndex,textRun.content)))))))";
      const d = await gfetch(gtoken, `https://docs.googleapis.com/v1/documents/${id}?fields=${encodeURIComponent(campos)}`);
      if (!d.ok) return { aplicadas, error: `${n}: no pude leer el documento.` };
      const content: any[] = d.json?.body?.content || [];
      const finDoc: number = content.length ? content[content.length - 1].endIndex : 0;
      const pars = parrafosDeCuerpo(content).filter((p) => !p.txt.includes("++++++"));
      const aLos = op.a_los ? String(op.a_los) : "";
      const filtro = (p: any) => !aLos || (aLos === "li" ? p.lista : aLos === "p" ? (p.nm === "NORMAL_TEXT" && !p.lista) : p.nm === NIVELES_ESTILO[aLos]);
      const reqs: any[] = [];
      const rangosTxt: Array<{ s: number; e: number }> = [];
      let cuantos = 0, donde2 = "";
      const mezclar = (xs: Array<{ s: number; e: number }>) => {
        const ord = [...xs].sort((a, b) => a.s - b.s); const out: Array<{ s: number; e: number }> = [];
        for (const r of ord) { const u = out[out.length - 1]; if (u && r.s <= u.e) u.e = Math.max(u.e, r.e); else out.push({ ...r }); }
        return out;
      };
      const armar = (sel: any[]) => {
        cuantos = sel.length;
        for (const r of mezclar(sel.map((p) => ({ s: p.s, e: Math.min(p.e, finDoc - 1) })).filter((r) => r.e > r.s))) {
          if (est.tf.length) reqs.push({ updateTextStyle: { range: { startIndex: r.s, endIndex: r.e }, textStyle: est.text, fields: est.tf.join(",") } });
          if (est.pf.length) reqs.push({ updateParagraphStyle: { range: { startIndex: r.s, endIndex: r.e }, paragraphStyle: est.par, fields: est.pf.join(",") } });
        }
      };
      if (donde === "nivel") {
        if (!aLos) return { aplicadas, error: `${n}: con donde nivel hay que indicar a_los (h1, h2, h3, p o li).` };
        armar(pars.filter((p) => !p.enTabla && filtro(p))); donde2 = `todos los ${aLos}`;
      } else if (donde === "todo") {
        armar(pars.filter(filtro)); donde2 = aLos ? `todos los ${aLos} del documento` : "todo el documento";
      } else if (donde === "capitulo") {
        const t = String(op.capitulo ?? "").trim().toLowerCase();
        const niv = (el: any) => { const m = /^HEADING_(\d)$/.exec(el.paragraph?.paragraphStyle?.namedStyleType || ""); return m ? Number(m[1]) : 0; };
        const txt = (el: any) => (el.paragraph?.elements || []).map((e: any) => e.textRun?.content || "").join("").replace(/\n/g, "").trim().toLowerCase();
        const hits = content.filter((el) => el.paragraph && niv(el) > 0 && txt(el) === t);
        if (!t || hits.length !== 1) return { aplicadas, error: `${n}: encontr\u00e9 ${hits.length} cap\u00edtulos con ese t\u00edtulo exacto y tiene que ser uno.` };
        const h = hits[0]; const nh = niv(h);
        const sig = content.find((el) => el.startIndex > h.startIndex && el.paragraph && niv(el) > 0 && niv(el) <= nh);
        const hasta = sig ? sig.startIndex : finDoc;
        armar(pars.filter((p) => p.s >= h.startIndex && p.e <= hasta && filtro(p))); donde2 = `el cap\u00edtulo "${String(op.capitulo).slice(0, 40)}"`;
      } else if (donde === "texto") {
        const buscar = String(op.buscar ?? "");
        if (!buscar) return { aplicadas, error: `${n}: falta el texto a buscar.` };
        if (est.pf.length) return { aplicadas, error: `${n}: sobre un texto suelto solo se puede cambiar el aspecto de las letras (fuente, tamano, color, negrita...). Para interlineado, espaciado o alineacion us\u00e1 un nivel, un cap\u00edtulo o todo.` };
        for (const r of recogerRuns(content)) { let k = r.t.indexOf(buscar); while (k >= 0) { rangosTxt.push({ s: r.s + k, e: r.s + k + buscar.length }); k = r.t.indexOf(buscar, k + buscar.length); } }
        if (!rangosTxt.length) return { aplicadas, error: `${n}: no encontr\u00e9 el texto "${buscar.slice(0, 60)}" tal cual.` };
        cuantos = rangosTxt.length; donde2 = `"${buscar.slice(0, 40)}"`;
        for (const r of rangosTxt) if (est.tf.length) reqs.push({ updateTextStyle: { range: { startIndex: r.s, endIndex: r.e }, textStyle: est.text, fields: est.tf.join(",") } });
      } else {
        const tablas = content.filter((el) => el.table);
        const t = tablas[Number(op.tabla) - 1];
        if (!t) return { aplicadas, error: `${n}: no encontr\u00e9 la tabla ${op.tabla}. Revis\u00e1 el esquema con estructura_documento.` };
        const nf: number = t.table.rows, nc: number = t.table.columns;
        const f0 = op.fila !== undefined ? Number(op.fila) - 1 : 0, c0 = op.columna !== undefined ? Number(op.columna) - 1 : 0;
        if (f0 < 0 || f0 >= nf || c0 < 0 || c0 >= nc) return { aplicadas, error: `${n}: la tabla ${op.tabla} tiene ${nf} filas y ${nc} columnas.` };
        const fs = op.fila !== undefined ? 1 : nf, cs = op.columna !== undefined ? 1 : nc;
        const sel: any[] = [];
        t.table.tableRows.forEach((fila: any, fi: number) => { if (fi >= f0 && fi < f0 + fs) fila.tableCells.forEach((c: any, ci: number) => { if (ci >= c0 && ci < c0 + cs) parrafosDeCuerpo(c.content, true, sel); }); });
        armar(sel.filter((p) => !p.txt.includes("++++++")));
        if (hayBorde) {
          const cs2: any = {}; const cf: string[] = [];
          if (op.fondo_celda !== undefined) { const c = rgbDeHex(op.fondo_celda); if (!c) return { aplicadas, error: `${n}: fondo_celda va en hexadecimal, por ejemplo #D9E2F3.` }; cs2.backgroundColor = { color: { rgbColor: c } }; cf.push("backgroundColor"); }
          const col = op.borde_color !== undefined ? rgbDeHex(op.borde_color) : null;
          if (op.borde_color !== undefined && !col) return { aplicadas, error: `${n}: borde_color va en hexadecimal, por ejemplo #808080.` };
          const anc = op.borde_ancho !== undefined ? Number(op.borde_ancho) : null;
          if (anc !== null && !(anc >= 0 && anc <= 20)) return { aplicadas, error: `${n}: borde_ancho va en puntos, de 0 a 20.` };
          // Google no deja cambiar solo una parte del borde: se manda completo (lo que falte va en negro y 1 punto).
          if (anc !== null || col) {
            for (const lado of ["borderTop", "borderBottom", "borderLeft", "borderRight"]) {
              cs2[lado] = { color: { color: { rgbColor: col || { red: 0, green: 0, blue: 0 } } }, width: ptDe(anc !== null ? anc : 1), dashStyle: "SOLID" };
              cf.push(lado);
            }
          }
          reqs.push({ updateTableCellStyle: { tableRange: { tableCellLocation: { tableStartLocation: { index: t.startIndex }, rowIndex: f0, columnIndex: c0 }, rowSpan: fs, columnSpan: cs }, tableCellStyle: cs2, fields: cf.join(",") } });
        }
        donde2 = `la tabla ${op.tabla}`;
      }
      if (!reqs.length) return { aplicadas, error: `${n}: no encontr\u00e9 p\u00e1rrafos con ese criterio para cambiarles el aspecto.` };
      for (let k = 0; k < reqs.length; k += 300) {
        const r = await batch(reqs.slice(k, k + 300));
        if (!r.ok) return { aplicadas, error: `${n}: no pude aplicar el aspecto${k ? " (una parte ya se aplic\u00f3)" : ""}: ${String(r.json?.error?.message || r.txt || "").slice(0, 200)}` };
      }
      aplicadas.push(`Aspecto aplicado a ${donde2} (${cuantos} p\u00e1rrafo(s) o fragmento(s))`);
    } else if (op.op === "editar_celda") {
      const tablas = await leerTablas(gtoken, id);
      const t = tablas?.[Number(op.tabla) - 1];
      const celda = t?.table?.tableRows?.[Number(op.fila) - 1]?.tableCells?.[Number(op.columna) - 1];
      if (!celda) return { aplicadas, error: `${n}: no encontr\u00e9 esa celda (tabla ${op.tabla}, fila ${op.fila}, columna ${op.columna}). Revis\u00e1 el esquema con estructura_documento.` };
      const ini = celda.startIndex + 1, fin = celda.endIndex - 1;
      const reqs: any[] = [];
      if (fin > ini) reqs.push({ deleteContentRange: { range: { startIndex: ini, endIndex: fin } } });
      const nuevo = limpiarTexto(op.texto, 600).replace(/\r?\n/g, " ").trim();
      if (nuevo) reqs.push({ insertText: { location: { index: ini }, text: nuevo } });
      if (!reqs.length) return { aplicadas, error: `${n}: la celda ya est\u00e1 vac\u00eda.` };
      const r = await batch(reqs);
      if (!r.ok) return { aplicadas, error: `${n}: no pude editar la celda.` };
      aplicadas.push(`Celda (${op.fila}, ${op.columna}) de la tabla ${op.tabla} actualizada`);
    } else if (op.op === "agregar_fila_tabla") {
      const tablas = await leerTablas(gtoken, id);
      const t = tablas?.[Number(op.tabla) - 1];
      if (!t) return { aplicadas, error: `${n}: no encontr\u00e9 la tabla ${op.tabla}.` };
      const nf = t.table.tableRows.length;
      const despues = Math.min(Math.max(Number(op.despues_de_fila) || nf, 1), nf);
      const valores: string[] = (Array.isArray(op.valores) ? op.valores : []).map((x: any) => limpiarTexto(x, 600).replace(/\r?\n/g, " ").trim());
      const ins = await batch([{ insertTableRow: { tableCellLocation: { tableStartLocation: { index: t.startIndex }, rowIndex: despues - 1, columnIndex: 0 }, insertBelow: true } }]);
      if (!ins.ok) return { aplicadas, error: `${n}: no pude agregar la fila.` };
      if (valores.some(Boolean)) {
        const t2 = (await leerTablas(gtoken, id))?.[Number(op.tabla) - 1];
        const fila = t2?.table?.tableRows?.[despues];
        const reqs: any[] = [];
        for (let c = Math.min(valores.length, fila?.tableCells?.length || 0) - 1; c >= 0; c--) {
          if (valores[c]) reqs.push({ insertText: { location: { index: fila.tableCells[c].content[0].startIndex }, text: valores[c] } });
        }
        if (reqs.length) { const f = await batch(reqs); if (!f.ok) return { aplicadas, error: `${n}: la fila se agreg\u00f3 pero no pude cargar los textos.` }; }
      }
      aplicadas.push(`Fila agregada despu\u00e9s de la ${despues} en la tabla ${op.tabla}`);
    } else if (op.op === "eliminar_fila_tabla") {
      const tablas = await leerTablas(gtoken, id);
      const t = tablas?.[Number(op.tabla) - 1];
      if (!t || !t.table.tableRows[Number(op.fila) - 1]) return { aplicadas, error: `${n}: no encontr\u00e9 esa fila (tabla ${op.tabla}, fila ${op.fila}).` };
      const r = await batch([{ deleteTableRow: { tableCellLocation: { tableStartLocation: { index: t.startIndex }, rowIndex: Number(op.fila) - 1, columnIndex: 0 } } }]);
      if (!r.ok) return { aplicadas, error: `${n}: no pude eliminar la fila.` };
      aplicadas.push(`Fila ${op.fila} eliminada de la tabla ${op.tabla}`);
    } else if (op.op === "eliminar_titulos_vacios") {
      const cont = await leerCuerpo(gtoken, id);
      if (!cont) return { aplicadas, error: `${n}: no pude leer el documento.` };
      const finDoc = cont[cont.length - 1].endIndex;
      const vacios = cont.filter((p) => nivelTitulo(p) > 0 && textoParrafo(p).trim() === "" && p.endIndex < finDoc).reverse();
      if (!vacios.length) { aplicadas.push("No había títulos vacíos"); continue; }
      const r = await batch(vacios.map((p) => ({ deleteContentRange: { range: { startIndex: p.startIndex, endIndex: p.endIndex } } })));
      if (!r.ok) return { aplicadas, error: `${n}: no pude eliminar los títulos vacíos.` };
      aplicadas.push(`Eliminados ${vacios.length} títulos vacíos`);
    } else if (op.op === "negrita_xternum") {
      aplicadas.push("Negrita de XTERNUM revisada en todo el documento, tablas incluidas");
    } else if (op.op === "reponer_marca") {
      const cont = await leerCuerpo(gtoken, id);
      if (!cont) return { aplicadas, error: `${n}: no pude leer el documento.` };
      if (cont.some((p) => p.paragraph && textoParrafo(p).includes("++++++"))) { aplicadas.push("La marca final ya estaba"); continue; }
      if (!plantillaId) return { aplicadas, error: `${n}: no encuentro la plantilla de informe para copiar la marca.` };
      const tc = await gfetch(gtoken, `https://docs.googleapis.com/v1/documents/${plantillaId}?fields=${encodeURIComponent("body.content(paragraph(elements(textRun(content,textStyle))))")}`);
      const mp = [...(tc.json?.body?.content || [])].reverse().find((p: any) => p.paragraph && textoParrafo(p).includes("++++++"));
      const run = mp?.paragraph?.elements?.find((e: any) => e.textRun?.content?.includes("++++++"));
      if (!run) return { aplicadas, error: `${n}: la plantilla de informe no tiene la marca final para copiar.` };
      const txt = String(run.textRun.content).replace(/\n/g, "");
      const st = run.textRun.textStyle || {};
      const camposSt = ["foregroundColor", "backgroundColor", "bold", "italic", "underline", "fontSize", "weightedFontFamily"].filter((k) => st[k] !== undefined);
      const ult = cont[cont.length - 1];
      const vacia = textoParrafo(ult).trim() === "";
      const a = vacia ? ult.startIndex : ult.endIndex, b = a + txt.length;
      const reqs: any[] = [{ insertText: { location: { index: vacia ? ult.startIndex : ult.endIndex - 1 }, text: vacia ? txt : "\n" + txt } }];
      reqs.push({ updateParagraphStyle: { range: { startIndex: a, endIndex: b + 1 }, paragraphStyle: { namedStyleType: "NORMAL_TEXT" }, fields: "namedStyleType" } });
      reqs.push({ deleteParagraphBullets: { range: { startIndex: a, endIndex: b + 1 } } });
      reqs.push({ updateTextStyle: { range: { startIndex: a, endIndex: b }, textStyle: {}, fields: "bold,italic,underline,strikethrough,foregroundColor,backgroundColor,fontSize,weightedFontFamily" } });
      if (camposSt.length) { const ts: any = {}; for (const k of camposSt) ts[k] = st[k]; reqs.push({ updateTextStyle: { range: { startIndex: a, endIndex: b }, textStyle: ts, fields: camposSt.join(",") } }); }
      const r = await batch(reqs);
      if (!r.ok) return { aplicadas, error: `${n}: no pude reponer la marca final.` };
      aplicadas.push("Repuesta la marca final copiada de la plantilla de informe");
    } else if (op.op === "mover_capitulo") {
      const e = await moverCapitulo(gtoken, id, String(op.capitulo ?? ""), String(op.despues_de ?? ""), String(op.antes_de ?? ""));
      if (e && !e.startsWith("OK_AVISO:")) return { aplicadas, error: `${n}: ${e}` };
      aplicadas.push(`Movido el capítulo "${op.capitulo}" ${op.despues_de ? `después de "${op.despues_de}"` : `antes de "${op.antes_de}"`} (las tablas se conservaron${e ? `, ${e.slice(9)}` : ""})`);
    } else if (op.op === "renombrar") {
      const nuevo = limpiarTexto(op.nombre, 200).trim();
      if (!nuevo) return { aplicadas, error: `${n}: falta el nombre nuevo.` };
      const r = await gfetch(gtoken, `https://www.googleapis.com/drive/v3/files/${id}?supportsAllDrives=true&fields=id,name`, { method: "PATCH", body: JSON.stringify({ name: nuevo }) });
      if (!r.ok) return { aplicadas, error: `${n}: no pude renombrar el archivo.` };
      aplicadas.push(`Renombrado a "${nuevo}" (mismo id y mismo link)`);
    } else if (op.op === "agregar_tabla") {
      const filas: string[][] = (Array.isArray(op.filas) ? op.filas : []).slice(0, 30).map((f: any) => (Array.isArray(f) ? f : []).slice(0, 8).map((x: any) => limpiarTexto(x, 600).replace(/\r?\n/g, " ").trim()));
      if (filas.length < 2 || !filas.some((f) => f.length)) return { aplicadas, error: `${n}: la tabla necesita un encabezado y al menos una fila.` };
      const cont = await leerCuerpo(gtoken, id);
      if (!cont) return { aplicadas, error: `${n}: no pude leer el documento.` };
      let pos: number;
      if (op.capitulo) {
        const cap = buscarCapitulo(cont, String(op.capitulo));
        if (!cap) return { aplicadas, error: `${n}: no encontré un título llamado "${String(op.capitulo).slice(0, 60)}".` };
        pos = cap.fin;
      } else {
        const marca = [...cont].reverse().find((p) => p.paragraph && textoParrafo(p).includes("++++++"));
        pos = marca ? marca.startIndex : cont[cont.length - 1].endIndex - 1;
      }
      const e = await insertarTabla(gtoken, id, pos, filas);
      if (e) return { aplicadas, error: `${n}: ${e}` };
      aplicadas.push(`Tabla de ${filas.length} filas${op.capitulo ? ` al final del capítulo "${op.capitulo}"` : " al final"}`);
    } else {
      return { aplicadas, error: `${n}: operación no reconocida. Las válidas son reemplazar, reescribir_capitulo, agregar_en_capitulo, agregar_al_final, agregar_tabla, renombrar, mover_capitulo, eliminar_capitulo, eliminar_parrafo, cambiar_nivel, formato_texto, editar_celda, agregar_fila_tabla y eliminar_fila_tabla, eliminar_titulos_vacios, negrita_xternum, reponer_marca y aplicar_estilo.` };
    }
  }
  if (aplicadas.length) await negritaXternum(gtoken, id);
  return { aplicadas };
}

async function sheetIdPorTitulo(gtoken: string, id: string, hoja: unknown): Promise<number | null> {
  const g = await gfetch(gtoken, `https://sheets.googleapis.com/v4/spreadsheets/${id}?fields=sheets.properties(sheetId,title)`);
  if (!g.ok) return null;
  const t = String(hoja ?? "").trim().toLowerCase();
  const h = (g.json?.sheets || []).map((x: any) => x.properties).find((p: any) => String(p.title).trim().toLowerCase() === t);
  return h ? h.sheetId : null;
}

async function aplicarOpsPlanilla(gtoken: string, id: string, ops: any[]): Promise<{ aplicadas: string[]; error?: string }> {
  const aplicadas: string[] = [];
  const base = `https://sheets.googleapis.com/v4/spreadsheets/${id}`;
  const nombreHoja = (h: unknown) => limpiarTexto(h, 90).replace(/'/g, "''");
  const filasOk = (f: unknown) => (Array.isArray(f) ? f : []).slice(0, 2000).map((r: any) => (Array.isArray(r) ? r : []).slice(0, 40));
  for (let i = 0; i < ops.length; i++) {
    const op = ops[i] || {};
    const n = `Operación ${i + 1}`;
    if (op.op === "agregar_filas") {
      const filas = filasOk(op.filas);
      if (!op.hoja || !filas.length) return { aplicadas, error: `${n}: faltan la hoja o las filas.` };
      const r = await gfetch(gtoken, `${base}/values/${encodeURIComponent(`'${nombreHoja(op.hoja)}'!A1`)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`, { method: "POST", body: JSON.stringify({ values: filas }) });
      if (!r.ok) return { aplicadas, error: `${n}: no pude agregar las filas (${r.json?.error?.message || r.status}).` };
      aplicadas.push(`Agregadas ${filas.length} filas en "${op.hoja}"`);
    } else if (op.op === "actualizar_rango") {
      const valores = filasOk(op.valores);
      if (!op.hoja || !op.rango || !valores.length) return { aplicadas, error: `${n}: faltan la hoja, el rango o los valores.` };
      if (!/^[A-Za-z]{1,3}\d{1,7}(:[A-Za-z]{1,3}\d{1,7})?$/.test(String(op.rango))) return { aplicadas, error: `${n}: el rango debe verse como B2 o B2:C5.` };
      const r = await gfetch(gtoken, `${base}/values/${encodeURIComponent(`'${nombreHoja(op.hoja)}'!${op.rango}`)}?valueInputOption=USER_ENTERED`, { method: "PUT", body: JSON.stringify({ values: valores }) });
      if (!r.ok) return { aplicadas, error: `${n}: no pude actualizar el rango (${r.json?.error?.message || r.status}).` };
      aplicadas.push(`Actualizado ${op.rango} en "${op.hoja}"`);
    } else if (op.op === "nueva_hoja") {
      const nombre = limpiarTexto(op.nombre, 90).replace(/[\[\]\*\?\/\\:]/g, " ").trim();
      const filas = filasOk(op.filas);
      if (!nombre) return { aplicadas, error: `${n}: falta el nombre de la hoja.` };
      const sid = 100000 + Math.floor(Math.random() * 800000);
      const r = await gfetch(gtoken, `${base}:batchUpdate`, { method: "POST", body: JSON.stringify({ requests: [
        { addSheet: { properties: { sheetId: sid, title: nombre } } },
        { updateSheetProperties: { properties: { sheetId: sid, gridProperties: { frozenRowCount: 1 } }, fields: "gridProperties.frozenRowCount" } },
        { repeatCell: { range: { sheetId: sid, startRowIndex: 0, endRowIndex: 1 }, cell: { userEnteredFormat: { textFormat: { bold: true } } }, fields: "userEnteredFormat.textFormat.bold" } },
      ] }) });
      if (!r.ok) return { aplicadas, error: `${n}: no pude crear la hoja (${r.json?.error?.message || r.status}).` };
      if (filas.length) {
        const v = await gfetch(gtoken, `${base}/values/${encodeURIComponent(`'${nombre.replace(/'/g, "''")}'!A1`)}?valueInputOption=USER_ENTERED`, { method: "PUT", body: JSON.stringify({ values: filas }) });
        if (!v.ok) return { aplicadas, error: `${n}: la hoja se creó pero no pude cargar las filas.` };
      }
      aplicadas.push(`Nueva hoja "${nombre}"`);
    } else if (op.op === "eliminar_filas") {
      const d = Number(op.desde_fila), h = Number(op.hasta_fila || op.desde_fila);
      if (!op.hoja || !(d >= 1) || !(h >= d)) return { aplicadas, error: `${n}: faltan la hoja o las filas (desde_fila y hasta_fila, contando desde 1).` };
      const sid = await sheetIdPorTitulo(gtoken, id, op.hoja);
      if (sid === null) return { aplicadas, error: `${n}: no encontré la hoja "${String(op.hoja).slice(0, 60)}".` };
      const r = await gfetch(gtoken, `${base}:batchUpdate`, { method: "POST", body: JSON.stringify({ requests: [{ deleteDimension: { range: { sheetId: sid, dimension: "ROWS", startIndex: d - 1, endIndex: h } } }] }) });
      if (!r.ok) return { aplicadas, error: `${n}: no pude eliminar las filas (${r.json?.error?.message || r.status}).` };
      aplicadas.push(`Eliminadas las filas ${d} a ${h} de "${op.hoja}"`);
    } else if (op.op === "renombrar_hoja") {
      const nuevo = limpiarTexto(op.nombre, 90).replace(/[\[\]\*\?\/\\:]/g, " ").trim();
      const sid = await sheetIdPorTitulo(gtoken, id, op.hoja);
      if (!nuevo || sid === null) return { aplicadas, error: `${n}: faltan la hoja o el nombre nuevo, o no encontré la hoja.` };
      const r = await gfetch(gtoken, `${base}:batchUpdate`, { method: "POST", body: JSON.stringify({ requests: [{ updateSheetProperties: { properties: { sheetId: sid, title: nuevo }, fields: "title" } }] }) });
      if (!r.ok) return { aplicadas, error: `${n}: no pude renombrar la hoja (${r.json?.error?.message || r.status}).` };
      aplicadas.push(`Hoja "${op.hoja}" renombrada a "${nuevo}"`);
    } else if (op.op === "limpiar_rango") {
      if (!op.hoja || !/^[A-Za-z]{1,3}\d{1,7}(:[A-Za-z]{1,3}\d{1,7})?$/.test(String(op.rango))) return { aplicadas, error: `${n}: faltan la hoja o el rango (B2 o B2:C5).` };
      const r = await gfetch(gtoken, `${base}/values/${encodeURIComponent(`'${nombreHoja(op.hoja)}'!${op.rango}`)}:clear`, { method: "POST", body: "{}" });
      if (!r.ok) return { aplicadas, error: `${n}: no pude limpiar el rango (${r.json?.error?.message || r.status}).` };
      aplicadas.push(`Limpiado ${op.rango} en "${op.hoja}"`);
    } else if (op.op === "renombrar") {
      const nuevo = limpiarTexto(op.nombre, 200).trim();
      if (!nuevo) return { aplicadas, error: `${n}: falta el nombre nuevo.` };
      const r = await gfetch(gtoken, `https://www.googleapis.com/drive/v3/files/${id}?supportsAllDrives=true&fields=id,name`, { method: "PATCH", body: JSON.stringify({ name: nuevo }) });
      if (!r.ok) return { aplicadas, error: `${n}: no pude renombrar el archivo.` };
      aplicadas.push(`Archivo renombrado a "${nuevo}" (mismo id y mismo link)`);
    } else {
      return { aplicadas, error: `${n}: operación no reconocida. Las válidas son agregar_filas, actualizar_rango, nueva_hoja, eliminar_filas, renombrar_hoja, limpiar_rango y renombrar.` };
    }
  }
  return { aplicadas };
}

export async function modificarArchivo(supabase: any, gtoken: string, drives: string[], nombre: string, args: any): Promise<any> {
  const id = idDeArchivo(args.archivo);
  if (!id) return { ok: false, error: "No reconozco el archivo. Hace falta el link o el id del documento o la planilla." };
  const f = await gfetch(gtoken, `https://www.googleapis.com/drive/v3/files/${id}?supportsAllDrives=true&fields=id,name,mimeType,driveId,trashed,capabilities(canEdit)`);
  if (f.status === 401) return { ok: false, necesita_permiso_drive: true, error: "El permiso de Drive venció. Decile que toque Dar permiso de Drive y repita el pedido." };
  if (!f.ok) return { ok: false, error: "No pude abrir ese archivo con la cuenta de Google de esta persona. Puede que no tenga acceso." };
  const esDoc = nombre === "modificar_documento";
  if (f.json?.mimeType !== (esDoc ? MIME_DOC : MIME_SHEET)) return { ok: false, error: esDoc ? "Ese archivo no es un Google Doc." : "Ese archivo no es una planilla de Google Sheets." };
  if (f.json?.trashed) return { ok: false, error: "Ese archivo está en la papelera." };
  if (!f.json?.driveId || !drives.includes(f.json.driveId)) return { ok: false, error: "Ese archivo no está en una unidad habilitada para modificar. Las habilitadas son Clientes, Productos y Métodos, y Contenidos y Branding." };
  if (!f.json?.capabilities?.canEdit) return { ok: false, error: "La cuenta de esta persona no puede editar ese archivo." };
  const { data: plantillas } = await supabase.from("asistente_plantillas_documento").select("file_id, tipo, activa");
  if ((plantillas || []).some((p: any) => p.file_id === id)) return { ok: false, error: "Las plantillas de XTERNUM no se modifican desde el asistente." };
  const ops = (Array.isArray(args.operaciones) ? args.operaciones : []).slice(0, 20);
  if (!ops.length) return { ok: false, error: "Faltan las operaciones a aplicar." };
  if (args.confirmado !== true) {
    return { ok: false, requiere_confirmacion: true, archivo: f.json.name, error: "Todavía no se cambió nada. Mostrale a la persona, en pocas líneas, qué vas a modificar en ese archivo y esperá que lo confirme. Después volvé a llamar a la herramienta con confirmado true y las mismas operaciones." };
  }
  const plantillaInforme = (plantillas || []).find((p: any) => p.tipo === "informe" && p.activa)?.file_id;
  const r = esDoc ? await aplicarOpsDocumento(gtoken, id, ops, plantillaInforme) : await aplicarOpsPlanilla(gtoken, id, ops);
  const url = esDoc ? `https://docs.google.com/document/d/${id}/edit` : `https://docs.google.com/spreadsheets/d/${id}/edit`;
  if (r.error) {
    return { ok: false, id, url, nombre: f.json.name, aplicadas: r.aplicadas, error: `${r.error} ${r.aplicadas.length ? "Lo aplicado antes de este error quedó en el archivo, se puede revisar en el historial de versiones." : "No se cambió nada."}` };
  }
  return { ok: true, id, url, nombre: f.json.name, aplicadas: r.aplicadas, nota: "El archivo es el mismo, con el mismo link. Si hace falta volver atrás está el historial de versiones de Google." };
}
