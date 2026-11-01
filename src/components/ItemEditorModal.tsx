import React, { useState, useEffect } from 'react';
import { Item, ItemFormData, LabelledValue, Attachment, ValueType } from '../types';
import { X, Plus, Trash2, Upload, Tag, Bell, Calendar, Paperclip, Check, AlertCircle, Inbox } from 'lucide-react';
import { uploadFiles, resolveAssetUrl } from '../services/api';

interface ItemEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: ItemFormData) => Promise<void>;
  recordId: string;
  recordName?: string;
  initialItem?: Item | null;
  stagedAttachments?: Attachment[];
}

const VALUE_TYPES: ValueType[] = [
  'Text',
  'Long text',
  'Number',
  'Currency',
  'Date',
  'Date and time',
  'Boolean',
  'URL',
  'Masked text',
];

function deriveFreqFromRrule(rrule: string): string {
  const m = /FREQ=(\w+)/.exec(rrule || '');
  return m ? m[1] : '';
}

function deriveIntervalFromRrule(rrule: string): number {
  const m = /INTERVAL=(\d+)/.exec(rrule || '');
  return m ? Number(m[1]) : 1;
}

function buildRrule(freq: string, interval: number, reminderDate: string): string {
  if (!freq || !reminderDate) return '';
  const parts = [`FREQ=${freq}`];
  if (interval > 1) parts.push(`INTERVAL=${interval}`);
  const d = new Date(`${reminderDate}T00:00:00`);
  if (!isNaN(d.getTime())) {
    if (freq === 'MONTHLY') parts.push(`BYMONTHDAY=${d.getDate()}`);
    if (freq === 'YEARLY') {
      parts.push(`BYMONTH=${d.getMonth() + 1}`);
      parts.push(`BYMONTHDAY=${d.getDate()}`);
    }
  }
  return parts.join(';');
}

