import React from 'react';

interface ErrorSummaryProps {
  errors: Record<string, string>;
  warnings: Record<string, string>;
}

const ErrorSummary: React.FC<ErrorSummaryProps> = ({ errors, warnings }) => {
  const errorEntries = Object.entries(errors);
  const warningEntries = Object.entries(warnings);

  if (errorEntries.length === 0 && warningEntries.length === 0) return null;

  return (
    <div className="error-summary">
      {errorEntries.length > 0 && (
        <div className="error-summary-errors">
          <h4>Errors ({errorEntries.length})</h4>
          <ul>
            {errorEntries.map(([id, msg]) => (
              <li key={id}>
                <a href={`#field-${id}`} onClick={(e) => {
                  e.preventDefault();
                  document.getElementById(`field-${id}`)?.focus();
                }}>{msg}</a>
              </li>
            ))}
          </ul>
        </div>
      )}
      {warningEntries.length > 0 && (
        <div className="error-summary-warnings">
          <h4>Warnings ({warningEntries.length})</h4>
          <ul>
            {warningEntries.map(([id, msg]) => (
              <li key={id}>{msg}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default ErrorSummary;
