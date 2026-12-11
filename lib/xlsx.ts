/**
 * A one-sheet Excel workbook (.xlsx), written without a library.
 *
 * An .xlsx is a zip of a few XML files. Nothing here needs compression - an
 * export of a few hundred rows is a few hundred kilobytes either way - so the
 * zip is written "stored", which is the part of the format that fits in a
 * page of code. Excel, Google Sheets, Numbers and LibreOffice all open it.
 *
 * Text goes in as inline strings, numbers as numbers (so a total can be
 * summed), the header row is bold, frozen and filterable.
 */

export type XlsxCell = string | number | null

export interface XlsxSheet {
  /** Shown on the sheet's tab; Excel allows 31 characters. */
  name: string
  header: string[]
  rows: XlsxCell[][]
  /** Column widths in characters, by position; the rest get a default. */
  widths?: number[]
}

const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const PKG_REL = 'http://schemas.openxmlformats.org/package/2006/relationships'
const XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'

/** The workbook as bytes, ready for a Blob. */
export function buildXlsx(sheet: XlsxSheet): Uint8Array<ArrayBuffer> {
  return zipStored([
    ['[Content_Types].xml', contentTypes()],
    ['_rels/.rels', rootRels()],
    ['xl/workbook.xml', workbook(sheet.name)],
    ['xl/_rels/workbook.xml.rels', workbookRels()],
    ['xl/styles.xml', styles()],
    ['xl/worksheets/sheet1.xml', worksheet(sheet)],
  ])
}

/** A, B, ... Z, AA, AB ... for a zero-based column. */
export function columnName(index: number): string {
  let n = index + 1
  let name = ''
  while (n > 0) {
    const rem = (n - 1) % 26
    name = String.fromCharCode(65 + rem) + name
    n = Math.floor((n - 1) / 26)
  }
  return name
}

/** Escapes text for XML and drops the control characters XML forbids. */
function escapeXml(text: string): string {
  return text

    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function cellXml(value: XlsxCell, ref: string, style: number): string {
  const s = style ? ` s="${style}"` : ''
  if (value === null || value === '') return ''
  if (typeof value === 'number') {
    return Number.isFinite(value) ? `<c r="${ref}"${s}><v>${value}</v></c>` : ''
  }
  return `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`
}

function rowXml(cells: XlsxCell[], rowNumber: number, style: number): string {
  const inner = cells.map((v, i) => cellXml(v, `${columnName(i)}${rowNumber}`, style)).join('')
  return `<row r="${rowNumber}">${inner}</row>`
}

function worksheet(sheet: XlsxSheet): string {
  const lastCol = columnName(Math.max(0, sheet.header.length - 1))
  const lastRow = sheet.rows.length + 1
  const cols = sheet.header
    .map((_, i) => {
      const width = sheet.widths?.[i] ?? 16
      return `<col min="${i + 1}" max="${i + 1}" width="${width}" customWidth="1"/>`
    })
    .join('')
  const body = [rowXml(sheet.header, 1, 1), ...sheet.rows.map((r, i) => rowXml(r, i + 2, 0))]
  return (
    `${XML_HEAD}<worksheet xmlns="${MAIN}" xmlns:r="${REL}">` +
    '<sheetViews><sheetView workbookViewId="0">' +
    '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' +
    '</sheetView></sheetViews>' +
    `<cols>${cols}</cols><sheetData>${body.join('')}</sheetData>` +
    `<autoFilter ref="A1:${lastCol}${lastRow}"/></worksheet>`
  )
}

function workbook(name: string): string {
  const safe = escapeXml(name.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31))
  return (
    `${XML_HEAD}<workbook xmlns="${MAIN}" xmlns:r="${REL}"><sheets>` +
    `<sheet name="${safe}" sheetId="1" r:id="rId1"/></sheets></workbook>`
  )
}

function workbookRels(): string {
  const base = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
  return (
    `${XML_HEAD}<Relationships xmlns="${PKG_REL}">` +
    `<Relationship Id="rId1" Type="${base}/worksheet" Target="worksheets/sheet1.xml"/>` +
    `<Relationship Id="rId2" Type="${base}/styles" Target="styles.xml"/>` +
    '</Relationships>'
  )
}

