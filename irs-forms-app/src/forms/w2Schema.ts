import type { FieldDefinition, FormData, ValidationResult } from './types';

const currentYear = new Date().getFullYear();
const yearOptions = Array.from({ length: 5 }, (_, i) => {
  const y = String(currentYear - i);
  return { value: y, label: y };
});

export const w2Fields: FieldDefinition[] = [
  // Tax Year
  { id: 'taxYear', label: 'Tax Year', type: 'select', required: true, group: 'General', options: [{ value: '', label: '— Select —' }, ...yearOptions] },

  // Employer section
  { id: 'employerEin', label: 'Employer EIN', type: 'text', required: true, placeholder: '12-3456789', group: 'Employer Information', helpText: '9 digits. Hyphens optional.', maxLength: 11 },
  { id: 'employerName', label: 'Employer name', type: 'text', required: true, placeholder: 'Acme Corp', group: 'Employer Information', maxLength: 60 },
  { id: 'employerAddress', label: 'Employer street address', type: 'text', required: true, placeholder: '100 Industrial Blvd', group: 'Employer Information', maxLength: 60 },
  { id: 'employerCity', label: 'City', type: 'text', required: true, placeholder: 'Chicago', group: 'Employer Information', maxLength: 40 },
  {
    id: 'employerState', label: 'State', type: 'select', required: true, group: 'Employer Information',
    options: [
      { value: '', label: '— Select —' },
      ...['AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD',
        'MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC',
        'SD','TN','TX','UT','VT','VA','WA','WV','WI','WY','DC','PR','VI','GU','AS','MP'].map(s => ({ value: s, label: s })),
    ],
  },
  { id: 'employerZip', label: 'ZIP code', type: 'text', required: true, placeholder: '60601', group: 'Employer Information', maxLength: 10 },

  // Employee section
  { id: 'employeeSsn', label: 'Employee SSN', type: 'text', required: true, placeholder: '123-45-6789', group: 'Employee Information', helpText: '9 digits. Hyphens optional.', maxLength: 11 },
  { id: 'employeeFirstName', label: 'Employee first name', type: 'text', required: true, placeholder: 'Jane', group: 'Employee Information', maxLength: 30 },
  { id: 'employeeMiddleInit', label: 'Middle initial', type: 'text', required: false, placeholder: 'M', group: 'Employee Information', maxLength: 1 },
  { id: 'employeeLastName', label: 'Employee last name', type: 'text', required: true, placeholder: 'Doe', group: 'Employee Information', maxLength: 30 },
  { id: 'employeeSuffix', label: 'Suffix', type: 'text', required: false, placeholder: 'Jr.', group: 'Employee Information', maxLength: 4 },
  { id: 'employeeAddress', label: 'Employee street address', type: 'text', required: true, placeholder: '456 Oak Ave', group: 'Employee Information', maxLength: 60 },
  { id: 'employeeCity', label: 'City', type: 'text', required: true, placeholder: 'Chicago', group: 'Employee Information', maxLength: 40 },
  {
    id: 'employeeState', label: 'State', type: 'select', required: true, group: 'Employee Information',
    options: [
      { value: '', label: '— Select —' },
      ...['AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD',
        'MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC',
        'SD','TN','TX','UT','VT','VA','WA','WV','WI','WY','DC','PR','VI','GU','AS','MP'].map(s => ({ value: s, label: s })),
    ],
  },
  { id: 'employeeZip', label: 'ZIP code', type: 'text', required: true, placeholder: '60602', group: 'Employee Information', maxLength: 10 },

  // Wage/tax boxes
  { id: 'box1', label: 'Box 1 — Wages, tips, other compensation', type: 'currency', required: true, placeholder: '50000.00', group: 'Wages & Tax' },
  { id: 'box2', label: 'Box 2 — Federal income tax withheld', type: 'currency', required: true, placeholder: '7500.00', group: 'Wages & Tax' },
  { id: 'box3', label: 'Box 3 — Social Security wages', type: 'currency', required: true, placeholder: '50000.00', group: 'Wages & Tax' },
  { id: 'box4', label: 'Box 4 — Social Security tax withheld', type: 'currency', required: true, placeholder: '3100.00', group: 'Wages & Tax' },
  { id: 'box5', label: 'Box 5 — Medicare wages and tips', type: 'currency', required: true, placeholder: '50000.00', group: 'Wages & Tax' },
  { id: 'box6', label: 'Box 6 — Medicare tax withheld', type: 'currency', required: true, placeholder: '725.00', group: 'Wages & Tax' },

  // Optional boxes
  { id: 'box7', label: 'Box 7 — Social Security tips', type: 'currency', required: false, placeholder: '0.00', group: 'Additional Boxes' },
  { id: 'box8', label: 'Box 8 — Allocated tips', type: 'currency', required: false, placeholder: '0.00', group: 'Additional Boxes' },
  { id: 'box10', label: 'Box 10 — Dependent care benefits', type: 'currency', required: false, placeholder: '0.00', group: 'Additional Boxes' },
  { id: 'box11', label: 'Box 11 — Nonqualified plans', type: 'currency', required: false, placeholder: '0.00', group: 'Additional Boxes' },

  // State/Local (optional)
  { id: 'box15State', label: 'Box 15 — State', type: 'text', required: false, placeholder: 'IL', group: 'State & Local', maxLength: 2 },
  { id: 'box15StateId', label: 'Box 15 — Employer state ID number', type: 'text', required: false, placeholder: '', group: 'State & Local', maxLength: 20 },
  { id: 'box16', label: 'Box 16 — State wages, tips, etc.', type: 'currency', required: false, placeholder: '0.00', group: 'State & Local' },
  { id: 'box17', label: 'Box 17 — State income tax', type: 'currency', required: false, placeholder: '0.00', group: 'State & Local' },
  { id: 'box18', label: 'Box 18 — Local wages, tips, etc.', type: 'currency', required: false, placeholder: '0.00', group: 'State & Local' },
  { id: 'box19', label: 'Box 19 — Local income tax', type: 'currency', required: false, placeholder: '0.00', group: 'State & Local' },
  { id: 'box20', label: 'Box 20 — Locality name', type: 'text', required: false, placeholder: '', group: 'State & Local', maxLength: 20 },
];

