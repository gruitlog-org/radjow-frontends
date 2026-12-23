// Just enough of an Excel file (.xlsx) to hand out a template and read it
// back, also when LibreOffice, Numbers or Google Sheets saved it: a zip with
// XML in it. No formulas, no styles read. Without a library: they are larger
// than the whole console.

export type CellValue = string | number | null
export interface ReadSheet {
  name: string
  // By row number as Excel shows it, less one.
  rows: CellValue[][]
}

const te = new TextEncoder()

// --- Reading ---

async function unzip(file: Uint8Array): Promise<(path: string) => Promise<string | null>> {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength)
  // The directory is at the end, after it at most a comment.
  let end = file.length - 22
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--
  if (end < 0) throw new Error('not a zip')
  const entries = new Map<string, { method: number; size: number; at: number }>()
  let at = view.getUint32(end + 16, true)
  for (let n = view.getUint16(end + 10, true); n > 0; n--) {
    const nameLength = view.getUint16(at + 28, true)
    const name = new TextDecoder().decode(file.subarray(at + 46, at + 46 + nameLength))
    entries.set(name.toLowerCase(), { method: view.getUint16(at + 10, true), size: view.getUint32(at + 20, true), at: view.getUint32(at + 42, true) })
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true)
  }
  return async (path) => {
    const entry = entries.get(path.toLowerCase())
    if (!entry) return null
    const start = entry.at + 30 + view.getUint16(entry.at + 26, true) + view.getUint16(entry.at + 28, true)
    const data = file.slice(start, start + entry.size)
    if (entry.method === 0) return new TextDecoder().decode(data)
    if (entry.method !== 8) throw new Error('unknown compression')
    return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()
  }
}

