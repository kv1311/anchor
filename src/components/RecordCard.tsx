import React from 'react';
import { Record } from '../types';
import { Folder, Layers, Calendar, ChevronRight } from 'lucide-react';
import { resolveAssetUrl } from '../services/api';

interface RecordCardProps {
  record: Record;
  onClick: () => void;
}

export const RecordCard: React.FC<RecordCardProps> = ({ record, onClick }) => {
  const formattedDate = record.lastItemDate 
    ? new Date(record.lastItemDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
    : new Date(record.updatedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

  return (
    <div
      onClick={onClick}
      className="anchor-card group p-4 sm:p-5 hover:border-[var(--accent-olive)] transition-all cursor-pointer flex flex-col justify-between relative overflow-hidden"
    >
      {/* Top accent bar indicator */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-[#D9D2C5] group-hover:bg-[var(--accent-olive)] transition-colors" />

      <div>
        {/* Meta Header */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
            Record
          </span>
          <div className="flex items-center gap-1.5 font-mono text-xs text-[var(--text-secondary)]">
            <Layers className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
            <span>{record.itemsCount ?? 0} {record.itemsCount === 1 ? 'item' : 'items'}</span>
          </div>
        </div>

        {/* Cover Image & Title Layout */}
        <div className="flex gap-4 items-start mb-3">
          {record.coverImage ? (
            <img
              src={resolveAssetUrl(record.coverImage)}
              alt={record.name}
              className="w-16 h-16 rounded-md object-cover border border-[var(--border-paper)] shrink-0 bg-[var(--surface-secondary)]"
            />
          ) : (
            <div className="w-16 h-16 rounded-md bg-[var(--surface-secondary)] border border-[var(--border-paper)] shrink-0 flex items-center justify-center text-[var(--text-secondary)]">
              <Folder className="w-7 h-7 stroke-1" />
            </div>
          )}

          <div className="min-w-0 flex-1">
            <h3 className="font-mono text-lg font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-olive)] transition-colors line-clamp-1">
              {record.name}
            </h3>
            {record.description && (
              <p className="font-sans text-xs text-[var(--text-secondary)] line-clamp-2 mt-1 leading-relaxed">
                {record.description}
              </p>
            )}
          </div>
        </div>

        {/* Tags */}
        {record.tags && record.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {record.tags.slice(0, 4).map((tag, idx) => (
              <span
                key={idx}
                className="font-sans text-[11px] px-2 py-0.5 rounded bg-[var(--surface-secondary)] text-[var(--text-secondary)] border border-[var(--border-paper)]/60"
              >
                #{tag}
              </span>
            ))}
            {record.tags.length > 4 && (
              <span className="font-sans text-[11px] text-[var(--text-secondary)] self-center">
                +{record.tags.length - 4}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Card Footer */}
      <div className="pt-3 border-t border-[var(--border-paper)]/60 flex items-center justify-between text-xs text-[var(--text-secondary)]">
        <div className="flex items-center gap-1.5 font-mono text-[11px]">
          <Calendar className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
          <span>Updated {formattedDate}</span>
        </div>
        <div className="flex items-center text-[var(--accent-olive)] font-medium font-sans text-xs group-hover:translate-x-0.5 transition-transform">
          <span>View Archive</span>
          <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
        </div>
      </div>
    </div>
  );
};
