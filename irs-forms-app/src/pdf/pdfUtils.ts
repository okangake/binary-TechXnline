import { PDFDocument, StandardFonts, rgb, type PDFPage, type PDFFont } from 'pdf-lib';

/**
 * Coordinate mapping entry for a single field on a PDF template.
 *
 * To calibrate coordinates:
 * 1. Enable "Coordinate Debug Mode" in the app.
 * 2. Click on the PDF preview to see x,y coordinates.
 * 3. Update the x,y values in the coordinate map constants.
 *
 * Coordinate system: origin is bottom-left of the page.
 * US Letter = 612 x 792 points.
 */
export interface FieldCoord {
  page: number;       // 0-indexed page number
  x: number;          // x coordinate from left edge
  y: number;          // y coordinate from bottom edge
  fontSize: number;   // font size in points
  maxChars?: number;  // max characters before clipping
  align?: 'left' | 'right' | 'center';
  maxWidth?: number;  // max width in points for text clipping
}

export type CoordinateMap = Record<string, FieldCoord>;

/**
 * Load a template PDF from the /public/templates folder.
 */
export async function loadTemplate(templatePath: string): Promise<PDFDocument> {
  const response = await fetch(templatePath);
  if (!response.ok) {
    throw new Error(`Failed to load template: ${templatePath} (${response.status})`);
  }
  const arrayBuffer = await response.arrayBuffer();
  return PDFDocument.load(arrayBuffer);
}

/**
 * Draw text on a PDF page respecting the coordinate map entry.
 * Clips text if maxChars is specified.
 * Right-aligns if align is 'right'.
 */
export function drawField(
  page: PDFPage,
  font: PDFFont,
  text: string,
  coord: FieldCoord,
): void {
  if (!text) return;

  let displayText = text.trim();

  // Clip to maxChars
  if (coord.maxChars && displayText.length > coord.maxChars) {
    displayText = displayText.substring(0, coord.maxChars);
  }

  // Clip to maxWidth
  if (coord.maxWidth) {
    while (font.widthOfTextAtSize(displayText, coord.fontSize) > coord.maxWidth && displayText.length > 0) {
      displayText = displayText.substring(0, displayText.length - 1);
    }
  }

  let x = coord.x;

  if (coord.align === 'right' && coord.maxWidth) {
    const textWidth = font.widthOfTextAtSize(displayText, coord.fontSize);
    x = coord.x + coord.maxWidth - textWidth;
  } else if (coord.align === 'center' && coord.maxWidth) {
    const textWidth = font.widthOfTextAtSize(displayText, coord.fontSize);
    x = coord.x + (coord.maxWidth - textWidth) / 2;
  }

  page.drawText(displayText, {
    x,
    y: coord.y,
    size: coord.fontSize,
    font,
    color: rgb(0, 0, 0),
  });
}

/**
 * Embed Helvetica font in a PDF document.
 */
export async function embedFont(doc: PDFDocument): Promise<PDFFont> {
  return doc.embedFont(StandardFonts.Helvetica);
}

/**
 * Format currency value for display on PDF.
 */
export function formatCurrency(val: string): string {
  const num = parseFloat(val.replace(/[^0-9.\-]/g, ''));
  if (isNaN(num)) return '';
  return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/**
 * Format SSN for display: XXX-XX-XXXX
 */
export function formatSsn(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length !== 9) return raw;
  return `${digits.slice(0, 3)}-${digits.slice(3, 5)}-${digits.slice(5)}`;
}

/**
 * Format EIN for display: XX-XXXXXXX
 */
export function formatEin(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length !== 9) return raw;
  return `${digits.slice(0, 2)}-${digits.slice(2)}`;
}
