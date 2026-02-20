import React from 'react';
import type { FieldDefinition } from '../forms/types';

interface FieldProps {
  field: FieldDefinition;
  value: string;
  error?: string;
  warning?: string;
  onChange: (id: string, value: string) => void;
}

/**
 * Masks an SSN/EIN for display: shows last 4 digits.
 * While editing (focused), the full value is shown.
 */
function maskTinDisplay(val: string): string {
  const digits = val.replace(/\D/g, '');
  if (digits.length < 5) return val;
  return '***-**-' + digits.slice(-4);
}

const Field: React.FC<FieldProps> = ({ field, value, error, warning, onChange }) => {
  const [focused, setFocused] = React.useState(false);
  const inputId = `field-${field.id}`;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    let val = e.target.value;
    // For currency: strip non-numeric except digits, period, minus
    if (field.type === 'currency') {
      val = val.replace(/[^0-9.\-]/g, '');
    }
    onChange(field.id, val);
  };

  const handleCheckbox = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(field.id, e.target.checked ? 'true' : '');
  };

  const isTinField = field.id === 'tin' || field.id === 'employeeSsn' || field.id === 'employerEin';
  const displayValue = isTinField && !focused && value ? maskTinDisplay(value) : value;

  return (
    <div className={`field ${error ? 'field-error' : ''} ${warning ? 'field-warning' : ''}`}>
      {field.type === 'checkbox' ? (
        <label className="checkbox-label" htmlFor={inputId}>
          <input
            id={inputId}
            type="checkbox"
            checked={value === 'true'}
            onChange={handleCheckbox}
          />
          <span>{field.label}</span>
          {field.required && <span className="required-star">*</span>}
        </label>
      ) : (
        <>
          <label htmlFor={inputId}>
            {field.label}
            {field.required && <span className="required-star">*</span>}
          </label>

          {field.type === 'select' ? (
            <select id={inputId} value={value} onChange={handleChange}>
              {field.options?.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          ) : field.type === 'radio' ? (
            <div className="radio-group">
              {field.options?.map(opt => (
                <label key={opt.value} className="radio-label">
                  <input
                    type="radio"
                    name={field.id}
                    value={opt.value}
                    checked={value === opt.value}
                    onChange={() => onChange(field.id, opt.value)}
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          ) : (
            <input
              id={inputId}
              type={field.type === 'date' ? 'date' : 'text'}
              value={displayValue}
              onChange={handleChange}
              placeholder={field.placeholder}
              maxLength={field.maxLength}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              inputMode={field.type === 'currency' ? 'decimal' : undefined}
            />
          )}
        </>
      )}

      {field.helpText && <small className="help-text">{field.helpText}</small>}
      {error && <div className="error-message">{error}</div>}
      {warning && <div className="warning-message">{warning}</div>}
    </div>
  );
};

export default Field;
