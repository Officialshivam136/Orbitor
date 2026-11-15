import React, { useState } from 'react';
import { MemoryItem } from '../types.js';
import { Brain, Trash2, Plus, Download, ShieldAlert, CheckCircle2, Lock } from 'lucide-react';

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
  const [showPurgeConfirm, setShowPurgeConfirm] = useState(false);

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
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-extrabold text-white mb-1">User Memory & Privacy Controls</h2>
          <p className="text-xs text-zinc-400 max-w-2xl leading-relaxed">
            Project Orbit adheres to strict data minimization and transparency. All remembered facts are 100% user-visible, editable, and cryptographically purgeable upon request (PRD Section 4 P1 & FR-09).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onExportData}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold border border-zinc-700 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Export Data (FR-09)</span>
          </button>

          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-bold shadow transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Add Fact / Preference</span>
          </button>
        </div>
      </div>

      {showAddModal && (
        <div className="bg-zinc-900 border border-zinc-700 rounded-3xl p-6 shadow-2xl space-y-4 max-w-xl mx-auto">
          <h3 className="text-sm font-bold text-white">Add Stored Preference or Fact</h3>
          <form onSubmit={handleAdd} className="space-y-3.5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="text-xs text-zinc-400 block mb-1">Category</label>
                <select
                  value={newCategory}
                  onChange={e => setNewCategory(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-zinc-500"
                >
                  <option value="PREFERENCE">PREFERENCE</option>
                  <option value="CONTACT">CONTACT</option>
                  <option value="LOCATION">LOCATION</option>
                  <option value="WORK">WORK</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="text-xs text-zinc-400 block mb-1">Fact Key</label>
                <input
                  type="text"
                  value={newKey}
                  onChange={e => setNewKey(e.target.value)}
                  placeholder="e.g. favorite_coffee"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-zinc-500 font-mono"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-xs text-zinc-400 block mb-1">Fact Value</label>
              <textarea
                value={newValue}
                onChange={e => setNewValue(e.target.value)}
                placeholder="e.g. Oat milk latte from Blue Tokai"
                rows={2}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-zinc-500"
                required
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 text-xs hover:bg-zinc-750 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="px-5 py-2 rounded-xl bg-zinc-100 text-zinc-950 text-xs font-bold hover:bg-white shadow"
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
          <div className="col-span-full py-12 text-center text-zinc-500 text-xs bg-zinc-900 border border-zinc-800 rounded-3xl">
            No memories remembered yet. Tell Orbit your preferences in WhatsApp chat!
          </div>
        ) : (
          memories.map(mem => (
            <div
              key={mem.id}
              className="bg-zinc-900 border border-zinc-800 rounded-3xl p-5 shadow-xl hover:border-zinc-700 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-[10px] text-zinc-300 font-bold uppercase tracking-wider bg-zinc-800 px-2.5 py-0.5 rounded-lg border border-zinc-700">
                    {mem.category}
                  </span>
                  <button
                    onClick={() => onDeleteMemory(mem.id)}
                    className="text-zinc-500 hover:text-rose-400 transition-colors p-1"
                    title="Delete this fact"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="text-xs font-mono font-bold text-zinc-200 mb-1.5">
                  {mem.key}
                </div>

                <div className="text-xs text-zinc-300 bg-zinc-950 p-3 rounded-2xl border border-zinc-800/80 leading-relaxed">
                  {mem.value}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-zinc-800/80 flex items-center justify-between text-[10px] text-zinc-500 font-mono">
                <span>Source: {mem.source}</span>
                <span>{new Date(mem.created_at).toLocaleDateString()}</span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Danger Zone: Account Purge */}
      <div className="bg-rose-950/20 border border-rose-900/30 rounded-3xl p-6 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-rose-300 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-400" />
            <span>Right to be Forgotten (GDPR / CCPA Erasure)</span>
          </h3>
          <p className="text-xs text-zinc-400 mt-1 max-w-xl">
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
          className="px-4 py-2 rounded-xl bg-rose-600/80 hover:bg-rose-600 text-white font-bold text-xs shadow-md transition-all active:scale-95 shrink-0"
        >
          Purge All Data
        </button>
      </div>
    </div>
  );
};