function normalizeDigits(raw: string): string {
  return raw.replace(/\D/g, '');
}

function parseCurrency(val: string): number | null {
  const v = val.replace(/[^0-9.\-]/g, '');
  if (v === '' || v === '-') return null;
  const n = parseFloat(v);
  return isNaN(n) ? null : n;
}

export function validateW2(data: FormData): ValidationResult {
  const errors: Record<string, string> = {};
  const warnings: Record<string, string> = {};

  // Required fields
  for (const field of w2Fields) {
    if (field.required) {
      const val = (data[field.id] ?? '').trim();
      if (!val) {
        errors[field.id] = `${field.label} is required.`;
      }
    }
  }

  // EIN validation
  const ein = normalizeDigits(data.employerEin ?? '');
  if ((data.employerEin ?? '').trim() && ein.length !== 9) {
    errors.employerEin = 'EIN must be exactly 9 digits.';
  }

  // SSN validation
  const ssn = normalizeDigits(data.employeeSsn ?? '');
  if ((data.employeeSsn ?? '').trim() && ssn.length !== 9) {
    errors.employeeSsn = 'SSN must be exactly 9 digits.';
  }

  // ZIP validations
  for (const key of ['employerZip', 'employeeZip'] as const) {
    const zip = (data[key] ?? '').trim();
    if (zip && !/^\d{5}(-\d{4})?$/.test(zip)) {
      errors[key] = 'ZIP code must be 5 digits (or 5+4 format).';
    }
  }

  // Currency field validations
  for (const field of w2Fields) {
    if (field.type === 'currency') {
      const raw = (data[field.id] ?? '').trim();
      if (raw) {
        const n = parseCurrency(raw);
        if (n === null) {
          errors[field.id] = 'Must be a valid number.';
        } else if (n < 0) {
          errors[field.id] = 'Value cannot be negative.';
        } else {
          // Max 2 decimal places
          const parts = raw.split('.');
          if (parts.length === 2 && parts[1].length > 2) {
            errors[field.id] = 'Maximum 2 decimal places allowed.';
          }
        }
      }
    }
  }

  // Consistency warnings
  const box3 = parseCurrency(data.box3 ?? '');
  const box4 = parseCurrency(data.box4 ?? '');
  const box5 = parseCurrency(data.box5 ?? '');
  const box6 = parseCurrency(data.box6 ?? '');

  if (box3 !== null && box4 !== null && box3 > 0) {
    const expected = box3 * 0.062;
    const deviation = Math.abs(box4 - expected);
    if (deviation > expected * 0.1 + 1) { // 10% tolerance + $1
      warnings.box4 = `Box 4 ($${box4.toFixed(2)}) differs from the expected ~6.2% of Box 3 ($${expected.toFixed(2)}).`;
    }
  }

  if (box5 !== null && box6 !== null && box5 > 0) {
    const expected = box5 * 0.0145;
    const deviation = Math.abs(box6 - expected);
    if (deviation > expected * 0.1 + 1) {
      warnings.box6 = `Box 6 ($${box6.toFixed(2)}) differs from the expected ~1.45% of Box 5 ($${expected.toFixed(2)}).`;
    }
  }

  return { errors, warnings };
}

export function getW2Defaults(): FormData {
  const defaults: FormData = {};
  for (const field of w2Fields) {
    defaults[field.id] = field.defaultValue ?? '';
  }
  defaults.taxYear = String(currentYear);
  return defaults;
}