export const ItemEditorModal: React.FC<ItemEditorModalProps> = ({
  isOpen,
  onClose,
  onSave,
  recordId,
  recordName,
  initialItem,
  stagedAttachments,
}) => {
  const [title, setTitle] = useState('');
  const [occurrenceDate, setOccurrenceDate] = useState('');
  const [description, setDescription] = useState('');
  const [labelledValues, setLabelledValues] = useState<LabelledValue[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [selectedStaged, setSelectedStaged] = useState<Record<string, boolean>>({});
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [reminderDate, setReminderDate] = useState('');
  const [rrule, setRrule] = useState('');
  const [recurrenceFreq, setRecurrenceFreq] = useState('');
  const [recurrenceInterval, setRecurrenceInterval] = useState(1);
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialItem) {
      setTitle(initialItem.title);
      // Format ISO string for datetime-local input
      try {
        const dt = new Date(initialItem.occurrenceDate);
        setOccurrenceDate(dt.toISOString().slice(0, 16));
      } catch {
        setOccurrenceDate(initialItem.occurrenceDate);
      }
      setDescription(initialItem.description || '');
      setLabelledValues(initialItem.labelledValues || []);
      setAttachments(initialItem.attachments || []);
      setTags(initialItem.tags || []);
      setReminderDate(initialItem.reminderDate || '');
      setRrule(initialItem.rrule || '');
      setRecurrenceFreq(deriveFreqFromRrule(initialItem.rrule || ''));
      setRecurrenceInterval(deriveIntervalFromRrule(initialItem.rrule || '') || 1);
    } else {
      setTitle('');
      // Default to current local time ISO
      const now = new Date();
      const nowFormatted = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16);
      setOccurrenceDate(nowFormatted);
      setDescription('');
      setLabelledValues([]);
      setAttachments([]);
      setTags([]);
      setReminderDate('');
      setRrule('');
      setRecurrenceFreq('');
      setRecurrenceInterval(1);
    }
    setSelectedStaged({});
    setError('');
  }, [initialItem, isOpen]);

  // Rebuild the RRULE from the friendly controls (frequency + interval + reminder date).
  const generatedRrule = buildRrule(recurrenceFreq, recurrenceInterval, reminderDate);

  useEffect(() => {
    if (recurrenceFreq && reminderDate) {
      setRrule(generatedRrule);
    }
  }, [recurrenceFreq, recurrenceInterval, reminderDate]);

  if (!isOpen) return null;

  // Add detail / labelled value
  const handleAddLabelledValue = () => {
    const newLv: LabelledValue = {
      id: `lv_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      label: '',
      value: '',
      valueType: 'Text',
    };
    setLabelledValues([...labelledValues, newLv]);
  };

  const handleUpdateLabelledValue = (id: string, field: keyof LabelledValue, val: string) => {
    setLabelledValues(prev =>
      prev.map(lv => (lv.id === id ? { ...lv, [field]: val } : lv))
    );
  };

  const handleRemoveLabelledValue = (id: string) => {
    setLabelledValues(prev => prev.filter(lv => lv.id !== id));
  };

  // Upload attachments
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    try {
      setIsUploading(true);
      setError('');
      const uploaded = await uploadFiles(Array.from(files));
      setAttachments(prev => [...prev, ...uploaded]);
    } catch (err) {
      console.error('Failed to upload file:', err);
      setError('File upload failed. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveAttachment = (id: string) => {
    setAttachments(prev => prev.filter(a => a.id !== id));
  };

  const toggleStaged = (id: string) => {
    setSelectedStaged(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const isStagedSelected = (id: string) => !!selectedStaged[id];

  // Tags
  const handleAddTag = () => {
    const trimmed = tagInput.trim().replace(/^#/, '');
    if (trimmed && !tags.includes(trimmed)) {
      setTags([...tags, trimmed]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(t => t !== tagToRemove));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Item title is required.');
      return;
    }
    if (!occurrenceDate) {
      setError('Occurrence Date and Time is required.');
      return;
    }

    // Filter out completely empty labelled values, then reject incomplete ones
    const cleanedLvs = labelledValues.filter(lv => lv.label.trim() !== '' || lv.value.trim() !== '');
    const incompleteLv = cleanedLvs.find(lv => !lv.label.trim() || !lv.value.trim());
    if (incompleteLv) {
      setError(
        incompleteLv.label.trim()
          ? `Please enter a value for "${incompleteLv.label.trim()}".`
          : 'Each detail needs both a label and a value.'
      );
      return;
    }

    // Merge staged files selected for this item
    const stagedToAttach = (stagedAttachments || [])
      .filter(a => isStagedSelected(a.id))
      .filter(a => !attachments.some(existing => existing.id === a.id));
    const finalAttachments = [...attachments, ...stagedToAttach];

    try {
      setIsSubmitting(true);
      setError('');
      await onSave({
        recordId,
        title: title.trim(),
        occurrenceDate: new Date(occurrenceDate).toISOString(),
        description: description.trim(),
        labelledValues: cleanedLvs,
        attachments: finalAttachments,
        tags,
        reminderDate: reminderDate || undefined,
        rrule: reminderDate ? (rrule || undefined) : undefined,
      });
      onClose();
    } catch (err) {
      console.error('Failed to save item:', err);
      setError('An error occurred while saving item.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs overflow-y-auto">
      <div className="anchor-card w-full max-w-2xl bg-[var(--surface-paper)] p-6 shadow-xl relative animate-in fade-in zoom-in-95 duration-75 ease-out my-8">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-[var(--border-paper)]">
          <div>
            <h2 className="font-mono text-xl font-bold text-[var(--text-primary)]">
              {initialItem ? 'Edit Item' : 'Add New Item'}
            </h2>
            {recordName && (
              <p className="font-mono text-xs text-[var(--accent-olive)] mt-0.5">
                Record: {recordName}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-none hover:bg-[var(--surface-secondary)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-[var(--danger-rust)]/10 border border-[var(--danger-rust)] rounded-none text-xs font-sans text-[var(--danger-rust)] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          
          {/* Title & Date Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block font-sans text-xs font-semibold text-[var(--text-primary)] mb-1">
                Item Title <span className="text-[var(--danger-rust)]">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Weekly Meeting, Invoice #123, Feedback..."
                className="w-full px-3 py-2 anchor-input text-sm font-sans"
              />
            </div>

            <div>
              <label className="block font-sans text-xs font-semibold text-[var(--text-primary)] mb-1">
                Occurrence Date & Time <span className="text-[var(--danger-rust)]">*</span>
              </label>
              <input
                type="datetime-local"
                required
                value={occurrenceDate}
                onChange={(e) => setOccurrenceDate(e.target.value)}
                className="w-full px-2.5 py-2 anchor-input text-xs font-mono"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block font-sans text-xs font-semibold text-[var(--text-primary)] mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Full details, summary of event, context..."
              className="w-full px-3 py-2 anchor-input text-sm font-sans leading-relaxed"
            />
          </div>

          {/* ADD DETAIL: Labelled Values Section */}
          <div className="bg-[var(--surface-secondary)] p-4 rounded-none border border-[var(--border-paper)]">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-sans text-xs font-semibold text-[var(--text-primary)] uppercase tracking-wider">
                  Add Detail (Labelled Values)
                </h3>
                <p className="font-sans text-[11px] text-[var(--text-secondary)]">
                  Add custom attributes like registration number, chassis number, purchase amount, policy ID, etc.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddLabelledValue}
                className="px-2.5 py-1.5 bg-[var(--surface-paper)] border border-[var(--border-paper)] hover:border-[var(--accent-olive)] rounded text-xs font-sans font-medium text-[var(--accent-olive)] flex items-center gap-1 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Detail</span>
              </button>
            </div>

            {labelledValues.length === 0 ? (
              <p className="font-sans text-xs text-[var(--text-secondary)] italic py-2">
                No custom details added yet. Click "Add Detail" above.
              </p>
            ) : (
              <div className="space-y-2.5">
                {labelledValues.map((lv) => (
                  <div key={lv.id} className="flex flex-wrap sm:flex-nowrap items-center gap-2 p-2 bg-[var(--surface-paper)] border border-[var(--border-paper)] rounded-none">
                    <input
                      type="text"
                      value={lv.label}
                      onChange={(e) => handleUpdateLabelledValue(lv.id, 'label', e.target.value)}
                      placeholder="Label (e.g. Serial Number, Cost...)"
                      className="w-full sm:w-1/3 px-2 py-1.5 anchor-input text-xs font-sans"
                    />

                    <select
                      value={lv.valueType}
                      onChange={(e) => handleUpdateLabelledValue(lv.id, 'valueType', e.target.value as ValueType)}
                      className="w-full sm:w-1/4 px-2 py-1.5 anchor-input text-xs font-mono bg-[var(--surface-paper)]"
                    >
                      {VALUE_TYPES.map(vt => (
                        <option key={vt} value={vt}>{vt}</option>
                      ))}
                    </select>

                    {lv.valueType === 'Long text' ? (
                      <textarea
                        rows={2}
                        value={lv.value}
                        onChange={(e) => handleUpdateLabelledValue(lv.id, 'value', e.target.value)}
                        placeholder="Multi-line text value..."
                        className="w-full sm:flex-1 px-2 py-1.5 anchor-input text-xs font-mono"
                      />
                    ) : (
                      <input
                        type={lv.valueType === 'Boolean' ? 'text' : lv.valueType === 'Date' ? 'date' : 'text'}
                        value={lv.value}
                        onChange={(e) => handleUpdateLabelledValue(lv.id, 'value', e.target.value)}
                        placeholder={lv.valueType === 'Boolean' ? 'True / False' : 'Value...'}
                        className="w-full sm:flex-1 px-2 py-1.5 anchor-input text-xs font-mono"
                      />
                    )}

                    <button
                      type="button"
                      onClick={() => handleRemoveLabelledValue(lv.id)}
                      className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--danger-rust)] rounded hover:bg-[var(--danger-rust)]/10 shrink-0"
                      title="Remove detail"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ADD ATTACHMENTS Section */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block font-sans text-xs font-semibold text-[var(--text-primary)]">
                Add Attachments (Images & Documents)
              </label>
              <label className="cursor-pointer font-sans text-xs text-[var(--accent-olive)] hover:underline flex items-center gap-1">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Files</span>
                <input
                  type="file"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                  disabled={isUploading}
                />
              </label>
            </div>

            <div className="border-2 border-dashed border-[var(--border-paper)] rounded-none p-4 bg-[var(--surface-secondary)] text-center hover:border-[var(--accent-olive)] transition-colors relative">
              <input
                type="file"
                multiple
                onChange={handleFileUpload}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                disabled={isUploading}
              />
              <Paperclip className="w-6 h-6 text-[var(--text-secondary)] mx-auto mb-1" />
              <p className="font-sans text-xs text-[var(--text-primary)] font-medium">
                Drag and drop images or documents here, or click to browse
              </p>
              <p className="font-mono text-[10px] text-[var(--text-secondary)] mt-0.5">
                Supports JPG, PNG, PDF, TXT, DOCX, etc. (Up to 25MB)
              </p>
            </div>

            {isUploading && (
              <span className="font-mono text-xs text-[var(--accent-olive)] mt-1.5 block">
                Uploading file(s)...
              </span>
            )}

            {attachments.length > 0 && (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center justify-between p-2 bg-[var(--surface-paper)] border border-[var(--border-paper)] rounded-none text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0 pr-2">
                      {att.isImage ? (
                        <img src={resolveAssetUrl(att.url)} alt={att.originalFilename} className="w-8 h-8 rounded object-cover shrink-0 border border-[var(--border-paper)]" />
                      ) : (
                        <div className="w-8 h-8 rounded bg-[var(--surface-secondary)] border border-[var(--border-paper)] flex items-center justify-center font-mono text-[10px] uppercase font-semibold text-[var(--accent-olive)] shrink-0">
                          {att.originalFilename.split('.').pop() || 'FILE'}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-sans text-xs font-medium text-[var(--text-primary)] truncate">
                          {att.originalFilename}
                        </p>
                        <p className="font-mono text-[10px] text-[var(--text-secondary)]">
                          {(att.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveAttachment(att.id)}
                      className="p-1 text-[var(--text-secondary)] hover:text-[var(--danger-rust)] rounded shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ATTACH FROM STAGING Section */}
          {stagedAttachments && stagedAttachments.length > 0 && (
            <div className="bg-[var(--surface-secondary)] p-4 rounded-none border border-[var(--border-paper)]">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h3 className="font-sans text-xs font-semibold text-[var(--text-primary)] uppercase tracking-wider flex items-center gap-1.5">
                    <Inbox className="w-3.5 h-3.5 text-[var(--accent-olive)]" />
                    Attach from Staging
                  </h3>
                  <p className="font-sans text-[11px] text-[var(--text-secondary)]">
                    Select staged uploads from this record to attach to this item.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const allSelected = stagedAttachments.every(a => isStagedSelected(a.id));
                    const next: Record<string, boolean> = {};
                    if (!allSelected) stagedAttachments.forEach(a => { next[a.id] = true; });
                    setSelectedStaged(next);
                  }}
                  className="px-2.5 py-1.5 bg-[var(--surface-paper)] border border-[var(--border-paper)] hover:border-[var(--accent-olive)] rounded text-xs font-sans font-medium text-[var(--accent-olive)] shrink-0"
                >
                  {stagedAttachments.every(a => isStagedSelected(a.id)) ? 'Clear all' : 'Select all'}
                </button>
              </div>

              <div className="space-y-2">
                {stagedAttachments.map((att) => {
                  const selected = isStagedSelected(att.id);
                  return (
                    <button
                      type="button"
                      key={att.id}
                      onClick={() => toggleStaged(att.id)}
                      className={`w-full flex items-center gap-2.5 p-2 border text-left rounded-none transition-colors ${
                        selected
                          ? 'bg-[var(--surface-paper)] border-[var(--accent-olive)]'
                          : 'bg-[var(--surface-paper)] border-[var(--border-paper)] hover:border-[var(--accent-olive)]'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 shrink-0 rounded-sm border flex items-center justify-center ${
                          selected ? 'bg-[var(--accent-olive)] border-[var(--accent-olive)]' : 'border-[var(--text-secondary)]'
                        }`}
                      >
                        {selected && <Check className="w-3 h-3 text-[#111316]" />}
                      </span>
                      {att.isImage ? (
                        <img src={resolveAssetUrl(att.url)} alt={att.originalFilename} className="w-8 h-8 rounded object-cover shrink-0 border border-[var(--border-paper)]" />
                      ) : (
                        <div className="w-8 h-8 rounded bg-[var(--surface-secondary)] border border-[var(--border-paper)] flex items-center justify-center font-mono text-[10px] uppercase font-semibold text-[var(--accent-olive)] shrink-0">
                          {att.originalFilename.split('.').pop() || 'FILE'}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="font-sans text-xs font-medium text-[var(--text-primary)] truncate">
                          {att.originalFilename}
                        </p>
                        <p className="font-mono text-[10px] text-[var(--text-secondary)]">
                          {(att.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

        {/* Tags & Optional Reminder Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* Tags */}
            <div>
              <label className="block font-sans text-xs font-semibold text-[var(--text-primary)] mb-1">
                Tags
              </label>
              <div className="flex gap-2 mb-2">
                <div className="relative flex-1">
                  <Tag className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-[var(--text-secondary)]" />
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTag();
                      }
                    }}
                    placeholder="Add tag and press Enter..."
                    className="w-full pl-8 pr-2 py-1.5 anchor-input text-xs font-sans"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddTag}
                  className="px-2.5 py-1.5 bg-[var(--surface-secondary)] border border-[var(--border-paper)] rounded text-xs font-sans font-medium text-[var(--text-primary)] hover:bg-[#D9D2C5]/30"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 font-sans text-[11px] px-2 py-0.5 rounded bg-[var(--surface-secondary)] text-[var(--text-primary)] border border-[var(--border-paper)]"
                    >
                      #{tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="text-[var(--text-secondary)] hover:text-[var(--danger-rust)]"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Optional Reminder */}
            <div>
              <label className="block font-sans text-xs font-semibold text-[var(--text-primary)] mb-1">
                Optional Reminder Date
              </label>
              <div className="relative">
                <Bell className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-[var(--text-secondary)]" />
                <input
                  type="date"
                  value={reminderDate}
                  onChange={(e) => setReminderDate(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 anchor-input text-xs font-mono"
                />
              </div>

              {/* Recurrence controls */}
              <div className="mt-2 grid grid-cols-2 gap-2">
                <select
                  value={recurrenceFreq}
                  onChange={(e) => setRecurrenceFreq(e.target.value)}
                  disabled={!reminderDate}
                  className="w-full px-2 py-1.5 anchor-input text-xs font-mono bg-[var(--surface-paper)]"
                >
                  <option value="">Does not repeat</option>
                  <option value="MONTHLY">Monthly</option>
                  <option value="WEEKLY">Weekly</option>
                  <option value="YEARLY">Yearly</option>
                </select>
                <div className="flex items-center gap-1.5">
                  <span className="font-sans text-[10px] text-[var(--text-secondary)]">Every</span>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={recurrenceInterval}
                    onChange={(e) => setRecurrenceInterval(Number(e.target.value) || 1)}
                    disabled={!reminderDate || !recurrenceFreq}
                    className="w-14 px-2 py-1.5 anchor-input text-xs font-mono"
                  />
                </div>
              </div>
              {rrule && (
                <p className="font-mono text-[10px] text-[var(--accent-olive)] mt-1 break-all" title="Recurrence rule (RFC 5545)">
                  RRULE: {rrule}
                </p>
              )}
              <p className="font-sans text-[10px] text-[var(--text-secondary)] mt-1">
                Displays on Home under "Upcoming Reminders" and exports with an RRULE in the .ics feed.
              </p>
            </div>

          </div>

          {/* Action Buttons */}
          <div className="pt-4 border-t border-[var(--border-paper)] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-[var(--border-paper)] rounded-none text-xs font-sans font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isUploading}
              className="px-4 py-2 bg-[var(--accent-olive)] hover:bg-[var(--accent-olive-hover)] text-[#111316] rounded-none text-xs font-sans font-medium flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? 'Saving...' : initialItem ? 'Update Item' : 'Add Item'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};
