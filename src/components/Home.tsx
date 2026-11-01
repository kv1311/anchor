import React, { useState, useEffect } from 'react';
import { Record, Item, Attachment } from '../types';
import { fetchRecords, fetchItems, fetchReminders } from '../services/api';
import { RecordCard } from './RecordCard';
import { ItemCard } from './ItemCard';
import { 
  Search, 
  Plus, 
  Bell, 
  Clock, 
  Layers, 
  Box, 
  Calendar,
  ChevronRight,
  Filter
} from 'lucide-react';

interface HomeProps {
  onSelectRecord: (recordId: string, initialTab?: string) => void;
  onOpenCreateRecord: () => void;
  onOpenSearch: () => void;
  onOpenEditItem: (item: Item) => void;
  onOpenImage: (attachment: Attachment) => void;
  onOpenDocument: (attachment: Attachment) => void;
}

export const Home: React.FC<HomeProps> = ({
  onSelectRecord,
  onOpenCreateRecord,
  onOpenSearch,
  onOpenEditItem,
  onOpenImage,
  onOpenDocument,
}) => {
  const [records, setRecords] = useState<Record[]>([]);
  const [recentItems, setRecentItems] = useState<Item[]>([]);
  const [reminders, setReminders] = useState<Array<{ item: Item; record: Record }>>([]);
  const [loading, setLoading] = useState(true);

  const loadHomeData = async () => {
    try {
      setLoading(true);
      const [recsData, itemsData, remsData] = await Promise.all([
        fetchRecords(undefined),
        fetchItems(undefined, 6),
        fetchReminders(),
      ]);
      setRecords(recsData);
      setRecentItems(itemsData);
      setReminders(remsData);
    } catch (err) {
      console.error('Error loading home data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHomeData();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      
      {/* UPCOMING REMINDERS SECTION */}
      {reminders.length > 0 && (
        <div className="bg-[var(--surface-secondary)] border border-[var(--border-paper)] rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded bg-[var(--warning-amber)]/15 text-[var(--warning-amber)] flex items-center justify-center">
                <Bell className="w-4 h-4" />
              </div>
              <h2 className="font-mono text-lg font-bold text-[var(--text-primary)]">
                Upcoming Reminders
              </h2>
            </div>
            <span className="font-mono text-xs text-[var(--text-secondary)]">
              {reminders.length} scheduled
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {reminders.map(({ item, record }) => (
              <div
                key={item.id}
                onClick={() => onSelectRecord(record.id, 'reminders')}
                className="bg-[var(--surface-paper)] border border-[var(--border-paper)] hover:border-[var(--accent-olive)] p-3 rounded-lg transition-colors cursor-pointer flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[var(--warning-amber)]/10 text-[var(--warning-amber)] border border-[var(--warning-amber)]/30 font-medium">
                      {new Date(item.reminderDate!).toLocaleDateString()}
                    </span>
                    <span className="font-mono text-[10px] text-[var(--text-secondary)] truncate">
                      {record.name}
                    </span>
                  </div>
                  <h4 className="font-mono text-sm font-semibold text-[var(--text-primary)] truncate group-hover:text-[var(--accent-olive)] transition-colors">
                    {item.title}
                  </h4>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* RECENTLY ACCESSED RECORDS SECTION */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[var(--text-primary)] font-mono font-bold tracking-wide">
            Active Records
          </h2>
          <span className="font-mono text-xs text-[var(--text-secondary)]">
            {records.length} {records.length === 1 ? 'record' : 'records'}
          </span>
        </div>

        {loading ? (
          <div className="p-8 text-center font-mono text-xs text-[var(--text-secondary)]">
            Loading records archive...
          </div>
        ) : records.length === 0 ? (
          <div className="anchor-card p-8 text-center bg-[var(--surface-paper)]">
            <Box className="w-10 h-10 text-[var(--text-secondary)] mx-auto mb-2 stroke-1" />
            <p className="text-[var(--text-primary)] font-mono text-lg font-bold">No records found</p>
            <p className="text-[var(--text-secondary)] font-mono mt-1 mb-4">
              Your personal archive is empty. Create your first record.
            </p>
            <button
              onClick={onOpenCreateRecord}
              className="bg-[var(--accent-olive)] text-[var(--bg-paper)] font-mono font-bold uppercase tracking-wider px-4 py-2 border border-transparent hover:bg-[var(--accent-olive-hover)] transition-all duration-75 inline-flex items-center gap-1.5 rounded-none"
            >
              <Plus className="w-4 h-4" />
              <span>Create Record</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {records.map((record) => (
              <RecordCard
                key={record.id}
                record={record}
                onClick={() => onSelectRecord(record.id)}
              />
            ))}
          </div>
        )}
      </div>

      {/* RECENT ITEMS FEED SECTION */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-[var(--accent-olive)]" />
            <h2 className="text-[var(--text-primary)] font-mono font-bold tracking-wide">
            Recent Activity Feed
          </h2>
          </div>
          <span className="font-mono text-xs text-[var(--text-secondary)]">
            Latest items across all records
          </span>
        </div>

        {recentItems.length === 0 ? (
          <div className="anchor-card p-6 text-center bg-[var(--surface-paper)]">
            <p className="font-sans text-xs text-[var(--text-secondary)]">No recent items available.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {recentItems.map((item) => {
              const record = records.find(r => r.id === item.recordId);
              return (
                <ItemCard
                  key={item.id}
                  item={item}
                  recordName={record?.name}
                  onEdit={onOpenEditItem}
                  onOpenImage={onOpenImage}
                  onOpenDocument={onOpenDocument}
                  onNavigateToRecord={onSelectRecord}
                />
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
};
