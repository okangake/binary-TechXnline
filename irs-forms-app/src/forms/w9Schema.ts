import type { FieldDefinition, FormData, ValidationResult } from './types';

export const w9Fields: FieldDefinition[] = [
  // Section: Identity
  { id: 'name', label: 'Name (as shown on your income tax return)', type: 'text', required: true, placeholder: 'Jane M. Doe', group: 'Identity', maxLength: 60 },
  { id: 'businessName', label: 'Business name / disregarded entity name', type: 'text', required: false, placeholder: 'Optional', group: 'Identity', maxLength: 60 },

  // Section: Tax Classification
  {
    id: 'taxClassification', label: 'Federal tax classification', type: 'select', required: true, group: 'Tax Classification',
    options: [
      { value: '', label: '— Select —' },
      { value: 'individual', label: 'Individual/sole proprietor or single-member LLC' },
      { value: 'c_corp', label: 'C Corporation' },
      { value: 's_corp', label: 'S Corporation' },
      { value: 'partnership', label: 'Partnership' },
      { value: 'trust', label: 'Trust/estate' },
      { value: 'llc_c', label: 'LLC taxed as C Corporation' },
      { value: 'llc_s', label: 'LLC taxed as S Corporation' },
      { value: 'llc_p', label: 'LLC taxed as Partnership' },
      { value: 'other', label: 'Other' },
    ],
  },

  // Section: Exemptions
  { id: 'exemptPayeeCode', label: 'Exempt payee code (if any)', type: 'text', required: false, group: 'Exemptions', maxLength: 10 },
  { id: 'fatcaCode', label: 'Exemption from FATCA reporting code (if any)', type: 'text', required: false, group: 'Exemptions', maxLength: 10 },

  // Section: Address
  { id: 'address', label: 'Address (number, street, apt/suite)', type: 'text', required: true, placeholder: '123 Main St, Apt 4B', group: 'Address', maxLength: 80 },
  { id: 'city', label: 'City', type: 'text', required: true, placeholder: 'Springfield', group: 'Address', maxLength: 40 },
  {
    id: 'state', label: 'State', type: 'select', required: true, group: 'Address',
    options: [
      { value: '', label: '— Select —' },
      ...['AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD',
        'MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC',
        'SD','TN','TX','UT','VT','VA','WA','WV','WI','WY','DC','PR','VI','GU','AS','MP'].map(s => ({ value: s, label: s })),
    ],
  },
  { id: 'zip', label: 'ZIP code', type: 'text', required: true, placeholder: '62704', group: 'Address', maxLength: 10 },

  // Section: TIN
  {
    id: 'tinType', label: 'TIN type', type: 'radio', required: true, group: 'Taxpayer Identification Number (TIN)',
    options: [
      { value: 'ssn', label: 'Social Security Number (SSN)' },
      { value: 'ein', label: 'Employer Identification Number (EIN)' },
    ],
  },
  { id: 'tin', label: 'TIN', type: 'text', required: true, placeholder: '123-45-6789 or 12-3456789', group: 'Taxpayer Identification Number (TIN)', helpText: 'Enter 9 digits. Hyphens are optional.', maxLength: 11 },

  // Section: Account numbers (optional)
  { id: 'accountNumbers', label: 'Account number(s)', type: 'text', required: false, group: 'Account Numbers', maxLength: 40 },

  // Section: Certification
  { id: 'certify', label: 'I certify, under penalties of perjury, that the information on this form is correct.', type: 'checkbox', required: true, group: 'Certification' },
  { id: 'signatureName', label: 'Signature (typed full name)', type: 'text', required: true, placeholder: 'Jane M. Doe', group: 'Certification', maxLength: 50 },
  { id: 'signatureDate', label: 'Date', type: 'date', required: true, group: 'Certification', defaultValue: new Date().toISOString().slice(0, 10) },
];

/** Normalize a TIN string: strip non-digits */
function normalizeTin(raw: string): string {
  return raw.replace(/\D/g, '');
}

/** Validate W-9 form data */
export function validateW9(data: FormData): ValidationResult {
  const errors: Record<string, string> = {};
  const warnings: Record<string, string> = {};

  // Required fields
  for (const field of w9Fields) {
    if (field.required) {
      const val = (data[field.id] ?? '').trim();
      if (field.type === 'checkbox') {
        if (val !== 'true') errors[field.id] = `${field.label} is required.`;
      } else if (!val) {
        errors[field.id] = `${field.label} is required.`;
      }
    }
  }

  // TIN validation
  const tinRaw = data.tin ?? '';
  const tinDigits = normalizeTin(tinRaw);
  if (tinRaw.trim() && tinDigits.length !== 9) {
    errors.tin = 'TIN must be exactly 9 digits.';
  }

  // ZIP validation
  const zip = (data.zip ?? '').trim();
  if (zip && !/^\d{5}(-\d{4})?$/.test(zip)) {
    errors.zip = 'ZIP code must be 5 digits (or 5+4 format).';
  }

  // Name matching signature
  if (data.name && data.signatureName && data.name.trim().toLowerCase() !== data.signatureName.trim().toLowerCase()) {
    warnings.signatureName = 'Signature name does not match the name field.';
  }

  return { errors, warnings };
}

export function getW9Defaults(): FormData {
  const defaults: FormData = {};
  for (const field of w9Fields) {
    defaults[field.id] = field.defaultValue ?? '';
  }
  return defaults;
}
