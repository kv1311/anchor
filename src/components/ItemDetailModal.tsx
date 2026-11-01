import React from 'react';
import { Item, Attachment } from '../types';
import { ItemCard } from './ItemCard';
import { X } from 'lucide-react';

interface ItemDetailModalProps {
  item: Item | null;
  recordName?: string;
  onClose: () => void;
  onEdit?: (item: Item) => void;
  onDelete?: (itemId: string) => void;
  onOpenImage?: (attachment: Attachment) => void;
  onOpenDocument?: (attachment: Attachment) => void;
  onNavigateToRecord?: (recordId: string) => void;
}

export const ItemDetailModal: React.FC<ItemDetailModalProps> = ({
  item,
  recordName,
  onClose,
  onEdit,
  onDelete,
  onOpenImage,
  onOpenDocument,
  onNavigateToRecord,
}) => {
  if (!item) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs overflow-y-auto">
      <div className="anchor-card w-full max-w-2xl bg-[var(--surface-paper)] p-6 shadow-2xl relative animate-in fade-in zoom-in-95 duration-75 ease-out my-8">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-[var(--border-paper)]">
          <span className="font-mono text-lg font-bold text-[var(--text-primary)]">
            Item Details
          </span>
          <button
            onClick={onClose}
            className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-lg hover:bg-[var(--surface-secondary)] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Full Item Detail Card */}
        <ItemCard
          item={item}
          recordName={recordName}
          onEdit={(it) => {
            onClose();
            if (onEdit) onEdit(it);
          }}
          onDelete={(id) => {
            onClose();
            if (onDelete) onDelete(id);
          }}
          onOpenImage={onOpenImage}
          onOpenDocument={onOpenDocument}
          onNavigateToRecord={(recId) => {
            onClose();
            if (onNavigateToRecord) onNavigateToRecord(recId);
          }}
        />

        {/* Footer Close Button */}
        <div className="mt-4 pt-3 border-t border-[var(--border-paper)] flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-[var(--surface-secondary)] border border-[var(--border-paper)] rounded-lg text-xs font-sans font-medium text-[var(--text-primary)] hover:bg-[#D9D2C5]/30"
          >
            Close Detail View
          </button>
        </div>
      </div>
    </div>
  );
};
