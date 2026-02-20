/** Shared types for form schemas and validation */

export type FieldType = 'text' | 'select' | 'currency' | 'checkbox' | 'date' | 'radio' | 'ssn' | 'ein';

export interface SelectOption {
  value: string;
  label: string;
}

export interface FieldDefinition {
  id: string;
  label: string;
  type: FieldType;
  required: boolean;
  placeholder?: string;
  helpText?: string;
  group: string;
  options?: SelectOption[];       // for select/radio
  maxLength?: number;
  defaultValue?: string;
}

export interface ValidationResult {
  errors: Record<string, string>;
  warnings: Record<string, string>;
}

export type FormData = Record<string, string>;
