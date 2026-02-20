/**
 * Generate blank W-2 and W-9 template PDFs using pdf-lib.
 * These templates have the form labels/lines drawn on them so the
 * fill functions can overlay user data at the correct coordinates.
 *
 * Run: node generate-templates.mjs
 * Output: public/templates/w2_template.pdf, public/templates/w9_template.pdf
 */
import { PDFDocument, StandardFonts, rgb, PageSizes } from 'pdf-lib';
import fs from 'fs';

// ───── W-9 Template ─────
async function generateW9() {
  const doc = await PDFDocument.create();
  const page = doc.addPage(PageSizes.Letter); // 612 x 792
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const { width, height } = page.getSize();

  const gray = rgb(0.9, 0.9, 0.9);
  const black = rgb(0, 0, 0);
  const lightGray = rgb(0.7, 0.7, 0.7);

  // Title
  page.drawText('Form W-9', { x: 30, y: height - 40, size: 18, font: fontBold, color: black });
  page.drawText('Request for Taxpayer Identification Number and Certification', {
    x: 30, y: height - 58, size: 10, font, color: black
  });
  page.drawText('(Rev. October 2018)  Department of the Treasury — Internal Revenue Service', {
    x: 30, y: height - 72, size: 8, font, color: lightGray
  });

  // Horizontal line
  page.drawLine({ start: { x: 30, y: height - 80 }, end: { x: width - 30, y: height - 80 }, thickness: 1, color: black });

  // Section 1: Name
  page.drawText('1  Name (as shown on your income tax return)', { x: 30, y: height - 100, size: 9, font, color: black });
  page.drawRectangle({ x: 30, y: height - 130, width: width - 60, height: 22, borderColor: lightGray, borderWidth: 1, color: gray });

  // Section 2: Business name
  page.drawText('2  Business name/disregarded entity name, if different from above', { x: 30, y: height - 148, size: 9, font, color: black });
  page.drawRectangle({ x: 30, y: height - 178, width: width - 60, height: 22, borderColor: lightGray, borderWidth: 1, color: gray });

  // Section 3: Federal tax classification
  page.drawText('3  Federal tax classification (check only one):', { x: 30, y: height - 196, size: 9, font, color: black });
  const taxTypes = ['Individual/sole proprietor', 'C Corporation', 'S Corporation', 'Partnership', 'Trust/estate', 'LLC', 'Other'];
  let txX = 30;
  taxTypes.forEach((t, i) => {
    const labelX = txX;
    page.drawRectangle({ x: labelX, y: height - 220, width: 8, height: 8, borderColor: black, borderWidth: 0.5 });
    page.drawText(t, { x: labelX + 11, y: height - 219, size: 7, font, color: black });
    txX = labelX + 11 + font.widthOfTextAtSize(t, 7) + 10;
  });

  // Section 4: Exemptions
  page.drawText('4  Exemptions (codes apply only to certain entities):', { x: 30, y: height - 240, size: 9, font, color: black });
  page.drawRectangle({ x: 30, y: height - 268, width: (width - 60) / 2, height: 20, borderColor: lightGray, borderWidth: 1, color: gray });
  page.drawText('Exempt payee code (if any)', { x: 35, y: height - 265, size: 7, font, color: lightGray });
  page.drawRectangle({ x: 30 + (width - 60) / 2 + 10, y: height - 268, width: (width - 60) / 2 - 10, height: 20, borderColor: lightGray, borderWidth: 1, color: gray });
  page.drawText('Exemption from FATCA code (if any)', { x: 35 + (width - 60) / 2 + 10, y: height - 265, size: 7, font, color: lightGray });

  // Section 5: Address
  page.drawText('5  Address (number, street, and apt. or suite no.)', { x: 30, y: height - 286, size: 9, font, color: black });
  page.drawRectangle({ x: 30, y: height - 314, width: width - 60, height: 22, borderColor: lightGray, borderWidth: 1, color: gray });

  // Section 6: City, state, ZIP
  page.drawText('6  City, state, and ZIP code', { x: 30, y: height - 332, size: 9, font, color: black });
  page.drawRectangle({ x: 30, y: height - 360, width: width - 60, height: 22, borderColor: lightGray, borderWidth: 1, color: gray });

  // Section 7: Account numbers
  page.drawText('7  List account number(s) here (optional)', { x: 30, y: height - 378, size: 9, font, color: black });
  page.drawRectangle({ x: 30, y: height - 406, width: width - 60, height: 22, borderColor: lightGray, borderWidth: 1, color: gray });

  // Part I - TIN
  page.drawLine({ start: { x: 30, y: height - 420 }, end: { x: width - 30, y: height - 420 }, thickness: 1, color: black });
  page.drawText('Part I    Taxpayer Identification Number (TIN)', { x: 30, y: height - 438, size: 11, font: fontBold, color: black });

  page.drawText('Social security number (SSN):', { x: 30, y: height - 460, size: 9, font, color: black });
  // SSN boxes
  for (let i = 0; i < 9; i++) {
    page.drawRectangle({ x: 220 + i * 22, y: height - 468, width: 20, height: 18, borderColor: black, borderWidth: 0.5, color: gray });
  }
  page.drawText('—', { x: 220 + 3 * 22 - 5, y: height - 464, size: 12, font: fontBold, color: black });
  page.drawText('—', { x: 220 + 5 * 22 - 5, y: height - 464, size: 12, font: fontBold, color: black });

  page.drawText('or', { x: 200, y: height - 490, size: 9, font, color: black });

  page.drawText('Employer identification number (EIN):', { x: 30, y: height - 508, size: 9, font, color: black });
  for (let i = 0; i < 9; i++) {
    page.drawRectangle({ x: 260 + i * 22, y: height - 516, width: 20, height: 18, borderColor: black, borderWidth: 0.5, color: gray });
  }
  page.drawText('—', { x: 260 + 2 * 22 - 5, y: height - 512, size: 12, font: fontBold, color: black });

  // Part II - Certification
  page.drawLine({ start: { x: 30, y: height - 536 }, end: { x: width - 30, y: height - 536 }, thickness: 1, color: black });
  page.drawText('Part II    Certification', { x: 30, y: height - 554, size: 11, font: fontBold, color: black });

  const certText = 'Under penalties of perjury, I certify that the information provided on this form is correct.';
  page.drawText(certText, { x: 30, y: height - 574, size: 8, font, color: black });

  // Signature line
  page.drawText('Sign Here:', { x: 30, y: height - 610, size: 9, font: fontBold, color: black });
  page.drawLine({ start: { x: 100, y: height - 614 }, end: { x: 400, y: height - 614 }, thickness: 0.5, color: black });
  page.drawText('Signature', { x: 100, y: height - 626, size: 7, font, color: lightGray });

  page.drawText('Date:', { x: 420, y: height - 610, size: 9, font: fontBold, color: black });
  page.drawLine({ start: { x: 460, y: height - 614 }, end: { x: width - 30, y: height - 614 }, thickness: 0.5, color: black });

  const bytes = await doc.save();
  fs.writeFileSync('public/templates/w9_template.pdf', bytes);
  console.log('Generated public/templates/w9_template.pdf');
}

