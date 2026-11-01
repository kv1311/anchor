import React, { useState, useEffect } from 'react';
import { SearchResult } from '../types';
import { searchGlobal } from '../services/api';
import { Search, X, Folder, Layers, FileText, Tag, ChevronRight, CornerDownLeft } from 'lucide-react';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectRecord: (recordId: string) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  onSelectRecord,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        const res = await searchGlobal(query);
        setResults(res);
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query]);

  // Keyboard shortcut listener for Esc
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleResultClick = (recordId: string) => {
    onSelectRecord(recordId);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/40 backdrop-blur-xs animate-in fade-in zoom-in-95 duration-75 ease-out">
      <div className="anchor-card w-full max-w-2xl bg-[var(--surface-paper)] shadow-2xl overflow-hidden relative border border-[var(--border-paper)]">
        
        {/* Search Input Bar */}
        <div className="p-4 bg-[var(--surface-secondary)] border-b border-[var(--border-paper)] flex items-center gap-3">
          <Search className="w-5 h-5 text-[var(--accent-olive)] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search across records, items, labels, tags, filenames..."
            className="w-full bg-transparent border-none outline-none font-sans text-base text-[var(--text-primary)] placeholder-[#716C62]"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onClose}
            className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded"
          >
            <kbd className="font-mono text-xs px-1.5 py-0.5 bg-[var(--surface-paper)] border border-[var(--border-paper)] rounded">
              ESC
            </kbd>
          </button>
        </div>

        {/* Results Container */}
        <div className="max-h-[60vh] overflow-y-auto p-4 space-y-2">
          {loading ? (
            <div className="py-8 text-center font-mono text-xs text-[var(--text-secondary)]">
              Searching archive...
            </div>
          ) : !query.trim() ? (
            <div className="py-8 text-center space-y-1">
              <p className="font-mono text-sm font-semibold text-[var(--text-primary)]">
                Global Personal Archive Search
              </p>
              <p className="font-sans text-xs text-[var(--text-secondary)]">
                Type to search across record names, item titles, custom details, filenames, and tags.
              </p>
            </div>
          ) : results.length === 0 ? (
            <div className="py-8 text-center">
              <p className="font-mono text-sm font-semibold text-[var(--text-primary)]">No matches found</p>
              <p className="font-sans text-xs text-[var(--text-secondary)] mt-1">
                No archived content matched "{query}". Try checking spellings or broader terms.
              </p>
            </div>
          ) : (
            results.map((res, idx) => (
              <div
                key={idx}
                onClick={() => handleResultClick(res.record.id)}
                className="p-3 bg-[var(--surface-paper)] hover:bg-[var(--surface-secondary)] border border-[var(--border-paper)] rounded-lg transition-colors cursor-pointer group flex items-start justify-between gap-3"
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[var(--surface-secondary)] border border-[var(--border-paper)] text-[var(--accent-olive)] font-medium uppercase">
                      Record
                    </span>
                    <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
                      {res.record.name}
                    </span>
                  </div>

                  {res.item && (
                    <p className="font-sans text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-olive)] transition-colors flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-[var(--accent-olive)]" />
                      <span>{res.item.title}</span>
                    </p>
                  )}

                  <div className="space-y-0.5 pt-1">
                    {res.matches.map((m, mIdx) => (
                      <p key={mIdx} className="font-mono text-xs text-[var(--text-secondary)] truncate">
                        <span className="text-[var(--accent-olive)] font-medium">{m.field}:</span> {m.snippet}
                      </p>
                    ))}
                  </div>
                </div>

                <div className="flex items-center text-[var(--accent-olive)] text-xs font-mono group-hover:translate-x-1 transition-transform shrink-0 pt-1">
                  <span>Open</span>
                  <ChevronRight className="w-4 h-4 ml-0.5" />
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer help */}
        <div className="p-3 bg-[var(--surface-secondary)] border-t border-[var(--border-paper)] flex items-center justify-between text-[11px] font-mono text-[var(--text-secondary)]">
          <span>{results.length} result(s) found</span>
          <span className="flex items-center gap-1">
            <CornerDownLeft className="w-3 h-3" /> Select item to view record
          </span>
        </div>

      </div>
    </div>
  );
};
