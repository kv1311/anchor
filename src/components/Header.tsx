import React from 'react';
import { Search, Plus, Menu, FolderArchive } from 'lucide-react';

interface HeaderProps {
  onOpenCreateRecord: () => void;
  onOpenSearch: () => void;
  onGoHome: () => void;
  onOpenMenu: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenCreateRecord,
  onOpenSearch,
  onGoHome,
  onOpenMenu,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-[var(--surface-paper)] border-b border-[var(--border-paper)] shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        
        {/* Left Side: Menu + Brand */}
        <div className="flex items-center gap-4">
          <button
            onClick={onOpenMenu}
            className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            title="Open Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          
          <div 
            onClick={onGoHome}
            className="flex items-center gap-3 cursor-pointer group select-none"
            title="Return to Home Archive"
          >
            <FolderArchive className="w-5 h-5 text-[var(--accent-olive)]" />
            <div>
              <span className="font-mono text-2xl font-bold tracking-tight text-[var(--text-primary)] block leading-none italic">
                Archive
              </span>
            </div>
          </div>
        </div>

        {/* Search trigger bar */}
        <div className="flex-1 max-w-md hidden sm:block">
          <button
            type="button"
            onClick={onOpenSearch}
            className="w-full flex items-center justify-between px-3.5 py-2 bg-[var(--surface-secondary)] border border-[var(--border-paper)] rounded text-[var(--text-secondary)] hover:border-[var(--accent-olive)] transition-colors text-sm text-left group"
          >
            <div className="flex items-center gap-2.5">
              <Search className="w-4 h-4 text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]" />
              <span className="font-mono italic">Search...</span>
            </div>
            <div className="hidden lg:flex items-center gap-1 font-mono text-[10px] px-1.5 py-0.5 bg-[var(--bg-paper)] border border-[var(--border-paper)] rounded text-[var(--text-secondary)]">
              <span>⌘</span><span>K</span>
            </div>
          </button>
        </div>

        {/* Right Action buttons */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onOpenSearch}
            className="sm:hidden p-2 text-[var(--text-primary)] bg-[var(--surface-secondary)] border border-[var(--border-paper)] rounded hover:bg-[var(--border-paper)]"
            title="Search"
          >
            <Search className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onOpenCreateRecord}
            className="px-3.5 py-2 bg-[var(--accent-olive)] hover:bg-[var(--accent-olive-hover)] text-[#111316] font-mono font-medium text-sm rounded flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden lg:inline">New Record</span>
          </button>
        </div>
      </div>
    </header>
  );
};
