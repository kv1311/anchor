import React from 'react';
import { X, User, Palette, Type, LogOut } from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail: string;
  onLogout: () => void;
  fontSize: string;
  onSetFontSize: (size: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose, userEmail, onLogout, fontSize, onSetFontSize }) => {
  if (!isOpen) return null;

  const handleLogout = () => {
    onLogout();
    onClose();
  };

  return (
    <>
      <div 
        className="fixed inset-0 bg-black/20 z-40 transition-opacity" 
        onClick={onClose}
      />
      <div className="fixed inset-y-0 left-0 w-80 bg-[var(--surface-paper)] border-r border-[var(--border-paper)] shadow-lg z-50 flex flex-col transform animate-in slide-in-from-left duration-75 ease-out">
        <div className="flex items-center justify-between p-4 border-b border-[var(--border-paper)]">
          <h2 className="font-mono text-xl font-bold text-[var(--text-primary)]">Preferences</h2>
          <button onClick={onClose} className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-8">
          
          <div className="space-y-4">
            <h3 className="font-mono text-xs uppercase tracking-widest text-[var(--text-secondary)] flex items-center gap-2">
              <User className="w-4 h-4" /> Account
            </h3>
            <div className="space-y-2">
              <div className="p-3 bg-[var(--surface-secondary)] border border-[var(--border-paper)] rounded">
                <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-secondary)] mb-1">Signed in as</div>
                <div className="font-mono text-sm text-[var(--text-primary)] break-all">{userEmail}</div>
              </div>
              <button 
                onClick={handleLogout}
                className="w-full py-2 mt-2 text-[var(--danger-rust)] flex items-center justify-center gap-2 text-sm hover:bg-[var(--surface-secondary)] rounded transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" /> Logout
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-mono text-xs uppercase tracking-widest text-[var(--text-secondary)] flex items-center gap-2">
              <Palette className="w-4 h-4" /> Theme
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <button className="py-2 px-3 border border-[var(--border-paper)] bg-[var(--surface-paper)] rounded text-sm flex items-center justify-center gap-2 border-[var(--accent-olive)]">
                <div className="w-3 h-3 rounded-full bg-[var(--surface-paper)] border border-[#CFC5AE]"></div>
                Vintage
              </button>
              <button className="py-2 px-3 border border-[var(--border-paper)] bg-[var(--surface-paper)] rounded text-sm flex items-center justify-center gap-2 opacity-50 cursor-not-allowed">
                <div className="w-3 h-3 rounded-full bg-[var(--surface-paper)] border border-[var(--border-paper)]"></div>
                Light (Soon)
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-mono text-xs uppercase tracking-widest text-[var(--text-secondary)] flex items-center gap-2">
              <Type className="w-4 h-4" /> Font Size
            </h3>
            <div className="flex gap-2">
              <button 
                onClick={() => onSetFontSize('text-sm')}
                className={`flex-1 py-2 border rounded text-sm ${fontSize === 'text-sm' ? 'border-[var(--accent-olive)] bg-[var(--surface-paper)]' : 'border-[var(--border-paper)] bg-[var(--surface-secondary)] hover:bg-[var(--surface-paper)]'}`}
              >Small</button>
              <button 
                onClick={() => onSetFontSize('text-base')}
                className={`flex-1 py-2 border rounded text-sm ${fontSize === 'text-base' ? 'border-[var(--accent-olive)] bg-[var(--surface-paper)]' : 'border-[var(--border-paper)] bg-[var(--surface-secondary)] hover:bg-[var(--surface-paper)]'}`}
              >Medium</button>
              <button 
                onClick={() => onSetFontSize('text-lg')}
                className={`flex-1 py-2 border rounded text-sm ${fontSize === 'text-lg' ? 'border-[var(--accent-olive)] bg-[var(--surface-paper)]' : 'border-[var(--border-paper)] bg-[var(--surface-secondary)] hover:bg-[var(--surface-paper)]'}`}
              >Large</button>
            </div>
          </div>

        </div>
      </div>
    </>
  );
};
