import React, { useState, useEffect } from 'react';
import { Record, Item, Attachment, RecordFormData, ItemFormData } from './types';
import { Header } from './components/Header';
import { Home } from './components/Home';
import { RecordView } from './components/RecordView';
import { RecordEditorModal } from './components/RecordEditorModal';
import { ItemEditorModal } from './components/ItemEditorModal';
import { MediaLightbox } from './components/MediaLightbox';
import { DocumentPreviewModal } from './components/DocumentPreviewModal';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { Sidebar } from './components/Sidebar';
import { OnboardingModal } from './components/OnboardingModal';
import { AuthScreen } from './components/AuthScreen';
import { createRecord, updateRecord, createItem, updateItem, fetchRecordById, fetchCurrentUser, getToken, clearToken, logout } from './services/api';

export default function App() {
  const [currentView, setCurrentView] = useState<'home' | 'record'>('home');
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [recordViewInitialTab, setRecordViewInitialTab] = useState<string>('timeline');

  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<Record | null>(null);
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [itemTargetRecordId, setItemTargetRecordId] = useState<string>('');
  const [itemTargetRecordName, setItemTargetRecordName] = useState<string>('');
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [activeImage, setActiveImage] = useState<Attachment | null>(null);
  const [activeDocument, setActiveDocument] = useState<Attachment | null>(null);
  const [stagedAttachments, setStagedAttachments] = useState<Attachment[]>([]);
  
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [userEmail, setUserEmail] = useState<string>('');
  const [fontSize, setFontSize] = useState<string>(localStorage.getItem('fontSize') || 'text-base');
  
  const [homeRefreshKey, setHomeRefreshKey] = useState(0);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setAuthLoading(false);
      return;
    }
    fetchCurrentUser()
      .then((u) => setUserEmail(u.email))
      .catch(() => { clearToken(); setUserEmail(''); })
      .finally(() => setAuthLoading(false));
  }, []);

  useEffect(() => {
    if (userEmail && !localStorage.getItem('hasSeenOnboarding')) {
      setIsOnboardingOpen(true);
      localStorage.setItem('hasSeenOnboarding', 'true');
    }
  }, [userEmail]);

  useEffect(() => {
    localStorage.setItem('fontSize', fontSize);
  }, [fontSize]);

  useEffect(() => {
    const handler = () => {
      setUserEmail('');
      setCurrentView('home');
      setSelectedRecordId(null);
    };
    window.addEventListener('auth-unauthorized', handler);
    return () => window.removeEventListener('auth-unauthorized', handler);
  }, []);

  const handleAuthenticated = (email: string) => {
    setUserEmail(email);
    setHomeRefreshKey(prev => prev + 1);
  };

  const handleLogout = async () => {
    await logout();
    setUserEmail('');
    setCurrentView('home');
    setSelectedRecordId(null);
  };

  const handleGoHome = () => {
    setCurrentView('home');
    setSelectedRecordId(null);
    setRecordViewInitialTab('timeline');
    setHomeRefreshKey(prev => prev + 1);
  };

  const handleSelectRecord = (recordId: string, initialTab: string = 'timeline') => {
    setSelectedRecordId(recordId);
    setRecordViewInitialTab(initialTab);
    setCurrentView('record');
  };

  const handleOpenCreateRecord = () => {
    setEditingRecord(null);
    setIsRecordModalOpen(true);
  };

  const handleOpenEditRecord = (record: Record) => {
    setEditingRecord(record);
    setIsRecordModalOpen(true);
  };

  const handleSaveRecord = async (data: RecordFormData) => {
    if (editingRecord) {
      await updateRecord(editingRecord.id, data);
    } else {
      const newRec = await createRecord(data);
      setSelectedRecordId(newRec.id);
      setCurrentView('record');
    }
    setHomeRefreshKey(prev => prev + 1);
  };

  const handleOpenAddItem = async (recordId: string, preConfigured?: any, staged?: Attachment[]) => {
    try {
      const rec = await fetchRecordById(recordId);
      setItemTargetRecordId(recordId);
      setItemTargetRecordName(rec.name);
      setStagedAttachments(staged || []);
      
      let initialData = null;
      if (preConfigured) {
        initialData = {
          title: preConfigured.title || '',
          recordId: recordId,
          occurrenceDate: new Date().toISOString(),
          tags: [],
          attachments: [],
          labelledValues: preConfigured.labelledValues || [],
        } as unknown as Item;
      }
      
      setEditingItem(initialData);
      setIsItemModalOpen(true);
    } catch (err) {
      console.error('Failed to prepare item creation:', err);
    }
  };

  const handleOpenEditItem = async (item: Item, staged?: Attachment[]) => {
    try {
      const rec = await fetchRecordById(item.recordId);
      setItemTargetRecordId(item.recordId);
      setItemTargetRecordName(rec.name);
      setStagedAttachments(staged || []);
      setEditingItem(item);
      setIsItemModalOpen(true);
    } catch (err) {
      console.error('Failed to prepare item edit:', err);
    }
  };

  const handleSaveItem = async (data: ItemFormData) => {
    if (editingItem?.id) {
      await updateItem(editingItem.id, data);
    } else {
      await createItem(data);
    }
    setHomeRefreshKey(prev => prev + 1);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[var(--bg-paper)] flex items-center justify-center p-4">
        <p className="font-mono text-sm text-[var(--text-secondary)]">Loading archive...</p>
      </div>
    );
  }

  if (!userEmail) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className={`min-h-screen bg-[var(--bg-paper)] text-[var(--text-primary)] font-mono flex flex-col selection:bg-[var(--accent-olive)] selection:text-[#111316] ${fontSize}`}>
      <Header
        onOpenCreateRecord={handleOpenCreateRecord}
        onOpenSearch={() => setIsSearchModalOpen(true)}
        onGoHome={handleGoHome}
        onOpenMenu={() => setIsSidebarOpen(true)}
      />

      <main className="flex-1 pb-16">
        {currentView === 'home' ? (
          <Home
            key={homeRefreshKey}
            onSelectRecord={handleSelectRecord}
            onOpenCreateRecord={handleOpenCreateRecord}
            onOpenSearch={() => setIsSearchModalOpen(true)}
            onOpenEditItem={handleOpenEditItem}
            onOpenImage={(att) => setActiveImage(att)}
            onOpenDocument={(att) => setActiveDocument(att)}
          />
        ) : selectedRecordId ? (
          <RecordView
            key={`${selectedRecordId}-${homeRefreshKey}`}
            recordId={selectedRecordId}
            initialTab={recordViewInitialTab}
            onBackToHome={handleGoHome}
            onEditRecord={handleOpenEditRecord}
            onOpenAddItem={handleOpenAddItem}
            onOpenEditItem={handleOpenEditItem}
            onOpenImage={(att) => setActiveImage(att)}
            onOpenDocument={(att) => setActiveDocument(att)}
          />
        ) : null}
      </main>

      <footer className="bg-[var(--surface-paper)] border-t border-[var(--border-paper)] py-4 text-center text-xs font-mono text-[var(--text-secondary)]">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Personal Archive System</span>
          <span>Lora • IBM Plex Mono</span>
        </div>
      </footer>

      <RecordEditorModal
        isOpen={isRecordModalOpen}
        onClose={() => setIsRecordModalOpen(false)}
        onSave={handleSaveRecord}
        initialRecord={editingRecord}
      />
      <ItemEditorModal
        isOpen={isItemModalOpen}
        onClose={() => setIsItemModalOpen(false)}
        onSave={handleSaveItem}
        recordId={itemTargetRecordId}
        recordName={itemTargetRecordName}
        initialItem={editingItem}
        stagedAttachments={stagedAttachments}
      />
      <MediaLightbox
        attachment={activeImage}
        onClose={() => setActiveImage(null)}
      />
      <DocumentPreviewModal
        attachment={activeDocument}
        onClose={() => setActiveDocument(null)}
      />
      <GlobalSearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        onSelectRecord={handleSelectRecord}
      />
      <Sidebar 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)}
        userEmail={userEmail}
        onLogout={handleLogout}
        fontSize={fontSize}
        onSetFontSize={setFontSize}
      />
      <OnboardingModal 
        isOpen={isOnboardingOpen} 
        onClose={() => setIsOnboardingOpen(false)} 
      />
    </div>
  );
}
