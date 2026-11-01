import React from 'react';
import { X, BookOpen, Search, Menu } from 'lucide-react';

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-[var(--surface-paper)] border border-[var(--border-paper)] rounded shadow-xl max-w-md w-full p-6 relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
          <X className="w-5 h-5" />
        </button>
        
        <h2 className="font-mono text-2xl font-bold text-[var(--text-primary)] mb-2 italic">Welcome to Archive</h2>
        <p className="text-[var(--text-secondary)] mb-6 font-mono">Your personal system for tracking objects, events, and memories.</p>

        <div className="space-y-6">
          <div className="flex gap-4">
            <div className="w-10 h-10 rounded bg-[var(--surface-secondary)] flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5 text-[var(--accent-olive)]" />
            </div>
            <div>
              <h3 className="font-bold text-[var(--text-primary)] mb-1">Create Records</h3>
              <p className="text-sm text-[var(--text-secondary)]">Start by creating a Record (e.g. "My Car" or "Summer Trip"). Then add Items inside it for maintenance, expenses, or memories.</p>
            </div>
          </div>
          
          <div className="flex gap-4">
            <div className="w-10 h-10 rounded bg-[var(--surface-secondary)] flex items-center justify-center shrink-0">
              <Search className="w-5 h-5 text-[var(--accent-olive)]" />
            </div>
            <div>
              <h3 className="font-bold text-[var(--text-primary)] mb-1">Global Search (⌘K)</h3>
              <p className="text-sm text-[var(--text-secondary)]">Instantly find any record, item, or attachment across your entire archive using the search bar.</p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="w-10 h-10 rounded bg-[var(--surface-secondary)] flex items-center justify-center shrink-0">
              <Menu className="w-5 h-5 text-[var(--accent-olive)]" />
            </div>
            <div>
              <h3 className="font-bold text-[var(--text-primary)] mb-1">Personalized Space</h3>
              <p className="text-sm text-[var(--text-secondary)]">Open the sidebar menu to set your unique User ID. This ensures you only see your own records.</p>
            </div>
          </div>
        </div>

        <button 
          onClick={onClose}
          className="w-full mt-8 py-3 bg-[var(--accent-olive)] hover:bg-[var(--accent-olive-hover)] text-[#111316] font-mono font-medium rounded transition-colors"
        >
          Begin Exploring
        </button>
      </div>
    </div>
  );
};
