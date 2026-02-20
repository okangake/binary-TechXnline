import type { FormData } from '../forms/types';
import {
  loadTemplate,
  drawField,
  embedFont,
  formatCurrency,
  formatSsn,
  formatEin,
  type CoordinateMap,
} from './pdfUtils';

/**
 * W-2 Coordinate Map
 *
 * These coordinates map to the generated template (public/templates/w2_template.pdf).
 * US Letter = 612 x 792 points, origin at bottom-left.
 *
 * The template layout:
 *   - Title at top
 *   - Left column: employer/employee info boxes
 *   - Right column: wage/tax boxes (1-14)
 *   - Bottom: state/local boxes (15-20)
 *
 * HOW TO CALIBRATE:
 * 1. Enable "Coordinate Debug Mode" in the UI.
 * 2. Click on the rendered PDF preview to see x,y.
 * 3. Update these values.
 *
 * The page height is 792. The topY in the template generator is 792-70 = 722.
 * boxH = 50. Left column starts at x=30, right column (colMid) at ~316.
 */

const PAGE_HEIGHT = 792;
const PAGE_WIDTH = 612;

// Template layout constants (must match generate-templates.mjs)
const topY = PAGE_HEIGHT - 70;                       // 722
const boxH = 50;
const colLeft = 30;
const colMid = PAGE_WIDTH / 2 + 10;                  // 316
const colLeftW = PAGE_WIDTH / 2 - 20;                // 286
const colRightW = PAGE_WIDTH / 2 - 40;               // 266
const halfRight = colRightW / 2;                      // 133
const rightBoxH = (boxH * 1.6 + boxH + 4) / 3;      // ~51.33

// Compute Y positions for rows
const row1Y = topY;                                   // 722
const row2Y = topY - boxH - 2;                        // 670
const row3Y = row2Y - boxH * 1.6 - 2;                // ~588
const row4Y = row3Y - boxH - 2;                       // ~536

// Right-column row Y positions
const rr1Y = topY;                                    // 722
const rr2Y = rr1Y - rightBoxH - 2;                    // ~668.67
const rr3Y = rr2Y - rightBoxH - 2;                    // ~615.33
const rr4Y = rr3Y - rightBoxH - 2;                    // ~562
const rr5Y = rr4Y - rightBoxH - 2;                    // ~508.67
const rr6Y = rr5Y - rightBoxH - 2;                    // ~455.33
const rr7Y = rr6Y - rightBoxH - 2;                    // ~402
const rr8Y = rr7Y - rightBoxH - 2;                    // ~348.67

// State/local section
const stateY = row4Y - boxH * 1.2 - 2;               // ~474
const stateBoxH2 = 40;
const sw = (PAGE_WIDTH - 60) / 6;                     // ~92

// Text offset: draw text ~14pt above box bottom (inside box)
const TXT_OFFSET = 14;