interface Node {
  tag: string
  attributes: Record<string, string>
  children: Node[]
  text: string
}
const ENTITIES: Record<string, string> = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" }
const decoded = (s: string) => s.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) => (hex ? String.fromCodePoint(parseInt(hex, 16)) : dec ? String.fromCodePoint(Number(dec)) : (ENTITIES[name] ?? all)))
const TOKEN = /<!\[CDATA\[([\s\S]*?)\]\]>|<!--[\s\S]*?-->|<[!?][^>]*>|<(\/?)([\w.:-]+)((?:\s+[\w.:-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g

// Names without their prefix: one program writes <row>, another <x:row>.
function parseXml(xml: string): Node {
  const root: Node = { tag: '', attributes: {}, children: [], text: '' }
  const open = [root]
  for (const [, cdata, closing, name, attributes, empty, text] of xml.matchAll(TOKEN)) {
    const parent = open[open.length - 1]
    if (cdata !== undefined) parent.text += cdata
    else if (text !== undefined) parent.text += decoded(text)
    else if (closing) {
      if (open.length > 1) open.pop()
    } else if (name) {
      const node: Node = { tag: name.replace(/^.*:/, ''), attributes: {}, children: [], text: '' }
      for (const [, key, a, b] of attributes.matchAll(/([\w.:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) node.attributes[key.replace(/^.*:/, '')] = decoded(a ?? b)
      parent.children.push(node)
      if (!empty) open.push(node)
    }
  }
  return root
}
const all = (node: Node, tag: string): Node[] => node.children.flatMap((c) => (c.tag === tag ? [c] : all(c, tag)))
// A text can be cut up in pieces with their own looks; rPh is how to pronounce it.
const textOf = (node: Node): string => node.children.map((c) => (c.tag === 't' ? c.text : c.tag === 'rPh' ? '' : textOf(c))).join('')

const columnOf = (ref: string) => [...ref.replace(/\d+$/, '')].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1

export async function readXlsx(file: Uint8Array): Promise<{ sheets: ReadSheet[]; day: (serial: number) => string }> {
  const read = await unzip(file)
  const parse = async (path: string) => {
    const xml = await read(path)
    return xml === null ? null : parseXml(xml)
  }
  const book = await parse('xl/workbook.xml')
  const links = await parse('xl/_rels/workbook.xml.rels')
  if (!book || !links) throw new Error('not a workbook')
  const shared = all((await parse('xl/sharedStrings.xml')) ?? parseXml(''), 'si').map(textOf)
  const targets = new Map(all(links, 'Relationship').map((r) => [r.attributes.Id, r.attributes.Target]))
  // Old Excels on a Mac counted days from 1904.
  const shift = all(book, 'workbookPr').some((p) => ['1', 'true'].includes(p.attributes.date1904)) ? 1462 : 0

  const value = (cell: Node): CellValue => {
    const type = cell.attributes.t
    if (type === 'inlineStr') return textOf(cell)
    const raw = cell.children.find((c) => c.tag === 'v')?.text
    if (raw === undefined || raw === '') return null
    if (type === 's') return shared[Number(raw)] ?? null
    if (type === 'b') return raw === '1' ? 'x' : 'no'
    if (type === 'str' || type === 'e' || type === 'd') return raw
    return Number(raw)
  }
  const sheets = await Promise.all(
    all(book, 'sheet').map(async (sheet) => {
      const target = targets.get(sheet.attributes.id) ?? ''
      const page = await parse(target.startsWith('/') ? target.slice(1) : `xl/${target}`)
      const rows: CellValue[][] = []
      let r = -1
      for (const row of page ? all(page, 'row') : []) {
        r = row.attributes.r ? Number(row.attributes.r) - 1 : r + 1
        const cells: CellValue[] = []
        let c = -1
        for (const cell of row.children.filter((x) => x.tag === 'c')) {
          c = cell.attributes.r ? columnOf(cell.attributes.r) : c + 1
          cells[c] = value(cell)
        }
        rows[r] = cells
      }
      // No holes.
      return { name: sheet.attributes.name, rows: Array.from(rows, (row) => Array.from(row ?? [], (x) => x ?? null)) }
    })
  )
  return { sheets, day: (serial) => dayFromSerial(serial + shift) }
}

// The day Excel counts from; as 2028-01-31.
const dayFromSerial = (serial: number) => new Date(Date.UTC(1899, 11, 30) + Math.floor(serial) * 86_400_000).toISOString().slice(0, 10)

// --- Writing ---

export interface WriteColumn {
  header: string
  width: number
  look: 'text' | 'number' | 'date'
  required?: boolean
  // What can be chosen in it; or the cells of another sheet it can be chosen
  // from, where something else is fine too.
  choices?: string[]
  from?: { sheet: string; column: number }
}
export type WriteSheet = { name: string; columns: WriteColumn[]; rows: CellValue[][] } | { name: string; lines: { text: string; title?: boolean }[] }

const LOOKS = { text: 1, number: 2, date: 3, header: 4, required: 5, title: 6, line: 7 }
const ROWS = 501

const encoded = (s: string) =>
  // eslint-disable-next-line no-control-regex
  s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const letter = (column: number) => String.fromCharCode(65 + column)
const cell = (row: number, column: number, value: CellValue, look: number) => {
  const ref = `r="${letter(column)}${row}" s="${look}"`
  if (value === null || value === '') return ''
  return typeof value === 'number' ? `<c ${ref}><v>${value}</v></c>` : `<c ${ref} t="inlineStr"><is><t xml:space="preserve">${encoded(value)}</t></is></c>`
}
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
const MAIN = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"'
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'

function sheetXml(sheet: WriteSheet): string {
  if ('lines' in sheet)
    return `${HEAD}<worksheet ${MAIN}><sheetViews><sheetView showGridLines="0" workbookViewId="0"/></sheetViews><cols><col min="1" max="1" width="100" customWidth="1"/></cols><sheetData>${sheet.lines
      .map((l, i) => `<row r="${i + 1}">${cell(i + 1, 0, l.text, l.title ? LOOKS.title : LOOKS.line)}</row>`)
      .join('')}</sheetData></worksheet>`
  const rules = sheet.columns.flatMap((c, i) => {
    const formula = c.choices ? `"${c.choices.join(',')}"` : c.from ? `'${c.from.sheet.replace(/'/g, "''")}'!$${letter(c.from.column)}$2:$${letter(c.from.column)}$${ROWS}` : null
    return formula ? [`<dataValidation type="list" allowBlank="1"${c.choices ? ' showErrorMessage="1"' : ''} sqref="${letter(i)}2:${letter(i)}${ROWS}"><formula1>${encoded(formula)}</formula1></dataValidation>`] : []
  })
  return `${HEAD}<worksheet ${MAIN}><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${sheet.columns
    .map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.width}" style="${LOOKS[c.look]}" customWidth="1"/>`)
    .join('')}</cols><sheetData><row r="1">${sheet.columns.map((c, i) => cell(1, i, c.header, c.required ? LOOKS.required : LOOKS.header)).join('')}</row>${sheet.rows
    .map((row, r) => `<row r="${r + 2}">${row.map((v, i) => cell(r + 2, i, v, LOOKS[sheet.columns[i].look])).join('')}</row>`)
    .join('')}</sheetData>${rules.length ? `<dataValidations count="${rules.length}">${rules.join('')}</dataValidations>` : ''}</worksheet>`
}

const STYLES = `${HEAD}<styleSheet ${MAIN}><numFmts count="1"><numFmt numFmtId="164" formatCode="0.###"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="15"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE7E5E4"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFDE68A"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="8"><xf/><xf numFmtId="49" applyNumberFormat="1"/><xf numFmtId="164" applyNumberFormat="1"/><xf numFmtId="14" applyNumberFormat="1"/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf fontId="1" fillId="3" applyFont="1" applyFill="1"/><xf fontId="2" applyFont="1"/><xf applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`

export function writeXlsx(sheets: WriteSheet[]): Uint8Array<ArrayBuffer> {
  const type = 'application/vnd.openxmlformats-officedocument.spreadsheetml'
  const files: [string, string][] = [
    ['[Content_Types].xml', `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${type}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${type}.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${type}.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${HEAD}<workbook ${MAIN} xmlns:r="${REL}"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${sheets.map((s, i) => `<sheet name="${encoded(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', STYLES],
    ...sheets.map((s, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s)]),
  ]
  return zip(files)
}

const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? (n >>> 1) ^ 0xedb88320 : n >>> 1
  return n
})
const crc32 = (data: Uint8Array) => ~data.reduce((crc, byte) => CRC[(crc ^ byte) & 255] ^ (crc >>> 8), -1) >>> 0

// Not compressed: it is small.
function zip(files: [string, string][]): Uint8Array<ArrayBuffer> {
  const bytes = (...fields: [number, 2 | 4][]) => fields.flatMap(([value, size]) => Array.from({ length: size }, (_, i) => (value >>> (8 * i)) & 255))
  const parts: Uint8Array[] = []
  const directory: Uint8Array[] = []
  let at = 0
  for (const [path, text] of files) {
    const [name, data] = [te.encode(path), te.encode(text)]
    // Version 2.0; names in UTF-8; stored; 1 January 1980.
    const about: [number, 2 | 4][] = [[20, 2], [0x800, 2], [0, 2], [0, 2], [33, 2], [crc32(data), 4], [data.length, 4], [data.length, 4], [name.length, 2], [0, 2]]
    const local = Uint8Array.from([...bytes([0x04034b50, 4], ...about), ...name])
    directory.push(Uint8Array.from([...bytes([0x02014b50, 4], [20, 2], ...about, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]), ...name]))
    parts.push(local, data)
    at += local.length + data.length
  }
  const size = directory.reduce((n, d) => n + d.length, 0)
  const end = Uint8Array.from(bytes([0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [size, 4], [at, 4], [0, 2]))
  const out = new Uint8Array(at + size + end.length)
  let to = 0
  for (const part of [...parts, ...directory, end]) {
    out.set(part, to)
    to += part.length
  }
  return out
}
