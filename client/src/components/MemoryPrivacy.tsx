import React, { useState } from 'react';
import { MemoryItem } from '../types.js';
import { Trash2, Plus, Download, ShieldAlert } from 'lucide-react';

interface MemoryPrivacyProps {
  memories: MemoryItem[];
  onAddMemory: (key: string, value: string, category: string) => Promise<void>;
  onDeleteMemory: (id: string) => Promise<void>;
  onExportData: () => Promise<void>;
  onPurgeAccount: () => Promise<void>;
  isLoading: boolean;
}

export const MemoryPrivacy: React.FC<MemoryPrivacyProps> = ({
  memories,
  onAddMemory,
  onDeleteMemory,
  onExportData,
  onPurgeAccount,
  isLoading
}) => {
  const [newKey, setNewKey] = useState('');
  const [newValue, setNewValue] = useState('');
  const [newCategory, setNewCategory] = useState('PREFERENCE');
  const [showAddModal, setShowAddModal] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKey.trim() || !newValue.trim()) return;
    await onAddMemory(newKey, newValue, newCategory);
    setNewKey('');
    setNewValue('');
    setShowAddModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Privacy Overview Card */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-extrabold text-slate-900 mb-1">User Memory & Privacy Controls</h2>
          <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
            Project Orbit adheres to strict data minimization and transparency. All remembered facts are 100% user-visible, editable, and cryptographically purgeable upon request (PRD Section 4 P1 & FR-09).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onExportData}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-200 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Export Data (FR-09)</span>
          </button>

          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Add Fact / Preference</span>
          </button>
        </div>
      </div>

      {showAddModal && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl space-y-4 max-w-xl mx-auto text-slate-900">
          <h3 className="text-sm font-bold text-slate-900">Add Stored Preference or Fact</h3>
          <form onSubmit={handleAdd} className="space-y-3.5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="text-xs text-slate-600 block mb-1">Category</label>
                <select
                  value={newCategory}
                  onChange={e => setNewCategory(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                >
                  <option value="PREFERENCE">PREFERENCE</option>
                  <option value="CONTACT">CONTACT</option>
                  <option value="LOCATION">LOCATION</option>
                  <option value="WORK">WORK</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="text-xs text-slate-600 block mb-1">Fact Key</label>
                <input
                  type="text"
                  value={newKey}
                  onChange={e => setNewKey(e.target.value)}
                  placeholder="e.g. favorite_coffee"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-slate-400 font-mono"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-xs text-slate-600 block mb-1">Fact Value</label>
              <textarea
                value={newValue}
                onChange={e => setNewValue(e.target.value)}
                placeholder="e.g. Oat milk latte from Blue Tokai"
                rows={2}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                required
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs hover:bg-slate-200 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 shadow-xs"
              >
                Store Fact
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Memory Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {memories.length === 0 ? (
          <div className="col-span-full py-12 text-center text-slate-400 text-xs bg-white border border-slate-200 rounded-3xl">
            No memories remembered yet. Tell Orbit your preferences in WhatsApp chat!
          </div>
        ) : (
          memories.map(mem => (
            <div
              key={mem.id}
              className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs hover:border-slate-300 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-[10px] text-slate-700 font-bold uppercase tracking-wider bg-slate-100 px-2.5 py-0.5 rounded-lg border border-slate-200">
                    {mem.category}
                  </span>
                  <button
                    onClick={() => onDeleteMemory(mem.id)}
                    className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                    title="Delete this fact"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="text-xs font-mono font-bold text-slate-900 mb-1.5">
                  {mem.key}
                </div>

                <div className="text-xs text-slate-700 bg-slate-50 p-3 rounded-2xl border border-slate-200 leading-relaxed">
                  {mem.value}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                <span>Source: {mem.source}</span>
                <span>{new Date(mem.created_at).toLocaleDateString()}</span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Danger Zone: Account Purge */}
      <div className="bg-rose-50 border border-rose-200 rounded-3xl p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-rose-800 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600" />
            <span>Right to be Forgotten (GDPR / CCPA Erasure)</span>
          </h3>
          <p className="text-xs text-rose-700 mt-1 max-w-xl">
            Permanently delete all conversation transcripts, stored memories, scheduled reminders, and task history across all nodes.
          </p>
        </div>

        <button
          onClick={() => {
            if (confirm('Are you absolutely sure you want to permanently erase all account data? This cannot be undone.')) {
              onPurgeAccount();
            }
          }}
          disabled={isLoading}
          className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs transition-all active:scale-95 shrink-0"
        >
          Purge All Data
        </button>
      </div>
    </div>
  );
};
