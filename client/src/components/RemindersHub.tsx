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
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-extrabold text-white mb-1">Scheduled Reminders (PRD Journey D)</h2>
          <p className="text-xs text-zinc-400">
            Create, list, snooze, and cancel time-sensitive notifications delivered directly over WhatsApp.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 font-bold text-xs shadow-md transition-all active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>New Reminder</span>
        </button>
      </div>

      {showModal && (
        <div className="bg-zinc-900 border border-zinc-700 rounded-3xl p-6 shadow-2xl space-y-4 max-w-lg mx-auto">
          <h3 className="text-sm font-bold text-white">Create New Scheduled Reminder</h3>
          <form onSubmit={handleCreate} className="space-y-3.5">
            <div>
              <label className="text-xs text-zinc-400 block mb-1">Reminder Text</label>
              <input
                type="text"
                value={newText}
                onChange={e => setNewText(e.target.value)}
                placeholder="e.g. Call accountant regarding Q4 taxes"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-zinc-500"
                required
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400 block mb-1">Due in (Hours from now)</label>
              <input
                type="number"
                min="0.1"
                step="0.5"
                value={newHours}
                onChange={e => setNewHours(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-zinc-500"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 text-xs hover:bg-zinc-700 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="px-5 py-2 rounded-xl bg-zinc-100 text-zinc-950 text-xs font-bold hover:bg-white shadow"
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
          <div className="col-span-full py-12 text-center text-zinc-500 text-xs bg-zinc-900 border border-zinc-800 rounded-3xl">
            No reminders scheduled. Use WhatsApp chat or click New Reminder above!
          </div>
        ) : (
          reminders.map(rem => {
            const isDelivered = rem.status === 'DELIVERED';
            const isPending = rem.status === 'PENDING';
            const dueDate = new Date(rem.due_at);

            return (
              <div
                key={rem.id}
                className={`p-5 rounded-3xl border transition-all ${
                  isPending
                    ? 'bg-zinc-900 border-zinc-800 hover:border-zinc-700 shadow-xl'
                    : 'bg-zinc-950/60 border-zinc-850 opacity-60'
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-zinc-300" />
                    <span className="font-mono text-[10px] text-zinc-400">{rem.id}</span>
                  </div>
                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                    isPending ? 'bg-zinc-800 text-zinc-200 border border-zinc-700' :
                    isDelivered ? 'bg-zinc-800 text-zinc-400' : 'bg-rose-950/30 text-rose-300'
                  }`}>
                    {rem.status}
                  </span>
                </div>

                <div className="text-xs font-bold text-white mb-2 leading-relaxed">
                  {rem.text}
                </div>

                <div className="text-[11px] text-zinc-400 font-mono mb-4">
                  Due: {dueDate.toLocaleTimeString()} ({dueDate.toLocaleDateString()})
                </div>

                {isPending && (
                  <div className="flex items-center gap-2 pt-2 border-t border-zinc-800/80">
                    <button
                      onClick={() => onSnoozeReminder(rem.id, 15)}
                      disabled={isLoading}
                      className="flex-1 py-1.5 px-2 rounded-xl bg-zinc-800 hover:bg-zinc-750 text-zinc-300 text-[11px] font-semibold transition-all border border-zinc-700/60"
                    >
                      Snooze 15m
                    </button>
                    <button
                      onClick={() => onCancelReminder(rem.id)}
                      disabled={isLoading}
                      className="py-1.5 px-2.5 rounded-xl bg-zinc-800 hover:bg-rose-950/40 text-zinc-400 hover:text-rose-300 text-[11px] font-semibold transition-all border border-zinc-700/60"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