function rootRels(): string {
  const type = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument'
  return (
    `${XML_HEAD}<Relationships xmlns="${PKG_REL}">` +
    `<Relationship Id="rId1" Type="${type}" Target="xl/workbook.xml"/></Relationships>`
  )
}

function contentTypes(): string {
  const sml = 'application/vnd.openxmlformats-officedocument.spreadsheetml'
  return (
    `${XML_HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    `<Override PartName="/xl/workbook.xml" ContentType="${sml}.sheet.main+xml"/>` +
    `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="${sml}.worksheet+xml"/>` +
    `<Override PartName="/xl/styles.xml" ContentType="${sml}.styles+xml"/>` +
    '</Types>'
  )
}

/** Style 0 is plain, style 1 is the bold header. */
function styles(): string {
  return (
    `${XML_HEAD}<styleSheet xmlns="${MAIN}">` +
    '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font>' +
    '<font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
    '<fills count="2"><fill><patternFill patternType="none"/></fill>' +
    '<fill><patternFill patternType="gray125"/></fill></fills>' +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>' +
    '</styleSheet>'
  )
}

// ---- the zip, stored (no compression) ----

const CRC_TABLE: Uint32Array = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  return table
})()

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff
  for (const byte of data) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

interface ZipEntry {
  name: Uint8Array
  data: Uint8Array
  crc: number
  offset: number
}

/** A zip header: little-endian fields of 2 or 4 bytes. */
function header(fields: [number, 2 | 4][]): Uint8Array {
  const size = fields.reduce((sum, [, width]) => sum + width, 0)
  const view = new DataView(new ArrayBuffer(size))
  let at = 0
  for (const [value, width] of fields) {
    if (width === 2) view.setUint16(at, value, true)
    else view.setUint32(at, value, true)
    at += width
  }
  return new Uint8Array(view.buffer)
}

// 1 Jan 2000, 00:00 in DOS form: the files carry no meaningful time.
const DOS_TIME = 0
const DOS_DATE = (20 << 9) | (1 << 5) | 1
const UTF8_FLAG = 0x0800

function localHeader(e: ZipEntry): Uint8Array {
  return header([
    [0x04034b50, 4],
    [20, 2],
    [UTF8_FLAG, 2],
    [0, 2],
    [DOS_TIME, 2],
    [DOS_DATE, 2],
    [e.crc, 4],
    [e.data.length, 4],
    [e.data.length, 4],
    [e.name.length, 2],
    [0, 2],
  ])
}

function centralHeader(e: ZipEntry): Uint8Array {
  return header([
    [0x02014b50, 4],
    [20, 2],
    [20, 2],
    [UTF8_FLAG, 2],
    [0, 2],
    [DOS_TIME, 2],
    [DOS_DATE, 2],
    [e.crc, 4],
    [e.data.length, 4],
    [e.data.length, 4],
    [e.name.length, 2],
    [0, 2],
    [0, 2],
    [0, 2],
    [0, 2],
    [0, 4],
    [e.offset, 4],
  ])
}

function concat(parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0))
  let at = 0
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}

function zipStored(files: [string, string][]): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder()
  const parts: Uint8Array[] = []
  const entries: ZipEntry[] = []
  let offset = 0
  for (const [name, text] of files) {
    const data = encoder.encode(text)
    const entry = { name: encoder.encode(name), data, crc: crc32(data), offset }
    const local = localHeader(entry)
    parts.push(local, entry.name, data)
    offset += local.length + entry.name.length + data.length
    entries.push(entry)
  }
  const central = concat(entries.flatMap(e => [centralHeader(e), e.name]))
  const end = header([
    [0x06054b50, 4],
    [0, 2],
    [0, 2],
    [entries.length, 2],
    [entries.length, 2],
    [central.length, 4],
    [offset, 4],
    [0, 2],
  ])
  return concat([...parts, central, end])
}
