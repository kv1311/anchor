import React, { useState, useEffect } from 'react';
import { Record, Item, Attachment } from '../types';
import { fetchRecordById, fetchItems, deleteRecord, updateRecord, deleteItem, uploadFiles, fetchRecordAttachments, removeRecordAttachment, resolveAssetUrl } from '../services/api';
import { ItemDetailModal } from './ItemDetailModal';
import { 
  ArrowLeft, 
  Plus, 
  Edit3, 
  Box, 
  Trash2, 
  Folder, 
  Image as ImageIcon, 
  FileText, 
  Layers, 
  Calendar, 
  Paperclip,
  View as ViewIcon,
  Download,
  Clock,
  ChevronRight,
  Upload,
  X
} from 'lucide-react';

interface RecordViewProps {
  recordId: string;
  initialTab?: string;
  onBackToHome: () => void;
  onEditRecord: (record: Record) => void;
  onOpenAddItem: (recordId: string, stagedAttachments?: Attachment[]) => void;
  onOpenEditItem: (item: Item, stagedAttachments?: Attachment[]) => void;
  onOpenImage: (attachment: Attachment) => void;
  onOpenDocument: (attachment: Attachment) => void;
}

type TabType = 'timeline' | 'properties' | 'documents' | 'media' | 'reminders';

