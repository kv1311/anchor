import React from 'react';
import { Attachment } from '../types';
import { X, Download, FileText, ExternalLink } from 'lucide-react';
import { resolveAssetUrl } from '../services/api';

interface DocumentPreviewModalProps {
  attachment: Attachment | null;
  onClose: () => void;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({ attachment, onClose }) => {
  if (!attachment) return null;

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const isPdf = attachment.mimeType === 'application/pdf' || attachment.originalFilename.endsWith('.pdf');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in zoom-in-95 duration-75 ease-out">
      <div className="anchor-card w-full max-w-3xl h-[85vh] bg-[var(--surface-paper)] p-6 shadow-2xl relative flex flex-col justify-between my-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[var(--border-paper)]">
          <div className="flex items-center gap-3 min-w-0 pr-4">
            <div className="w-10 h-10 rounded-none bg-[var(--surface-secondary)] border border-[var(--border-paper)] flex items-center justify-center font-mono text-xs font-bold uppercase text-[var(--accent-olive)] shrink-0">
              {attachment.originalFilename.split('.').pop() || 'DOC'}
            </div>
            <div className="min-w-0">
              <h3 className="font-mono text-lg font-bold text-[var(--text-primary)] truncate" title={attachment.originalFilename}>
                {attachment.originalFilename}
              </h3>
              <p className="font-mono text-xs text-[var(--text-secondary)]">
                Size: {formatFileSize(attachment.size)} • Type: {attachment.mimeType}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={resolveAssetUrl(attachment.url)}
              download={attachment.originalFilename}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 bg-[var(--accent-olive)] hover:bg-[var(--accent-olive-hover)] text-[#111316] font-mono font-bold uppercase rounded-none flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>Download</span>
            </a>

            <button
              onClick={onClose}
              className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-none hover:bg-[var(--surface-secondary)]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Viewer iframe or info box */}
        <div className="flex-1 my-4 bg-[var(--surface-secondary)] border border-[var(--border-paper)] rounded-none overflow-hidden relative flex items-center justify-center">
          {isPdf ? (
            <iframe
              src={resolveAssetUrl(attachment.url)}
              title={attachment.originalFilename}
              className="w-full h-full border-none"
            />
          ) : (
            <div className="p-8 text-center max-w-md">
              <FileText className="w-16 h-16 text-[var(--accent-olive)] mx-auto mb-3 stroke-1" />
              <h4 className="font-mono text-lg font-bold text-[var(--text-primary)] mb-1">
                Document Preview
              </h4>
              <p className="font-sans text-xs text-[var(--text-secondary)] mb-4">
                This document ({attachment.originalFilename}) can be downloaded or opened directly in your browser.
              </p>
              <a
                href={resolveAssetUrl(attachment.url)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--surface-paper)] border border-[var(--border-paper)] hover:border-[var(--accent-olive)] rounded-none text-xs font-sans font-medium text-[var(--text-primary)]"
              >
                <span>Open File in New Tab</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-[var(--border-paper)] flex items-center justify-between text-xs font-mono text-[var(--text-secondary)]">
          <span>Path: {attachment.filename}</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-[var(--surface-secondary)] border border-[var(--border-paper)] rounded text-xs font-sans text-[var(--text-primary)]"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
