import React, { useEffect, useState, useRef, useCallback } from 'react';

interface PdfPreviewProps {
  pdfBytes: Uint8Array | null;
  debugMode: boolean;
  onDebugClick?: (x: number, y: number) => void;
}

/**
 * PdfPreview renders PDF bytes in an <iframe>.
 *
 * When debugMode is enabled, clicking on the iframe overlay shows
 * the approximate x,y PDF coordinates for calibration purposes.
 */
const PdfPreview: React.FC<PdfPreviewProps> = ({ pdfBytes, debugMode, onDebugClick }) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [debugCoord, setDebugCoord] = useState<{ x: number; y: number } | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (pdfBytes) {
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setBlobUrl(url);
      return () => URL.revokeObjectURL(url);
    } else {
      setBlobUrl(null);
    }
  }, [pdfBytes]);

  const handleOverlayClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!debugMode || !overlayRef.current) return;

    const rect = overlayRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Convert pixel position to PDF coordinates
    // PDF is US Letter: 612 x 792, origin bottom-left
    const pdfX = (clickX / rect.width) * 612;
    const pdfY = 792 - (clickY / rect.height) * 792;

    const rounded = { x: Math.round(pdfX), y: Math.round(pdfY) };
    setDebugCoord(rounded);
    onDebugClick?.(rounded.x, rounded.y);
  }, [debugMode, onDebugClick]);

  if (!blobUrl) {
    return (
      <div className="pdf-preview-empty">
        <p>Click "Refresh Preview" to generate a preview.</p>
      </div>
    );
  }

  return (
    <div className="pdf-preview-container">
      <iframe
        src={`${blobUrl}#toolbar=1`}
        title="PDF Preview"
        className="pdf-preview-iframe"
      />
      {debugMode && (
        <div
          ref={overlayRef}
          className="pdf-debug-overlay"
          onClick={handleOverlayClick}
        >
          <div className="debug-hint">Debug Mode: Click to get coordinates</div>
          {debugCoord && (
            <div className="debug-coord">
              x: {debugCoord.x}, y: {debugCoord.y}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PdfPreview;