export const W2_COORDS: CoordinateMap = {
  // Row 1: Tax year, EIN, SSN
  taxYear:       { page: 0, x: colLeft + 3,         y: row1Y - boxH + TXT_OFFSET,               fontSize: 11, maxWidth: 74,    align: 'center' },
  employerEin:   { page: 0, x: colLeft + 82 + 3,    y: row1Y - boxH + TXT_OFFSET,               fontSize: 10, maxWidth: colLeftW - 82 - 6, align: 'left' },
  employeeSsn:   { page: 0, x: colMid + 3,          y: row1Y - boxH + TXT_OFFSET,               fontSize: 10, maxWidth: colRightW - 6, align: 'left' },

  // Row 2: Employer info (tall box: boxH * 1.6 = 80)
  employerName:    { page: 0, x: colLeft + 3, y: row2Y - 14,                                      fontSize: 9,  maxWidth: colLeftW - 6, align: 'left' },
  employerAddress: { page: 0, x: colLeft + 3, y: row2Y - 28,                                      fontSize: 8,  maxWidth: colLeftW - 6, align: 'left' },
  employerCityStateZip: { page: 0, x: colLeft + 3, y: row2Y - 42,                                 fontSize: 8,  maxWidth: colLeftW - 6, align: 'left' },

  // Boxes 1-6 (right column, rows 1-3)
  box1: { page: 0, x: colMid + 3,                    y: rr1Y - rightBoxH + TXT_OFFSET,            fontSize: 10, maxWidth: halfRight - 6,    align: 'right' },
  box2: { page: 0, x: colMid + halfRight + 2 + 3,    y: rr1Y - rightBoxH + TXT_OFFSET,            fontSize: 10, maxWidth: halfRight - 8,    align: 'right' },
  box3: { page: 0, x: colMid + 3,                    y: rr2Y - rightBoxH + TXT_OFFSET,            fontSize: 10, maxWidth: halfRight - 6,    align: 'right' },
  box4: { page: 0, x: colMid + halfRight + 2 + 3,    y: rr2Y - rightBoxH + TXT_OFFSET,            fontSize: 10, maxWidth: halfRight - 8,    align: 'right' },
  box5: { page: 0, x: colMid + 3,                    y: rr3Y - rightBoxH + TXT_OFFSET,            fontSize: 10, maxWidth: halfRight - 6,    align: 'right' },
  box6: { page: 0, x: colMid + halfRight + 2 + 3,    y: rr3Y - rightBoxH + TXT_OFFSET,            fontSize: 10, maxWidth: halfRight - 8,    align: 'right' },

  // Row 3: Employee name
  employeeName: { page: 0, x: colLeft + 3, y: row3Y - boxH + TXT_OFFSET,                          fontSize: 10, maxWidth: colLeftW - 6, align: 'left' },

  // Boxes 7 & 8
  box7: { page: 0, x: colMid + 3,                    y: rr4Y - rightBoxH + TXT_OFFSET,            fontSize: 10, maxWidth: halfRight - 6,    align: 'right' },
  box8: { page: 0, x: colMid + halfRight + 2 + 3,    y: rr4Y - rightBoxH + TXT_OFFSET,            fontSize: 10, maxWidth: halfRight - 8,    align: 'right' },

  // Row 4: Employee address (tall box: boxH * 1.2 = 60)
  employeeAddress:      { page: 0, x: colLeft + 3, y: row4Y - 14,                                 fontSize: 8,  maxWidth: colLeftW - 6, align: 'left' },
  employeeCityStateZip: { page: 0, x: colLeft + 3, y: row4Y - 28,                                 fontSize: 8,  maxWidth: colLeftW - 6, align: 'left' },

  // Boxes 9, 10
  box9:  { page: 0, x: colMid + 3,                   y: rr5Y - rightBoxH + TXT_OFFSET,            fontSize: 10, maxWidth: halfRight - 6,    align: 'right' },
  box10: { page: 0, x: colMid + halfRight + 2 + 3,   y: rr5Y - rightBoxH + TXT_OFFSET,            fontSize: 10, maxWidth: halfRight - 8,    align: 'right' },

  // Boxes 11, 12a
  box11:  { page: 0, x: colMid + 3,                  y: rr6Y - rightBoxH + TXT_OFFSET,            fontSize: 10, maxWidth: halfRight - 6,    align: 'right' },

  // Box 14
  box14: { page: 0, x: colMid + 3,                   y: rr8Y - rightBoxH + TXT_OFFSET,            fontSize: 9,  maxWidth: colRightW - 6,   align: 'left' },

  // State/Local row 1 (boxes 15-20)
  box15State:     { page: 0, x: colLeft + 3,                      y: stateY - stateBoxH2 + TXT_OFFSET, fontSize: 9, maxWidth: sw * 0.3, align: 'left' },
  box15StateId:   { page: 0, x: colLeft + sw * 0.35,              y: stateY - stateBoxH2 + TXT_OFFSET, fontSize: 8, maxWidth: sw * 0.6, align: 'left' },
  box16:          { page: 0, x: colLeft + sw + 2 + 3,             y: stateY - stateBoxH2 + TXT_OFFSET, fontSize: 9, maxWidth: sw - 6,   align: 'right' },
  box17:          { page: 0, x: colLeft + 2 * (sw + 2) + 3,      y: stateY - stateBoxH2 + TXT_OFFSET, fontSize: 9, maxWidth: sw - 6,   align: 'right' },
  box18:          { page: 0, x: colLeft + 3 * (sw + 2) + 3,      y: stateY - stateBoxH2 + TXT_OFFSET, fontSize: 9, maxWidth: sw - 6,   align: 'right' },
  box19:          { page: 0, x: colLeft + 4 * (sw + 2) + 3,      y: stateY - stateBoxH2 + TXT_OFFSET, fontSize: 9, maxWidth: sw - 6,   align: 'right' },
  box20:          { page: 0, x: colLeft + 5 * (sw + 2) + 3,      y: stateY - stateBoxH2 + TXT_OFFSET, fontSize: 9, maxWidth: sw - 16,  align: 'left' },
};

