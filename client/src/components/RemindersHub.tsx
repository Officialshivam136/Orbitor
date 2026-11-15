import React, { useState } from 'react';
import { Reminder } from '../types.js';
import { Clock, Plus, Bell, Check, X, AlertCircle } from 'lucide-react';

interface RemindersHubProps {
  reminders: Reminder[];
  onCreateReminder: (text: string, dueAt: string) => Promise<void>;
  onSnoozeReminder: (id: string, minutes: number) => Promise<void>;
  onCancelReminder: (id: string) => Promise<void>;
  isLoading: boolean;
}

export const RemindersHub: React.FC<RemindersHubProps> = ({
  reminders,
  onCreateReminder,
  onSnoozeReminder,
  onCancelReminder,
  isLoading
}) => {
  const [showModal, setShowModal] = useState(false);
  const [newText, setNewText] = useState('');
  const [newHours, setNewHours] = useState('1');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newText.trim()) return;

    const due = new Date(Date.now() + parseFloat(newHours) * 3600 * 1000).toISOString();
    await onCreateReminder(newText, due);
    setNewText('');
    setShowModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-white mb-1">Scheduled Reminders (PRD Journey D)</h2>
          <p className="text-xs text-slate-400">
            Create, list, snooze, and cancel time-sensitive notifications delivered directly over WhatsApp.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>New Reminder</span>
        </button>
      </div>

      {showModal && (
        <div className="bg-slate-900 border border-emerald-500/40 rounded-2xl p-6 shadow-xl space-y-4">
          <h3 className="text-sm font-bold text-white">Create New Scheduled Reminder</h3>
          <form onSubmit={handleCreate} className="space-y-3">
            <div>
              <label className="text-xs text-slate-400 block mb-1">Reminder Text</label>
              <input
                type="text"
                value={newText}
                onChange={e => setNewText(e.target.value)}
                placeholder="e.g. Call accountant regarding Q4 taxes"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                required
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Due in (Hours from now)</label>
              <input
                type="number"
                min="0.1"
                step="0.5"
                value={newHours}
                onChange={e => setNewHours(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 shadow"
              >
                Save Reminder
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reminders List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {reminders.length === 0 ? (
          <div className="col-span-full bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-500 text-xs">
            No reminders found. Create one above or type "Remind me tomorrow at 10..." in WhatsApp chat!
          </div>
        ) : (
          reminders.map(rem => (
            <div
              key={rem.id}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    rem.status === 'PENDING' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                    rem.status === 'SNOOZED' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' :
                    rem.status === 'DELIVERED' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                    'bg-slate-800 text-slate-400'
                  }`}>
                    {rem.status}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">{rem.id}</span>
                </div>

                <h4 className="text-sm font-semibold text-white leading-snug">{rem.text}</h4>

                <div className="mt-2 text-xs text-slate-400 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-500" />
                  <span>
                    Due: {new Date(rem.due_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                  </span>
                </div>
                {rem.snoozed_until && (
                  <div className="text-[11px] text-blue-400 mt-1">
                    Snoozed until: {new Date(rem.snoozed_until).toLocaleTimeString()}
                  </div>
                )}
              </div>

              {rem.status !== 'CANCELLED' && rem.status !== 'DELIVERED' && (
                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => onSnoozeReminder(rem.id, 15)}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-medium"
                      title="Snooze 15 minutes"
                    >
                      +15m
                    </button>
                    <button
                      onClick={() => onSnoozeReminder(rem.id, 60)}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-medium"
                      title="Snooze 1 hour"
                    >
                      +1h
                    </button>
                  </div>

                  <button
                    onClick={() => onCancelReminder(rem.id)}
                    className="p-1.5 rounded-lg bg-red-950/30 hover:bg-red-950/60 text-red-400 border border-red-800/30 text-[10px] font-medium flex items-center gap-1"
                  >
                    <X className="w-3 h-3" />
                    <span>Cancel</span>
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
