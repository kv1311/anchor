import React, { useState } from 'react';
import { Item, LabelledValue, Attachment } from '../types';
import { resolveAssetUrl } from '../services/api';
import { 
  Calendar, 
  Clock, 
  Tag, 
  Eye, 
  EyeOff, 
  ExternalLink, 
  FileText, 
  Download, 
  Eye as ViewIcon, 
  Edit3, 
  Trash2, 
  Bell, 
  Paperclip,
  Check,
  X
} from 'lucide-react';

interface ItemCardProps {
  item: Item;
  recordName?: string;
  onEdit?: (item: Item) => void;
  onDelete?: (itemId: string) => void;
  onOpenImage?: (attachment: Attachment) => void;
  onOpenDocument?: (attachment: Attachment) => void;
  onNavigateToRecord?: (recordId: string) => void;
}

export const ItemCard: React.FC<ItemCardProps> = ({
  item,
  recordName,
  onEdit,
  onDelete,
  onOpenImage,
  onOpenDocument,
  onNavigateToRecord,
}) => {
  // Store visible masked values state per label ID
  const [revealedMasks, setRevealedMasks] = useState<Record<string, boolean>>({});

  const toggleMask = (lvId: string) => {
    setRevealedMasks(prev => ({ ...prev, [lvId]: !prev[lvId] }));
  };

  const formattedDateTime = (() => {
    try {
      const dt = new Date(item.occurrenceDate);
      return dt.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return item.occurrenceDate;
    }
  })();

  const imageAttachments = item.attachments.filter(a => a.isImage);
  const docAttachments = item.attachments.filter(a => !a.isImage);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const renderValue = (lv: LabelledValue) => {
    switch (lv.valueType) {
      case 'Masked text': {
        const isRevealed = revealedMasks[lv.id];
        return (
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-medium text-[var(--text-primary)] bg-[var(--surface-secondary)] px-2 py-0.5 rounded border border-[var(--border-paper)]">
              {isRevealed ? lv.value : '••••••••••••'}
            </span>
            <button
              type="button"
              onClick={() => toggleMask(lv.id)}
              className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              title={isRevealed ? 'Hide sensitive value' : 'Show sensitive value'}
            >
              {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
        );
      }
      case 'Currency': {
        const numVal = parseFloat(lv.value);
        const formatted = !isNaN(numVal) 
          ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(numVal)
          : `₹${lv.value}`;
        return (
          <span className="font-mono text-xs font-semibold text-[var(--text-primary)] bg-[var(--surface-secondary)] px-2 py-0.5 rounded border border-[var(--border-paper)]">
            {formatted}
          </span>
        );
      }
      case 'URL': {
        const url = lv.value.startsWith('http') ? lv.value : `https://${lv.value}`;
        return (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-sans text-xs text-[var(--accent-olive)] hover:underline font-medium inline-flex items-center gap-1"
          >
            <span>{lv.value}</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        );
      }
      case 'Boolean': {
        const isTrue = lv.value.toLowerCase() === 'true' || lv.value === '1' || lv.value.toLowerCase() === 'yes';
        return (
          <span className={`inline-flex items-center gap-1 font-mono text-xs px-2 py-0.5 rounded border ${
            isTrue 
              ? 'bg-[#587157]/15 border-[#587157] text-[#587157]' 
              : 'bg-[var(--danger-rust)]/15 border-[var(--danger-rust)] text-[var(--danger-rust)]'
          }`}>
            {isTrue ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
            <span>{isTrue ? 'Yes' : 'No'}</span>
          </span>
        );
      }
      case 'Date':
      case 'Date and time':
      case 'Number':
        return (
          <span className="font-mono text-xs text-[var(--text-primary)]">
            {lv.value}
          </span>
        );
      default:
        return (
          <span className="font-sans text-xs text-[var(--text-primary)]">
            {lv.value}
          </span>
        );
    }
  };

  return (
    <div className="anchor-card p-5 hover:border-[var(--accent-olive)]/70 transition-all relative">
      {/* Top Bar: Date/Time + Record Context link + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2 border-b border-[var(--border-paper)]/60">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 font-mono text-xs text-[var(--text-secondary)]">
            <Clock className="w-3.5 h-3.5 text-[var(--accent-olive)]" />
            <span>{formattedDateTime}</span>
          </div>

          {recordName && (
            <button
              onClick={() => onNavigateToRecord && onNavigateToRecord(item.recordId)}
              className="font-mono text-[11px] px-2 py-0.5 rounded bg-[var(--surface-secondary)] border border-[var(--border-paper)] text-[var(--accent-olive)] hover:underline font-medium"
            >
              Record: {recordName}
            </button>
          )}
        </div>

        <div className="flex items-center gap-1">
          {item.reminderDate && (
            <div 
              className="flex items-center gap-1 font-mono text-[11px] px-2 py-0.5 rounded bg-[var(--warning-amber)]/10 text-[var(--warning-amber)] border border-[var(--warning-amber)]/30 mr-2"
              title={`Reminder set for ${item.reminderDate}`}
            >
              <Bell className="w-3 h-3" />
              <span>Reminder: {item.reminderDate}</span>
            </div>
          )}

          {onEdit && (
            <button
              onClick={() => onEdit(item)}
              className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded hover:bg-[var(--surface-secondary)] transition-colors"
              title="Edit Item"
            >
              <Edit3 className="w-4 h-4" />
            </button>
          )}

          {onDelete && (
            <button
              onClick={() => onDelete(item.id)}
              className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--danger-rust)] rounded hover:bg-[var(--danger-rust)]/10 transition-colors"
              title="Delete Item"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Item Title */}
      <h3 className="font-mono text-lg font-semibold text-[var(--text-primary)] mb-2 leading-snug">
        {item.title}
      </h3>

      {/* Description */}
      {item.description && (
        <p className="font-sans text-sm text-[var(--text-secondary)] mb-4 leading-relaxed whitespace-pre-line">
          {item.description}
        </p>
      )}

      {/* Labelled Values Grid */}
      {item.labelledValues && item.labelledValues.length > 0 && (
        <div className="mb-4 bg-[var(--surface-secondary)] p-3.5 rounded-lg border border-[var(--border-paper)]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {item.labelledValues.map((lv) => (
              <div key={lv.id} className="flex flex-col">
                <span className="font-sans text-[11px] font-medium text-[var(--text-secondary)] mb-0.5">
                  {lv.label}
                </span>
                <div className="min-h-[22px] flex items-center">
                  {renderValue(lv)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Inline Image Gallery */}
      {imageAttachments.length > 0 && (
        <div className="mb-4">
          <div className="flex items-center gap-1.5 text-xs font-sans font-medium text-[var(--text-secondary)] mb-2">
            <span>Images ({imageAttachments.length})</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {imageAttachments.map((img) => (
              <div
                key={img.id}
                onClick={() => onOpenImage && onOpenImage(img)}
                className="group relative aspect-4/3 rounded-lg overflow-hidden border border-[var(--border-paper)] bg-[var(--surface-secondary)] cursor-pointer hover:border-[var(--accent-olive)] transition-all"
              >
                <img
                  src={resolveAssetUrl(img.url)}
                  alt={img.originalFilename}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                />
                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[#EDEDED]">
                  <ViewIcon className="w-5 h-5 drop-shadow" />
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-1 bg-black/60 text-[#EDEDED] font-mono text-[9px] truncate px-1.5">
                  {img.originalFilename}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Document Attachments list */}
      {docAttachments.length > 0 && (
        <div className="mb-4">
          <div className="flex items-center gap-1.5 text-xs font-sans font-medium text-[var(--text-secondary)] mb-2">
            <Paperclip className="w-3.5 h-3.5" />
            <span>Documents ({docAttachments.length})</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {docAttachments.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between p-2.5 bg-[var(--surface-secondary)] border border-[var(--border-paper)] rounded-lg hover:border-[var(--accent-olive)] transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0 pr-2">
                  <div className="w-8 h-8 rounded bg-[var(--surface-paper)] border border-[var(--border-paper)] flex items-center justify-center text-[var(--accent-olive)] shrink-0 font-mono text-xs font-semibold uppercase">
                    {doc.originalFilename.split('.').pop() || 'DOC'}
                  </div>
                  <div className="min-w-0">
                    <p className="font-sans text-xs font-medium text-[var(--text-primary)] truncate" title={doc.originalFilename}>
                      {doc.originalFilename}
                    </p>
                    <p className="font-mono text-[10px] text-[var(--text-secondary)]">
                      {formatFileSize(doc.size)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenDocument && onOpenDocument(doc)}
                    className="px-2 py-1 bg-[var(--surface-paper)] hover:bg-[#D9D2C5]/30 border border-[var(--border-paper)] rounded text-[11px] font-sans text-[var(--text-primary)] flex items-center gap-1"
                    title="Preview Document"
                  >
                    <ViewIcon className="w-3 h-3" />
                    <span className="hidden sm:inline">Preview</span>
                  </button>
                  <a
                    href={resolveAssetUrl(doc.url)}
                    download={doc.originalFilename}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1 text-[var(--text-secondary)] hover:text-[var(--accent-olive)] rounded hover:bg-[var(--surface-paper)]"
                    title="Download File"
                  >
                    <Download className="w-4 h-4" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tags Chips */}
      {item.tags && item.tags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[var(--border-paper)]/40">
          <Tag className="w-3 h-3 text-[var(--text-secondary)]" />
          {item.tags.map((tag, idx) => (
            <span
              key={idx}
              className="font-sans text-[11px] px-2 py-0.5 rounded bg-[var(--surface-secondary)] text-[var(--text-secondary)] border border-[var(--border-paper)]/60"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