// ───── W-2 Template ─────
async function generateW2() {
  const doc = await PDFDocument.create();
  const page = doc.addPage(PageSizes.Letter);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const { width, height } = page.getSize();

  const black = rgb(0, 0, 0);
  const gray = rgb(0.92, 0.92, 0.92);
  const lightGray = rgb(0.7, 0.7, 0.7);

  // Title
  page.drawText('Form W-2   Wage and Tax Statement', { x: 30, y: height - 35, size: 14, font: fontBold, color: black });
  page.drawText('Department of the Treasury — Internal Revenue Service', { x: 30, y: height - 50, size: 8, font, color: lightGray });

  const topY = height - 70;
  const boxH = 50;
  const colLeft = 30;
  const colMid = width / 2 + 10;
  const colLeftW = width / 2 - 20;
  const colRightW = width / 2 - 40;

  // Helper to draw a labeled box
  function drawBox(x, y, w, h, label) {
    page.drawRectangle({ x, y: y - h, width: w, height: h, borderColor: black, borderWidth: 0.5, color: gray });
    page.drawText(label, { x: x + 3, y: y - 10, size: 6.5, font, color: black });
  }

  // Row 1: Tax year / EIN / SSN
  let y = topY;
  drawBox(colLeft, y, 80, boxH, 'a  Tax Year');
  drawBox(colLeft + 82, y, colLeftW - 82, boxH, 'b  Employer EIN');
  drawBox(colMid, y, colRightW, boxH, 'c  Employee SSN');

  // Row 2: Employer info
  y -= boxH + 2;
  drawBox(colLeft, y, colLeftW, boxH * 1.6, 'd  Employer name, address, ZIP');

  // Boxes 1-6 on right side
  const rightBoxH = (boxH * 1.6 + boxH + 4) / 3;
  let ry = topY;
  const halfRight = colRightW / 2;
  // Row: boxes 1 & 2
  drawBox(colMid, ry, halfRight, rightBoxH, '1  Wages, tips, other comp.');
  drawBox(colMid + halfRight + 2, ry, halfRight - 2, rightBoxH, '2  Federal income tax withheld');

  ry -= rightBoxH + 2;
  drawBox(colMid, ry, halfRight, rightBoxH, '3  Social security wages');
  drawBox(colMid + halfRight + 2, ry, halfRight - 2, rightBoxH, '4  Social security tax withheld');

  ry -= rightBoxH + 2;
  drawBox(colMid, ry, halfRight, rightBoxH, '5  Medicare wages and tips');
  drawBox(colMid + halfRight + 2, ry, halfRight - 2, rightBoxH, '6  Medicare tax withheld');

  // Row 3: Employee info
  y -= boxH * 1.6 + 2;
  drawBox(colLeft, y, colLeftW, boxH, 'e  Employee name');

  // Boxes 7 & 8
  ry -= rightBoxH + 2;
  drawBox(colMid, ry, halfRight, rightBoxH, '7  Social security tips');
  drawBox(colMid + halfRight + 2, ry, halfRight - 2, rightBoxH, '8  Allocated tips');

  // Row 4: Employee address
  y -= boxH + 2;
  drawBox(colLeft, y, colLeftW, boxH * 1.2, 'f  Employee address, ZIP');

  // Boxes 9 & 10
  ry -= rightBoxH + 2;
  drawBox(colMid, ry, halfRight, rightBoxH, '9  Verification code');
  drawBox(colMid + halfRight + 2, ry, halfRight - 2, rightBoxH, '10  Dependent care benefits');

  // Boxes 11, 12, 13, 14
  ry -= rightBoxH + 2;
  drawBox(colMid, ry, halfRight, rightBoxH, '11  Nonqualified plans');
  drawBox(colMid + halfRight + 2, ry, halfRight - 2, rightBoxH, '12a  See instructions');

  ry -= rightBoxH + 2;
  drawBox(colMid, ry, halfRight, rightBoxH, '13  Stat / Retire / 3rd party');
  drawBox(colMid + halfRight + 2, ry, halfRight - 2, rightBoxH, '12b');

  ry -= rightBoxH + 2;
  drawBox(colMid, ry, colRightW, rightBoxH, '14  Other');

  // State/local section
  y -= boxH * 1.2 + 2;
  const stateY = y;
  page.drawLine({ start: { x: 30, y: stateY }, end: { x: width - 30, y: stateY }, thickness: 1, color: black });

  const stateBoxH = 40;
  y = stateY;
  const sw = (width - 60) / 6;

  // Row: State boxes (15-20)
  drawBox(colLeft, y, sw, stateBoxH, '15  State / Employer state ID');
  drawBox(colLeft + sw + 2, y, sw, stateBoxH, '16  State wages, tips');
  drawBox(colLeft + 2 * (sw + 2), y, sw, stateBoxH, '17  State income tax');
  drawBox(colLeft + 3 * (sw + 2), y, sw, stateBoxH, '18  Local wages, tips');
  drawBox(colLeft + 4 * (sw + 2), y, sw, stateBoxH, '19  Local income tax');
  drawBox(colLeft + 5 * (sw + 2), y, sw - 10, stateBoxH, '20  Locality name');

  // Second row of state/local
  y -= stateBoxH + 2;
  drawBox(colLeft, y, sw, stateBoxH, '15  State / Employer state ID');
  drawBox(colLeft + sw + 2, y, sw, stateBoxH, '16  State wages, tips');
  drawBox(colLeft + 2 * (sw + 2), y, sw, stateBoxH, '17  State income tax');
  drawBox(colLeft + 3 * (sw + 2), y, sw, stateBoxH, '18  Local wages, tips');
  drawBox(colLeft + 4 * (sw + 2), y, sw, stateBoxH, '19  Local income tax');
  drawBox(colLeft + 5 * (sw + 2), y, sw - 10, stateBoxH, '20  Locality name');

  const bytes = await doc.save();
  fs.writeFileSync('public/templates/w2_template.pdf', bytes);
  console.log('Generated public/templates/w2_template.pdf');
}

await generateW9();
await generateW2();
console.log('Done.');
