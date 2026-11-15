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
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-white mb-1">User Memory & Privacy Controls</h2>
          <p className="text-xs text-slate-400">
            Project Orbit adheres to strict data minimization and transparency. All remembered facts are 100% user-visible and editable (PRD Section 4 P1 & FR-09).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onExportData}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Export Data (FR-09)</span>
          </button>

          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Fact / Preference</span>
          </button>
        </div>
      </div>

      {showAddModal && (
        <div className="bg-slate-900 border border-emerald-500/40 rounded-2xl p-6 shadow-xl space-y-4">
          <h3 className="text-sm font-bold text-white">Add Stored Preference or Fact</h3>
          <form onSubmit={handleAdd} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Category</label>
                <select
                  value={newCategory}
                  onChange={e => setNewCategory(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="PREFERENCE">PREFERENCE</option>
                  <option value="CONTACT">CONTACT</option>
                  <option value="CONSTRAINT">CONSTRAINT</option>
                  <option value="NOTE">NOTE</option>
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">Key / Attribute</label>
                <input
                  type="text"
                  value={newKey}
                  onChange={e => setNewKey(e.target.value)}
                  placeholder="e.g. preferred_airline"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">Value</label>
                <input
                  type="text"
                  value={newValue}
                  onChange={e => setNewValue(e.target.value)}
                  placeholder="e.g. Delta, morning flights"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 shadow"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Memory Items Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-sm text-white">
            <Brain className="w-4 h-4 text-emerald-400" />
            <span>Active In-Memory Knowledge Items ({memories.length})</span>
          </div>
          <span className="text-xs text-slate-400">No hidden sensitive inference</span>
        </div>

        <div className="divide-y divide-slate-800/80">
          {memories.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No memory items stored. Add your preferences above!
            </div>
          ) : (
            memories.map(mem => (
              <div key={mem.id} className="p-4 flex items-center justify-between hover:bg-slate-850/50 transition-colors">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                      {mem.category}
                    </span>
                    <span className="text-xs font-mono font-bold text-emerald-400">{mem.key}</span>
                  </div>
                  <div className="text-xs text-slate-200">{mem.value}</div>
                  <div className="text-[10px] text-slate-500 font-mono">
                    Source: {mem.source} • Added: {new Date(mem.created_at).toLocaleDateString()}
                  </div>
                </div>

                <button
                  onClick={() => onDeleteMemory(mem.id)}
                  disabled={isLoading}
                  className="p-2 rounded-lg bg-red-950/20 hover:bg-red-950/50 text-red-400 border border-red-800/30 transition-colors"
                  title="Delete this fact"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* GDPR / DPDP Right to be Forgotten Deletion Card */}
      <div className="bg-red-950/20 border border-red-900/50 rounded-2xl p-6 shadow-lg space-y-3">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-red-300">Right to be Forgotten & Total Data Deletion (FR-09)</h3>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              In full compliance with India's DPDP Act, GDPR, and Project Orbit security standards, you can permanently erase your user profile, conversations, connected integrations, and memory items in one step.
            </p>
          </div>
        </div>

        {showPurgeConfirm ? (
          <div className="pt-2 flex items-center gap-3">
            <span className="text-xs text-red-400 font-semibold">Are you certain? This action is irreversible.</span>
            <button
              onClick={() => {
                onPurgeAccount();
                setShowPurgeConfirm(false);
              }}
              disabled={isLoading}
              className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-xs shadow"
            >
              Confirm Complete Deletion
            </button>
            <button
              onClick={() => setShowPurgeConfirm(false)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            onClick={() => setShowPurgeConfirm(true)}
            className="px-4 py-2 rounded-xl bg-red-950/50 hover:bg-red-900/40 text-red-300 border border-red-800/50 text-xs font-semibold transition-colors"
          >
            Purge All My Data & Integrations
          </button>
        )}
      </div>
    </div>
  );
};
