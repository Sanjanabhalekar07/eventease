type AttendeePdfRow = [string, string, string, string, string, string, string];

const PAGE_WIDTH = 842;
const PAGE_HEIGHT = 595;
const ROWS_PER_PAGE = 34;
const COLUMN_X = [40, 138, 270, 438, 486, 570, 632];
const COLUMN_WIDTH = [94, 128, 166, 48, 84, 62, 170];

function pdfText(value: string, maxLength: number) {
  const safe = value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^\x20-\x7e]/g, "?");
  const shortened = safe.length > maxLength ? `${safe.slice(0, maxLength - 3)}...` : safe;
  return shortened.replaceAll("\\", "\\\\").replaceAll("(", "\\(").replaceAll(")", "\\)");
}

function textAt(x: number, y: number, text: string, size = 8) {
  return `BT /F1 ${size} Tf ${x} ${y} Td (${text}) Tj ET\n`;
}

function makePage(title: string, date: string, rows: AttendeePdfRow[], page: number, totalPages: number) {
  let stream = textAt(40, 555, pdfText(title, 100), 16);
  stream += textAt(40, 537, `Attendee bookings | ${pdfText(date, 50)} | Page ${page} of ${totalPages}`, 9);
  stream += "0.75 w 40 525 m 802 525 l S\n";
  const headers = ["Booking code", "Attendee", "Email", "Tickets", "Total INR", "Status", "Booked (IST)"];
  headers.forEach((header, index) => {
    stream += textAt(COLUMN_X[index], 510, pdfText(header, Math.max(8, Math.floor(COLUMN_WIDTH[index] / 5))), 8);
  });
  stream += "0.5 w 40 504 m 802 504 l S\n";
  rows.forEach((row, rowIndex) => {
    const y = 489 - rowIndex * 13;
    row.forEach((value, columnIndex) => {
      stream += textAt(COLUMN_X[columnIndex], y, pdfText(value, Math.floor(COLUMN_WIDTH[columnIndex] / 4.5)), 7);
    });
    stream += `0.25 w 40 ${y - 4} m 802 ${y - 4} l S\n`;
  });
  return stream;
}

export function createAttendeePdf(title: string, date: string, rows: AttendeePdfRow[]) {
  const pageCount = Math.max(1, Math.ceil(rows.length / ROWS_PER_PAGE));
  const objects: string[] = [];
  objects[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
  const pageRefs: string[] = [];

  for (let pageIndex = 0; pageIndex < pageCount; pageIndex++) {
    const pageObject = 4 + pageIndex * 2;
    const streamObject = pageObject + 1;
    pageRefs.push(`${pageObject} 0 R`);
    const pageRows = rows.slice(pageIndex * ROWS_PER_PAGE, (pageIndex + 1) * ROWS_PER_PAGE);
    const stream = makePage(title, date, pageRows, pageIndex + 1, pageCount);
    objects[pageObject] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${streamObject} 0 R >>`;
    objects[streamObject] = `<< /Length ${stream.length} >>\nstream\n${stream}endstream`;
  }

  objects[2] = `<< /Type /Pages /Kids [${pageRefs.join(" ")}] /Count ${pageCount} >>`;
  let document = "%PDF-1.4\n";
  const offsets = [0];
  for (let objectNumber = 1; objectNumber < objects.length; objectNumber++) {
    offsets[objectNumber] = document.length;
    document += `${objectNumber} 0 obj\n${objects[objectNumber]}\nendobj\n`;
  }
  const xrefOffset = document.length;
  document += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let objectNumber = 1; objectNumber < objects.length; objectNumber++) {
    document += `${String(offsets[objectNumber]).padStart(10, "0")} 00000 n \n`;
  }
  document += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return new TextEncoder().encode(document);
}
