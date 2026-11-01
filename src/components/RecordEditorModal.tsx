import React, { useState, useEffect } from 'react';
import { Record, RecordFormData } from '../types';
import { X, Tag, Image, Plus, Upload } from 'lucide-react';
import { uploadFiles, fetchRecordById, resolveAssetUrl } from '../services/api';

interface RecordEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: RecordFormData) => Promise<void>;
  initialRecord?: Record | null;
}

export const RecordEditorModal: React.FC<RecordEditorModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialRecord,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [properties, setProperties] = useState<Array<{id?: string, label: string, value: string, isMasked?: boolean}>>([]);

  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');


  useEffect(() => {
    if (initialRecord) {
      setName(initialRecord.name || '');
      setDescription(initialRecord.description || '');
      setTags(initialRecord.tags || []);
      setCoverImage(initialRecord.coverImage || '');

      const initialProps = initialRecord.properties || [];
      setProperties(initialProps.map(p => ({ id: p.id, label: p.label, value: p.value, isMasked: p.valueType === 'Masked text' })));
      
      if (initialRecord.id) {
         fetchRecordById(initialRecord.id).then(fullRecord => {
            if (fullRecord && fullRecord.properties) {
               const freshProps = fullRecord.properties;
               setProperties(freshProps.map((p: any) => ({ id: p.id, label: p.label, value: p.value, isMasked: p.valueType === 'Masked text' })));
            }
         }).catch(err => console.error('Failed to fetch full record', err));
      }
    } else {
      setName('');
      setDescription('');
      setTags([]);
      setCoverImage('');
      setProperties([]);
    }
    setError('');
  }, [initialRecord, isOpen]);


  if (!isOpen) return null;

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

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    try {
      setIsUploading(true);
      const attachments = await uploadFiles(Array.from(files));
      if (attachments.length > 0) {
        setCoverImage(attachments[0].url);
      }
    } catch (err) {
      console.error('Failed to upload cover image:', err);
      setError('Failed to upload cover image. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Record Name is required.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError('');
const finalProps: any[] = properties.filter(p => p.label.trim() && p.value.trim()).map(p => ({
        id: p.id || '',
        label: p.label.trim(),
        value: p.value.trim(),
        valueType: p.isMasked ? 'Masked text' : 'Text'
      }));

      await onSave({
        name: name.trim(),
        description: description.trim(),
        tags,
        coverImage,
        properties: finalProps
      });
      onClose();
    } catch (err) {
      console.error('Failed to save record:', err);
      setError('An error occurred while saving. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs overflow-y-auto">
      <div className="anchor-card w-full max-w-lg bg-[var(--surface-paper)] p-6 shadow-xl relative animate-in fade-in zoom-in-95 duration-75 ease-out my-8">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-[var(--border-paper)]">
          <h2 className="font-mono text-xl font-bold text-[var(--text-primary)]">
            {initialRecord ? 'Edit Record' : 'Create New Record'}
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-none hover:bg-[var(--surface-secondary)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-[var(--danger-rust)]/10 border border-[var(--danger-rust)] rounded-none text-xs font-sans text-[var(--danger-rust)]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Record Name */}
          <div>
            <label className="block font-sans text-xs font-semibold text-[var(--text-primary)] mb-1">
              Record Name <span className="text-[var(--danger-rust)]">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Project Alpha, Yearly Taxes, Work Laptop..."
              className="w-full px-3 py-2 anchor-input text-sm font-sans"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block font-sans text-xs font-semibold text-[var(--text-primary)] mb-1">
              Description (Optional)
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief overview of what this record archives..."
              className="w-full px-3 py-2 anchor-input text-sm font-sans leading-relaxed"
            />
          </div>

          {/* Tags Input */}
          <div>
            <label className="block font-sans text-xs font-semibold text-[var(--text-primary)] mb-1">
              Tags (Optional)
            </label>
            <div className="flex gap-2 mb-2">
              <div className="relative flex-1">
                <Tag className="w-4 h-4 absolute left-2.5 top-2.5 text-[var(--text-secondary)]" />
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
                  className="w-full pl-8 pr-3 py-2 anchor-input text-xs font-sans"
                />
              </div>
              <button
                type="button"
                onClick={handleAddTag}
                className="px-3 py-2 bg-[var(--surface-secondary)] border border-[var(--border-paper)] rounded-none text-xs font-sans font-medium text-[var(--text-primary)] hover:bg-[#D9D2C5]/30 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 font-sans text-xs px-2.5 py-0.5 rounded-none bg-[var(--surface-secondary)] text-[var(--text-primary)] border border-[var(--border-paper)]"
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      className="text-[var(--text-secondary)] hover:text-[var(--danger-rust)] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Cover Image */}
          <div>
            <label className="block font-sans text-xs font-semibold text-[var(--text-primary)] mb-1">
              Cover Image (Optional)
            </label>
            <div className="flex items-center gap-3">
              {coverImage ? (
                <div className="relative w-16 h-16 rounded-none border border-[var(--border-paper)] overflow-hidden shrink-0">
                  <img src={resolveAssetUrl(coverImage)} alt="Cover preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setCoverImage('')}
                    className="absolute top-0 right-0 p-1 bg-black/60 text-[#EDEDED] rounded-none cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <label className="w-16 h-16 rounded-none border border-dashed border-[var(--border-paper)] bg-[var(--surface-secondary)] hover:border-[var(--accent-olive)] flex flex-col items-center justify-center cursor-pointer text-[var(--text-secondary)] shrink-0">
                  <Image className="w-5 h-5 mb-0.5" />
                  <span className="text-[9px] font-mono">Upload</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCoverUpload}
                    className="hidden"
                    disabled={isUploading}
                  />
                </label>
              )}

              <input
                type="url"
                value={coverImage}
                onChange={(e) => setCoverImage(e.target.value)}
                placeholder="Or paste image URL here..."
                className="flex-1 px-3 py-2 anchor-input text-xs font-mono"
              />
            </div>
            {isUploading && <span className="text-[11px] font-mono text-[var(--accent-olive)] mt-1 block">Uploading image...</span>}
          </div>



          {/* Dynamic Property Builder */}
          <div className="pt-2">
            <label className="block font-sans text-xs font-semibold text-[var(--text-primary)] mb-2 uppercase tracking-wider">
              Technical Specifications & Properties
            </label>
            <div className="space-y-2 mb-3">
              {properties.map((prop, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <input
                    type="text"
                    value={prop.label}
                    onChange={(e) => {
                      const newProps = [...properties];
                      newProps[idx].label = e.target.value;
                      setProperties(newProps);
                    }}
                    placeholder="Key (e.g. IFSC Code)"
                    className="w-1/3 px-2 py-1.5 anchor-input text-xs font-mono"
                  />
                  <div className="flex-1 flex flex-col gap-1">
                    <input
                      type={prop.isMasked ? "password" : "text"}
                      value={prop.value}
                      onChange={(e) => {
                        const newProps = [...properties];
                        newProps[idx].value = e.target.value;
                        setProperties(newProps);
                      }}
                      placeholder="Value"
                      className="w-full px-2 py-1.5 anchor-input text-xs font-mono"
                    />
                    <label className="flex items-center gap-1.5 text-[9px] text-[var(--text-secondary)] font-mono uppercase cursor-pointer self-start">
                      <input
                        type="checkbox"
                        checked={prop.isMasked}
                        onChange={(e) => {
                          const newProps = [...properties];
                          newProps[idx].isMasked = e.target.checked;
                          setProperties(newProps);
                        }}
                        className="rounded-none border-[var(--border-paper)] bg-[var(--surface-secondary)] accent-[var(--accent-olive)] cursor-pointer"
                      />
                      Masked / Sensitive
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const newProps = [...properties];
                      newProps.splice(idx, 1);
                      setProperties(newProps);
                    }}
                    className="px-2 py-1.5 text-[9px] font-mono border border-[var(--border-paper)] text-[var(--danger-rust)] hover:bg-[var(--danger-rust)]/10 transition-colors"
                  >
                    [×] REMOVE
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setProperties([...properties, { label: '', value: '', isMasked: false }]);
              }}
              className="bg-[var(--surface-secondary)] text-[var(--text-primary)] border border-[var(--border-paper)] font-mono text-xs px-3 py-1.5 hover:border-[var(--text-secondary)] transition-colors cursor-pointer"
            >
              + ADD PROPERTY
            </button>
          </div>

          {/* Action Buttons */}
          <div className="pt-4 border-t border-[var(--border-paper)] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-[var(--border-paper)] rounded-none text-xs font-sans font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isUploading}
              className="px-4 py-2 bg-[var(--accent-olive)] hover:bg-[var(--accent-olive-hover)] text-[#111316] rounded-none text-xs font-sans font-medium flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? 'Saving...' : initialRecord ? 'Update Record' : 'Create Record'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};
