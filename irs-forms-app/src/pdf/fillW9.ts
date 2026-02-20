import type { FormData } from '../forms/types';
import {
  loadTemplate,
  drawField,
  embedFont,
  formatSsn,
  formatEin,
  type CoordinateMap,
} from './pdfUtils';

/**
 * W-9 Coordinate Map
 *
 * These coordinates map to the generated template (public/templates/w9_template.pdf).
 * US Letter = 612 x 792 points, origin at bottom-left.
 *
 * HOW TO CALIBRATE:
 * 1. Enable "Coordinate Debug Mode" in the UI.
 * 2. Click on the rendered PDF preview - the x,y coordinates appear.
 * 3. Update the x,y values below.
 *
 * The template draws gray input boxes at known positions. The text coordinates
 * target the interior of those boxes.
 */
export const W9_COORDS: CoordinateMap = {
  // Line 1: Name box (y: 792-130 = 662, box starts at y=662, height 22)
  name:              { page: 0, x: 35,  y: 667, fontSize: 10, maxWidth: 540, align: 'left' },

  // Line 2: Business name box
  businessName:      { page: 0, x: 35,  y: 619, fontSize: 10, maxWidth: 540, align: 'left' },

  // Line 3: Tax classification - we draw the text label to the right of the checkboxes area
  taxClassification: { page: 0, x: 35,  y: 575, fontSize: 8,  maxWidth: 540, align: 'left' },

  // Line 4: Exemptions
  exemptPayeeCode:   { page: 0, x: 35,  y: 529, fontSize: 9, maxWidth: 250, align: 'left' },
  fatcaCode:         { page: 0, x: 310, y: 529, fontSize: 9, maxWidth: 250, align: 'left' },

  // Line 5: Address
  address:           { page: 0, x: 35,  y: 483, fontSize: 10, maxWidth: 540, align: 'left' },

  // Line 6: City, state, ZIP (we compose them into one line)
  cityStateZip:      { page: 0, x: 35,  y: 437, fontSize: 10, maxWidth: 540, align: 'left' },

  // Line 7: Account numbers
  accountNumbers:    { page: 0, x: 35,  y: 391, fontSize: 9, maxWidth: 540, align: 'left' },

  // Part I: SSN (drawn as formatted string near the SSN boxes)
  ssn:               { page: 0, x: 222, y: 329, fontSize: 10, maxWidth: 200, align: 'left' },

  // Part I: EIN
  ein:               { page: 0, x: 262, y: 281, fontSize: 10, maxWidth: 200, align: 'left' },

  // Certification: Signature
  signatureName:     { page: 0, x: 105, y: 185, fontSize: 10, maxWidth: 290, align: 'left' },

  // Certification: Date
  signatureDate:     { page: 0, x: 462, y: 185, fontSize: 10, maxWidth: 110, align: 'left' },
};

// Labels for tax classification display
const TAX_CLASSIFICATION_LABELS: Record<string, string> = {
  individual: 'Individual/sole proprietor or single-member LLC',
  c_corp: 'C Corporation',
  s_corp: 'S Corporation',
  partnership: 'Partnership',
  trust: 'Trust/estate',
  llc_c: 'LLC (C Corp)',
  llc_s: 'LLC (S Corp)',
  llc_p: 'LLC (Partnership)',
  other: 'Other',
};

/**
 * Fill a W-9 template PDF with user data and return the PDF bytes.
 */
export async function fillW9(data: FormData): Promise<Uint8Array> {
  const doc = await loadTemplate('/templates/w9_template.pdf');
  const font = await embedFont(doc);
  const page = doc.getPages()[0];

  // Name
  drawField(page, font, data.name ?? '', W9_COORDS.name);

  // Business name
  drawField(page, font, data.businessName ?? '', W9_COORDS.businessName);

  // Tax classification - draw a checkmark indicator
  const taxClass = data.taxClassification ?? '';
  const taxLabel = TAX_CLASSIFICATION_LABELS[taxClass] ?? taxClass;
  if (taxLabel) {
    drawField(page, font, `[X] ${taxLabel}`, W9_COORDS.taxClassification);
  }

  // Exemptions
  drawField(page, font, data.exemptPayeeCode ?? '', W9_COORDS.exemptPayeeCode);
  drawField(page, font, data.fatcaCode ?? '', W9_COORDS.fatcaCode);

  // Address
  drawField(page, font, data.address ?? '', W9_COORDS.address);

  // City, State, ZIP composed
  const city = data.city ?? '';
  const state = data.state ?? '';
  const zip = data.zip ?? '';
  const cityStateZip = [city, state].filter(Boolean).join(', ') + (zip ? ` ${zip}` : '');
  drawField(page, font, cityStateZip, W9_COORDS.cityStateZip);

  // Account numbers
  drawField(page, font, data.accountNumbers ?? '', W9_COORDS.accountNumbers);

  // TIN
  const tinType = data.tinType ?? 'ssn';
  const tinRaw = data.tin ?? '';
  if (tinType === 'ssn') {
    drawField(page, font, formatSsn(tinRaw), W9_COORDS.ssn);
  } else {
    drawField(page, font, formatEin(tinRaw), W9_COORDS.ein);
  }

  // Signature
  drawField(page, font, data.signatureName ?? '', W9_COORDS.signatureName);
  drawField(page, font, data.signatureDate ?? '', W9_COORDS.signatureDate);

  return doc.save();
}
