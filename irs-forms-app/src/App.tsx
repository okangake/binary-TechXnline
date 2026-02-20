import React, { useState, useCallback, useRef } from 'react';
import Tabs from './components/Tabs';
import Field from './components/Field';
import ErrorSummary from './components/ErrorSummary';
import PdfPreview from './components/PdfPreview';
import { w9Fields, validateW9, getW9Defaults } from './forms/w9Schema';
import { w2Fields, validateW2, getW2Defaults } from './forms/w2Schema';
import { fillW9 } from './pdf/fillW9';
import { fillW2 } from './pdf/fillW2';
import type { FieldDefinition, FormData, ValidationResult } from './forms/types';
import './App.css';

const TAB_NAMES = ['W-9', 'W-2'];

function groupFields(fields: FieldDefinition[]): Record<string, FieldDefinition[]> {
  const groups: Record<string, FieldDefinition[]> = {};
  for (const f of fields) {
    if (!groups[f.group]) groups[f.group] = [];
    groups[f.group].push(f);
  }
  return groups;
}

function App() {
  const [activeTab, setActiveTab] = useState(0);

  // Form data
  const [w9Data, setW9Data] = useState<FormData>(getW9Defaults);
  const [w2Data, setW2Data] = useState<FormData>(getW2Defaults);

  // Validation state
  const [w9Validation, setW9Validation] = useState<ValidationResult>({ errors: {}, warnings: {} });
  const [w2Validation, setW2Validation] = useState<ValidationResult>({ errors: {}, warnings: {} });

  // PDF preview
  const [w9Pdf, setW9Pdf] = useState<Uint8Array | null>(null);
  const [w2Pdf, setW2Pdf] = useState<Uint8Array | null>(null);

  // Debug mode
  const [debugMode, setDebugMode] = useState(false);

  // Loading state
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  // Track if form has been submitted (show errors only after first attempt)
  const [w9Touched, setW9Touched] = useState(false);
  const [w2Touched, setW2Touched] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Field change handlers ──
  const handleW9Change = useCallback((id: string, value: string) => {
    setW9Data(prev => {
      const next = { ...prev, [id]: value };
      if (w9Touched) setW9Validation(validateW9(next));
      return next;
    });
  }, [w9Touched]);

  const handleW2Change = useCallback((id: string, value: string) => {
    setW2Data(prev => {
      const next = { ...prev, [id]: value };
      if (w2Touched) setW2Validation(validateW2(next));
      return next;
    });
  }, [w2Touched]);

  // ── Preview ──
  const handlePreview = useCallback(async () => {
    setLoading(true);
    setStatusMessage('');
    try {
      if (activeTab === 0) {
        const result = validateW9(w9Data);
        setW9Validation(result);
        setW9Touched(true);
        const bytes = await fillW9(w9Data);
        setW9Pdf(bytes);
      } else {
        const result = validateW2(w2Data);
        setW2Validation(result);
        setW2Touched(true);
        const bytes = await fillW2(w2Data);
        setW2Pdf(bytes);
      }
    } catch (err) {
      setStatusMessage(`Preview error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setLoading(false);
    }
  }, [activeTab, w9Data, w2Data]);

  // ── Download ──
  const handleDownload = useCallback(async () => {
    setLoading(true);
    setStatusMessage('');
    try {
      if (activeTab === 0) {
        const result = validateW9(w9Data);
        setW9Validation(result);
        setW9Touched(true);
        if (Object.keys(result.errors).length > 0) {
          setStatusMessage('Please fix all errors before downloading.');
          setLoading(false);
          return;
        }
        const bytes = await fillW9(w9Data);
        const name = (w9Data.name || 'W9').replace(/\s+/g, '_');
        const date = new Date().toISOString().slice(0, 10);
        downloadBlob(bytes, `W9_${name}_${date}.pdf`);
      } else {
        const result = validateW2(w2Data);
        setW2Validation(result);
        setW2Touched(true);
        if (Object.keys(result.errors).length > 0) {
          setStatusMessage('Please fix all errors before downloading.');
          setLoading(false);
          return;
        }
        const bytes = await fillW2(w2Data);
        const empName = [w2Data.employeeFirstName, w2Data.employeeLastName].filter(Boolean).join('_') || 'W2';
        const year = w2Data.taxYear || 'unknown';
        downloadBlob(bytes, `W2_${empName}_${year}.pdf`);
      }
    } catch (err) {
      setStatusMessage(`Download error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setLoading(false);
    }
  }, [activeTab, w9Data, w2Data]);

  // ── Reset ──
  const handleReset = useCallback(() => {
    if (activeTab === 0) {
      setW9Data(getW9Defaults());
      setW9Validation({ errors: {}, warnings: {} });
      setW9Pdf(null);
      setW9Touched(false);
    } else {
      setW2Data(getW2Defaults());
      setW2Validation({ errors: {}, warnings: {} });
      setW2Pdf(null);
      setW2Touched(false);
    }
    setStatusMessage('');
  }, [activeTab]);

  // ── Export / Import JSON ──
  const handleExportJson = useCallback(() => {
    const payload = { w9: w9Data, w2: w2Data };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'irs-forms-data.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [w9Data, w2Data]);

  const handleImportJson = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileSelected = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string);
        if (parsed.w9) setW9Data(prev => ({ ...prev, ...parsed.w9 }));
        if (parsed.w2) setW2Data(prev => ({ ...prev, ...parsed.w2 }));
        setStatusMessage('Data imported successfully.');
      } catch {
        setStatusMessage('Invalid JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }, []);

  // ── Coordinate debug click ──
  const handleDebugClick = useCallback((x: number, y: number) => {
    setStatusMessage(`PDF coordinates: x=${x}, y=${y}`);
  }, []);

  // ── Current form state ──
  const isW9 = activeTab === 0;
  const currentFields = isW9 ? w9Fields : w2Fields;
  const currentData = isW9 ? w9Data : w2Data;
  const currentValidation = isW9 ? w9Validation : w2Validation;
  const currentPdf = isW9 ? w9Pdf : w2Pdf;
  const currentOnChange = isW9 ? handleW9Change : handleW2Change;
  const currentTouched = isW9 ? w9Touched : w2Touched;

  const groups = groupFields(currentFields);

  return (
    <div className="app">
      <header className="app-header">
        <h1>IRS Forms PDF Generator</h1>
        <p className="subtitle">Fill in your information and download completed PDF forms. No data is sent to any server.</p>
      </header>

      <Tabs tabs={TAB_NAMES} activeTab={activeTab} onTabChange={setActiveTab} />

      <div className="app-body">
        <div className="form-panel">
          {/* Toolbar */}
          <div className="toolbar">
            <button type="button" onClick={handlePreview} disabled={loading} className="btn btn-primary">
              {loading ? 'Generating...' : 'Refresh Preview'}
            </button>
            <button type="button" onClick={handleDownload} disabled={loading} className="btn btn-success">
              Download {isW9 ? 'W-9' : 'W-2'} PDF
            </button>
            <button type="button" onClick={handleReset} className="btn btn-secondary">Reset</button>
            <span className="toolbar-divider" />
            <button type="button" onClick={handleExportJson} className="btn btn-outline">Export JSON</button>
            <button type="button" onClick={handleImportJson} className="btn btn-outline">Import JSON</button>
            <input ref={fileInputRef} type="file" accept=".json" onChange={handleFileSelected} style={{ display: 'none' }} />
            <span className="toolbar-divider" />
            <label className="debug-toggle">
              <input type="checkbox" checked={debugMode} onChange={e => setDebugMode(e.target.checked)} />
              Debug Coords
            </label>
          </div>

          {/* Status / Error summary */}
          {statusMessage && <div className="status-message">{statusMessage}</div>}
          {currentTouched && <ErrorSummary errors={currentValidation.errors} warnings={currentValidation.warnings} />}

          {/* Form fields grouped by section */}
          <form onSubmit={e => e.preventDefault()}>
            {Object.entries(groups).map(([groupName, fields]) => (
              <fieldset key={groupName} className="form-group">
                <legend>{groupName}</legend>
                <div className="form-group-fields">
                  {fields.map(field => (
                    <Field
                      key={field.id}
                      field={field}
                      value={currentData[field.id] ?? ''}
                      error={currentTouched ? currentValidation.errors[field.id] : undefined}
                      warning={currentTouched ? currentValidation.warnings[field.id] : undefined}
                      onChange={currentOnChange}
                    />
                  ))}
                </div>
              </fieldset>
            ))}
          </form>
        </div>

        <div className="preview-panel">
          <h3>PDF Preview</h3>
          <PdfPreview
            pdfBytes={currentPdf}
            debugMode={debugMode}
            onDebugClick={handleDebugClick}
          />
        </div>
      </div>

      <footer className="app-footer">
        <p>This tool generates PDFs locally in your browser. No data is transmitted or stored. Not for official IRS e-filing.</p>
      </footer>
    </div>
  );
}

/** Trigger a browser download */
function downloadBlob(bytes: Uint8Array, filename: string) {
  const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default App;