export const RecordView: React.FC<RecordViewProps> = ({
  recordId,
  initialTab = 'timeline',
  onBackToHome,
  onEditRecord,
  onOpenAddItem,
  onOpenEditItem,
  onOpenImage,
  onOpenDocument,
}) => {
  const [record, setRecord] = useState<Record | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [stagedAttachments, setStagedAttachments] = useState<Attachment[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>(initialTab as TabType);
  const [selectedItemForDetail, setSelectedItemForDetail] = useState<Item | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      const rec = await fetchRecordById(recordId);
      const recItems = await fetchItems(recordId);
      setRecord(rec);
      setItems(recItems);
      try {
        const staged = await fetchRecordAttachments(recordId);
        setStagedAttachments(staged);
      } catch (err) {
        console.error('Failed to load staged attachments:', err);
        setStagedAttachments([]);
      }
    } catch (err) {
      console.error('Error loading record details:', err);
      setError('Could not load record. It may have been removed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [recordId]);

  const handleDeleteRecord = async () => {
    if (!record) return;
    if (window.confirm(`Are you sure you want to delete "${record.name}" and all its archived items? This action cannot be undone.`)) {
      try {
        await deleteRecord(record.id);
        onBackToHome();
      } catch (err) {
        console.error('Failed to delete record:', err);
      }
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    if (window.confirm('Delete this item from record?')) {
      try {
        await deleteItem(itemId);
        setItems(prev => prev.filter(i => i.id !== itemId));
      } catch (err) {
        console.error('Failed to delete item:', err);
      }
    }
  };

  const handleStagingUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    try {
      setIsUploading(true);
      const uploaded = await uploadFiles(Array.from(files), record!.id);
      setStagedAttachments(prev => [...prev, ...uploaded]);
    } catch (err) {
      console.error('Failed to upload files:', err);
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleRemoveStaged = async (attachmentId: string) => {
    try {
      await removeRecordAttachment(record!.id, attachmentId);
      setStagedAttachments(prev => prev.filter(a => a.id !== attachmentId));
    } catch (err) {
      console.error('Failed to remove staged attachment:', err);
    }
  };

  // Collect all images across all items
  const allImages = items.flatMap(item => 
    item.attachments
      .filter(a => a.isImage)
      .map(att => ({ attachment: att, item }))
  );

  // Collect all document attachments across all items
  const allDocuments = items.flatMap(item =>
    item.attachments
      .filter(a => !a.isImage)
      .map(att => ({ attachment: att, item }))
  );

  const allLabelledValues = items.flatMap(item => 
    (item.labelledValues || []).map(lv => ({ lv, item }))
  );

  const allReminders = items.filter(item => !!item.reminderDate);

  const sortedItems = [...items].sort((a, b) => new Date(b.occurrenceDate).getTime() - new Date(a.occurrenceDate).getTime());

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 text-center">
        <div className="inline-block w-8 h-8 border-2 border-[var(--accent-olive)] border-t-transparent rounded-full animate-spin mb-3" />
        <p className="font-mono text-xs text-[var(--text-secondary)]">Loading record details...</p>
      </div>
    );
  }

  if (error || !record) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <button
          onClick={onBackToHome}
          className="inline-flex items-center gap-1.5 text-xs font-sans font-medium text-[var(--accent-olive)] hover:underline mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>
        <div className="anchor-card p-8 text-center bg-[var(--surface-paper)]">
          <h2 className="font-mono text-xl font-bold text-[var(--text-primary)] mb-2">Record Not Found</h2>
          <p className="font-sans text-sm text-[var(--text-secondary)] mb-4">{error || 'This record could not be found.'}</p>
          <button
            onClick={onBackToHome}
            className="bg-[var(--accent-olive)] text-[var(--bg-paper)] font-mono font-bold uppercase tracking-wider px-4 py-2 border border-transparent hover:bg-[var(--accent-olive-hover)] transition-all duration-75 rounded-none"
          >
            Return to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      
      {/* Navigation Breadcrumb */}
      <button
        onClick={onBackToHome}
        className="inline-flex items-center gap-2 text-xs font-sans font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
      >
        <ArrowLeft className="w-4 h-4 text-[var(--accent-olive)]" />
        <span>Back to Home Archive</span>
      </button>

      {/* RECORD HEADER CARD */}
      <div className="anchor-card p-6 sm:p-8 bg-[var(--surface-paper)] relative overflow-hidden">
        
        <div className="flex flex-col md:flex-row gap-6 items-start justify-between">
          
          <div className="flex gap-5 items-start flex-1 min-w-0">
            {record.coverImage ? (
              <img
                src={resolveAssetUrl(record.coverImage)}
                alt={record.name}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-lg object-cover border border-[var(--border-paper)] shrink-0 bg-[var(--surface-secondary)]"
              />
            ) : (
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-lg bg-[var(--surface-secondary)] border border-[var(--border-paper)] shrink-0 flex items-center justify-center text-[var(--text-secondary)]">
                <Folder className="w-10 h-10 stroke-1" />
              </div>
            )}

            <div className="space-y-2 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] bg-[var(--surface-secondary)] px-2 py-0.5 rounded border border-[var(--border-paper)]">
                  Record
                </span>
                <span className="font-mono text-xs text-[var(--text-secondary)]">
                  Created {new Date(record.createdAt).toLocaleDateString()}
                </span>
              </div>

              <h1 className="font-mono text-2xl sm:text-3xl font-bold text-[var(--text-primary)] leading-tight">
                {record.name}
              </h1>

              {record.description && (
                <p className="font-sans text-sm text-[var(--text-secondary)] leading-relaxed">
                  {record.description}
                </p>
              )}

              {record.tags && record.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {record.tags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="font-sans text-xs px-2.5 py-0.5 rounded bg-[var(--surface-secondary)] text-[var(--text-secondary)] border border-[var(--border-paper)]"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap md:flex-col items-center md:items-end gap-2 w-full md:w-auto pt-4 md:pt-0 border-t md:border-t-0 border-[var(--border-paper)]">
            <button
              onClick={() => onOpenAddItem(record.id, stagedAttachments)}
              className="flex-1 md:flex-none bg-[var(--accent-olive)] text-[var(--bg-paper)] font-mono font-bold uppercase tracking-wider px-4 py-2.5 border border-transparent hover:bg-[var(--accent-olive-hover)] transition-all duration-75 flex items-center justify-center gap-2 rounded-none cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Item</span>
            </button>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => onEditRecord(record)}
                className="px-3 py-1.5 bg-[var(--surface-secondary)] border border-[var(--border-paper)] hover:bg-[#D9D2C5]/30 rounded-lg text-xs font-sans text-[var(--text-primary)] flex items-center gap-1 cursor-pointer"
                title="Edit Record Details"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>

              <button
                onClick={handleDeleteRecord}
                className="p-1.5 bg-[var(--surface-secondary)] border border-[var(--border-paper)] hover:bg-[var(--danger-rust)]/10 hover:text-[var(--danger-rust)] hover:border-[var(--danger-rust)]/40 rounded-lg text-xs font-sans text-[var(--text-secondary)] cursor-pointer"
                title="Delete Record"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* STAGING / UPLOADED FILES PANEL */}
      <div className="anchor-card p-5 bg-[var(--surface-paper)]">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="font-mono text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Upload className="w-4 h-4 text-[var(--accent-olive)]" />
              Staging Area
              {stagedAttachments.length > 0 && (
                <span className="font-mono text-[10px] text-[var(--text-secondary)] bg-[var(--surface-secondary)] border border-[var(--border-paper)] px-2 py-0.5 rounded">
                  {stagedAttachments.length} file{stagedAttachments.length !== 1 ? 's' : ''}
                </span>
              )}
            </h2>
            <p className="font-sans text-xs text-[var(--text-secondary)] mt-1">
              Bulk upload files here first. They stay staged until you attach them to an item.
            </p>
          </div>
          <label className="cursor-pointer font-mono text-xs font-semibold text-[var(--accent-olive)] border border-[var(--accent-olive)] hover:bg-[var(--accent-olive)] hover:text-[var(--bg-paper)] transition-colors px-3 py-1.5 flex items-center gap-1.5">
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Files</span>
            <input
              type="file"
              multiple
              onChange={handleStagingUpload}
              className="hidden"
              disabled={isUploading}
            />
          </label>
        </div>

        <div className="mt-4 border-2 border-dashed border-[var(--border-paper)] rounded-none p-4 bg-[var(--surface-secondary)] text-center hover:border-[var(--accent-olive)] transition-colors relative">
          <input
            type="file"
            multiple
            onChange={handleStagingUpload}
            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
            disabled={isUploading}
          />
          <Paperclip className="w-6 h-6 text-[var(--text-secondary)] mx-auto mb-1" />
          <p className="font-sans text-xs text-[var(--text-primary)] font-medium">
            {isUploading ? 'Uploading file(s)...' : 'Drag and drop multiple images or documents here, or click to browse'}
          </p>
          <p className="font-mono text-[10px] text-[var(--text-secondary)] mt-0.5">
            Files are staged against this record until attached to an item.
          </p>
        </div>

        {stagedAttachments.length > 0 && (
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
            {stagedAttachments.map((att) => (
              <div
                key={att.id}
                className="flex items-center justify-between p-2 bg-[var(--surface-paper)] border border-[var(--border-paper)] rounded-none text-xs group"
              >
                <div className="flex items-center gap-2 min-w-0 pr-2">
                  {att.isImage ? (
                    <img src={resolveAssetUrl(att.url)} alt={att.originalFilename} className="w-9 h-9 rounded object-cover shrink-0 border border-[var(--border-paper)]" />
                  ) : (
                    <div className="w-9 h-9 rounded bg-[var(--surface-secondary)] border border-[var(--border-paper)] flex items-center justify-center font-mono text-[10px] uppercase font-semibold text-[var(--accent-olive)] shrink-0">
                      {att.originalFilename.split('.').pop() || 'FILE'}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-sans text-xs font-medium text-[var(--text-primary)] truncate" title={att.originalFilename}>
                      {att.originalFilename}
                    </p>
                    <p className="font-mono text-[10px] text-[var(--text-secondary)]">
                      {formatFileSize(att.size)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {att.isImage ? (
                    <button onClick={() => onOpenImage(att)} className="p-1 text-[var(--text-secondary)] hover:text-[var(--accent-olive)]" title="Preview">
                      <ViewIcon className="w-4 h-4" />
                    </button>
                  ) : (
                    <button onClick={() => onOpenDocument(att)} className="p-1 text-[var(--text-secondary)] hover:text-[var(--accent-olive)]" title="Preview">
                      <ViewIcon className="w-4 h-4" />
                    </button>
                  )}
                  <a href={resolveAssetUrl(att.url)} download={att.originalFilename} target="_blank" rel="noreferrer" className="p-1 text-[var(--text-secondary)] hover:text-[var(--accent-olive)]" title="Download">
                    <Download className="w-4 h-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => handleRemoveStaged(att.id)}
                    className="p-1 text-[var(--text-secondary)] hover:text-[var(--danger-rust)] rounded shrink-0"
                    title="Remove from staging"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* TABS NAVIGATION */}
      <div className="border-b border-[var(--border-paper)] flex items-center gap-6 overflow-x-auto mt-6">
        <button
          onClick={() => setActiveTab('timeline')}
          className={`pb-3 font-sans text-sm font-semibold flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'timeline'
              ? 'border-[var(--accent-olive)] text-[var(--accent-olive)]'
              : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          Timeline
        </button>
        {allLabelledValues.length > 0 && (
          <button
            onClick={() => setActiveTab('properties')}
            className={`pb-3 font-sans text-sm font-semibold flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'properties'
                ? 'border-[var(--accent-olive)] text-[var(--accent-olive)]'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Properties
          </button>
        )}
        {allDocuments.length > 0 && (
          <button
            onClick={() => setActiveTab('documents')}
            className={`pb-3 font-sans text-sm font-semibold flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'documents'
                ? 'border-[var(--accent-olive)] text-[var(--accent-olive)]'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Documents
          </button>
        )}
        {allImages.length > 0 && (
          <button
            onClick={() => setActiveTab('media')}
            className={`pb-3 font-sans text-sm font-semibold flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'media'
                ? 'border-[var(--accent-olive)] text-[var(--accent-olive)]'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Media
          </button>
        )}
        {allReminders.length > 0 && (
          <button
            onClick={() => setActiveTab('reminders')}
            className={`pb-3 font-sans text-sm font-semibold flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'reminders'
                ? 'border-[var(--accent-olive)] text-[var(--accent-olive)]'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Reminders
          </button>
        )}
      </div>

      <div className="pt-6">
        {/* TIMELINE TAB */}
        {activeTab === 'timeline' && (
          <div className="space-y-3">
            {items.length === 0 ? (
              <div className="anchor-card p-8 text-center bg-[var(--surface-paper)]">
                <p className="font-sans text-sm text-[var(--text-secondary)] mb-3">No events recorded.</p>
                <button
                  onClick={() => onOpenAddItem(record.id, stagedAttachments)}
                  className="bg-[var(--accent-olive)] text-[var(--bg-paper)] font-mono font-bold uppercase tracking-wider px-4 py-2 border border-transparent hover:bg-[var(--accent-olive-hover)] transition-all duration-75 inline-flex items-center gap-1.5 rounded-none cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add First Item</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {sortedItems.map((item) => {
                  const itemDateStr = (() => {
                    try {
                      return new Date(item.occurrenceDate).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      });
                    } catch {
                      return item.occurrenceDate;
                    }
                  })();

                  const previewText = item.description 
                    ? item.description.trim().split('\n')[0] 
                    : item.labelledValues && item.labelledValues.length > 0 
                      ? `${item.labelledValues[0].label}: ${item.labelledValues[0].value}`
                      : 'No details';

                  const attachmentCount = item.attachments ? item.attachments.length : 0;

                  return (
                    <div
                      key={item.id}
                      onClick={() => setSelectedItemForDetail(item)}
                      className="anchor-card p-3.5 hover:border-[var(--accent-olive)] transition-all cursor-pointer bg-[var(--surface-paper)] hover:bg-[var(--surface-secondary)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 group rounded-lg"
                    >
                      <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        <span className="font-mono text-xs font-medium text-[var(--accent-olive)] bg-[var(--surface-secondary)] px-2.5 py-1 rounded border border-[var(--border-paper)] shrink-0">
                          {itemDateStr}
                        </span>
                        <div className="min-w-0 flex-1">
                          <h4 className="font-mono text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-olive)] transition-colors truncate">
                            {item.title}
                          </h4>
                          <p className="font-sans text-xs text-[var(--text-secondary)] truncate mt-0.5">
                            {previewText}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                        {attachmentCount > 0 && (
                          <span className="font-mono text-[11px] text-[var(--text-secondary)] bg-[var(--surface-secondary)] px-2 py-0.5 rounded border border-[var(--border-paper)] flex items-center gap-1">
                            <Paperclip className="w-3 h-3 text-[var(--accent-olive)]" />
                            <span>{attachmentCount}</span>
                          </span>
                        )}
                        <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* PROPERTIES TAB */}
        {activeTab === 'properties' && allLabelledValues.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3">
            {allLabelledValues.map(({ lv, item }) => (
              <div key={lv.id} className="flex flex-col py-2 border-b border-[var(--border-paper)]/50">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-sans text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider">{lv.label}</span>
                  <span className="font-sans text-[10px] text-[var(--text-secondary)]/60 truncate ml-2">From: {item.title}</span>
                </div>
                <div className="font-mono text-sm text-[var(--text-primary)]">
                  {lv.valueType === 'Long text' ? (
                    <p className="whitespace-pre-wrap">{lv.value}</p>
                  ) : (
                    <p className="truncate">{lv.value}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* DOCUMENTS TAB */}
        {activeTab === 'documents' && allDocuments.length > 0 && (
          <div className="flex flex-col">
            <div className="flex items-center font-sans text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider border-b border-[var(--border-paper)] pb-2 mb-2">
              <div className="flex-[2] min-w-0">File</div>
              <div className="flex-1 min-w-0 hidden sm:block">Source Item</div>
              <div className="w-24 shrink-0 text-right">Size</div>
              <div className="w-24 shrink-0 text-right">Actions</div>
            </div>
            {allDocuments.map(({ attachment, item }) => (
              <div key={attachment.id} className="flex items-center py-2.5 border-b border-[var(--border-paper)]/30 hover:bg-[var(--surface-secondary)] transition-colors -mx-2 px-2 rounded-lg">
                <div className="flex-[2] min-w-0 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                  <span className="font-sans text-sm text-[var(--text-primary)] truncate" title={attachment.originalFilename}>{attachment.originalFilename}</span>
                </div>
                <div className="flex-1 min-w-0 hidden sm:block">
                  <span className="font-sans text-xs text-[var(--text-secondary)] truncate" title={item.title}>{item.title}</span>
                </div>
                <div className="w-24 shrink-0 text-right font-mono text-xs text-[var(--text-secondary)]">
                  {formatFileSize(attachment.size)}
                </div>
                <div className="w-24 shrink-0 flex items-center justify-end gap-2">
                  <button onClick={() => onOpenDocument(attachment)} className="text-[var(--text-secondary)] hover:text-[var(--accent-olive)] p-1 cursor-pointer" title="Preview"><ViewIcon className="w-4 h-4" /></button>
                  <a href={resolveAssetUrl(attachment.url)} download={attachment.originalFilename} target="_blank" rel="noreferrer" className="text-[var(--text-secondary)] hover:text-[var(--accent-olive)] p-1 cursor-pointer" title="Download"><Download className="w-4 h-4" /></a>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* MEDIA TAB */}
        {activeTab === 'media' && allImages.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {allImages.map(({ attachment, item }) => (
              <div
                key={attachment.id}
                className="anchor-card overflow-hidden group hover:border-[var(--accent-olive)] transition-colors flex flex-col"
              >
                <div
                  onClick={() => onOpenImage(attachment)}
                  className="relative aspect-4/3 bg-[var(--surface-secondary)] cursor-pointer overflow-hidden"
                >
                  <img
                    src={resolveAssetUrl(attachment.url)}
                    alt={attachment.originalFilename}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                  <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[#EDEDED]">
                    <ViewIcon className="w-6 h-6" />
                  </div>
                </div>
                <div className="p-3 bg-[var(--surface-paper)] border-t border-[var(--border-paper)] flex flex-col justify-between flex-1">
                  <p className="font-sans text-xs font-medium text-[var(--text-primary)] truncate mb-1" title={attachment.originalFilename}>
                    {attachment.originalFilename}
                  </p>
                  <div className="flex items-center justify-between text-[10px] font-mono text-[var(--text-secondary)]">
                    <span className="truncate">Item: {item.title}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* REMINDERS TAB */}
        {activeTab === 'reminders' && allReminders.length > 0 && (
          <div className="flex flex-col">
            <div className="flex items-center font-sans text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider border-b border-[var(--border-paper)] pb-2 mb-2">
              <div className="flex-[2] min-w-0">Item</div>
              <div className="w-32 shrink-0 text-right">Due Date</div>
            </div>
            {allReminders.map(item => (
              <div key={item.id} onClick={() => setSelectedItemForDetail(item)} className="flex items-center py-2.5 border-b border-[var(--border-paper)]/30 hover:bg-[var(--surface-secondary)] transition-colors cursor-pointer -mx-2 px-2 rounded-lg group">
                <div className="flex-[2] min-w-0 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[var(--danger-rust)] shrink-0" />
                  <span className="font-sans text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-olive)] transition-colors truncate">{item.title}</span>
                </div>
                <div className="w-32 shrink-0 text-right font-mono text-xs text-[var(--danger-rust)] flex items-center justify-end gap-2">
                  <span>{new Date(item.reminderDate!).toLocaleDateString()}</span>
                  <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Item Detail Modal */}
      <ItemDetailModal
        item={selectedItemForDetail}
        recordName={record.name}
        onClose={() => setSelectedItemForDetail(null)}
        onEdit={(it) => onOpenEditItem(it, stagedAttachments)}
        onDelete={(id) => handleDeleteItem(id)}
        onOpenImage={onOpenImage}
        onOpenDocument={onOpenDocument}
      />

    </div>
  );
};