/**
 * Fill a W-2 template PDF with user data and return the PDF bytes.
 */
export async function fillW2(data: FormData): Promise<Uint8Array> {
  const doc = await loadTemplate('/templates/w2_template.pdf');
  const font = await embedFont(doc);
  const page = doc.getPages()[0];

  // Tax Year
  drawField(page, font, data.taxYear ?? '', W2_COORDS.taxYear);

  // Employer EIN
  drawField(page, font, formatEin(data.employerEin ?? ''), W2_COORDS.employerEin);

  // Employee SSN
  drawField(page, font, formatSsn(data.employeeSsn ?? ''), W2_COORDS.employeeSsn);

  // Employer name/address
  drawField(page, font, data.employerName ?? '', W2_COORDS.employerName);
  drawField(page, font, data.employerAddress ?? '', W2_COORDS.employerAddress);

  const empCity = data.employerCity ?? '';
  const empState = data.employerState ?? '';
  const empZip = data.employerZip ?? '';
  const empCityStateZip = [empCity, empState].filter(Boolean).join(', ') + (empZip ? ` ${empZip}` : '');
  drawField(page, font, empCityStateZip, W2_COORDS.employerCityStateZip);

  // Employee name (composed from parts)
  const firstName = data.employeeFirstName ?? '';
  const mi = data.employeeMiddleInit ?? '';
  const lastName = data.employeeLastName ?? '';
  const suffix = data.employeeSuffix ?? '';
  const fullName = [firstName, mi ? mi + '.' : '', lastName, suffix].filter(Boolean).join(' ');
  drawField(page, font, fullName, W2_COORDS.employeeName);

  // Employee address
  drawField(page, font, data.employeeAddress ?? '', W2_COORDS.employeeAddress);
  const eeCity = data.employeeCity ?? '';
  const eeState = data.employeeState ?? '';
  const eeZip = data.employeeZip ?? '';
  const eeCityStateZip = [eeCity, eeState].filter(Boolean).join(', ') + (eeZip ? ` ${eeZip}` : '');
  drawField(page, font, eeCityStateZip, W2_COORDS.employeeCityStateZip);

  // Currency boxes
  const currencyFields = ['box1', 'box2', 'box3', 'box4', 'box5', 'box6', 'box7', 'box8', 'box10', 'box11', 'box16', 'box17', 'box18', 'box19'];
  for (const fieldId of currencyFields) {
    const raw = data[fieldId] ?? '';
    if (raw.trim()) {
      const coord = W2_COORDS[fieldId];
      if (coord) {
        drawField(page, font, formatCurrency(raw), coord);
      }
    }
  }

  // State/local text fields
  drawField(page, font, data.box15State ?? '', W2_COORDS.box15State);
  drawField(page, font, data.box15StateId ?? '', W2_COORDS.box15StateId);
  drawField(page, font, data.box20 ?? '', W2_COORDS.box20);

  return doc.save();
}
