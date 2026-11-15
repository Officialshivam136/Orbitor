import React, { useState } from 'react';
import { Task, TaskStatus, RiskLevel } from '../types.js';
import { CheckCircle2, Clock, AlertTriangle, ShieldCheck, ArrowRight, XCircle, Info, RefreshCw, GitCommit, ChevronRight, Terminal } from 'lucide-react';

interface TaskTrackerProps {
  tasks: Task[];
  onRefresh: () => void;
}

const STATE_FLOW: TaskStatus[] = [
  'RECEIVED',
  'UNDERSTANDING',
  'PLANNED',
  'AWAITING_APPROVAL',
  'RUNNING',
  'COMPLETED'
];

export const TaskTracker: React.FC<TaskTrackerProps> = ({ tasks, onRefresh }) => {
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(tasks[0]?.id || null);

  const selectedTask = tasks.find(t => t.id === selectedTaskId) || tasks[0];

  const getRiskBadge = (risk: RiskLevel) => {
    switch (risk) {
      case 'HIGH':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">HIGH RISK</span>;
      case 'MEDIUM':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">MEDIUM RISK</span>;
      case 'LOW':
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-zinc-800 text-zinc-300 border border-zinc-700">LOW RISK</span>;
    }
  };

  const getStatusBadge = (status: TaskStatus) => {
    switch (status) {
      case 'COMPLETED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-zinc-800 text-zinc-100 border border-zinc-700 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5" /> Completed</span>;
      case 'AWAITING_APPROVAL':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1.5 animate-pulse"><Clock className="w-3.5 h-3.5" /> Awaiting Consent</span>;
      case 'RUNNING':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-500/20 text-sky-300 border border-sky-500/30 flex items-center gap-1.5"><RefreshCw className="w-3.5 h-3.5 animate-spin" /> In Progress</span>;
      case 'REJECTED':
      case 'FAILED':
      case 'DENIED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/30 flex items-center gap-1.5"><XCircle className="w-3.5 h-3.5" /> {status}</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-zinc-800 text-zinc-400">{status}</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Overview Stats Header */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-5 shadow-lg">
          <div className="text-[10px] text-zinc-400 uppercase font-mono tracking-wider">Total Orchestrated Tasks</div>
          <div className="text-2xl font-black text-white mt-1.5">{tasks.length}</div>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-5 shadow-lg">
          <div className="text-[10px] text-amber-400 uppercase font-mono tracking-wider">Awaiting Human Consent</div>
          <div className="text-2xl font-black text-amber-400 mt-1.5">
            {tasks.filter(t => t.status === 'AWAITING_APPROVAL').length}
          </div>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-5 shadow-lg">
          <div className="text-[10px] text-zinc-300 uppercase font-mono tracking-wider">Completed & Verified</div>
          <div className="text-2xl font-black text-white mt-1.5">
            {tasks.filter(t => t.status === 'COMPLETED').length}
          </div>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-5 shadow-lg">
          <div className="text-[10px] text-rose-400 uppercase font-mono tracking-wider">Blocked / Contained</div>
          <div className="text-2xl font-black text-rose-400 mt-1.5">
            {tasks.filter(t => t.status === 'REJECTED' || t.status === 'DENIED' || t.status === 'FAILED').length}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Task List */}
        <div className="lg:col-span-5 bg-zinc-900 border border-zinc-800 rounded-3xl p-5 shadow-xl space-y-3.5">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <span>Task Execution History</span>
            </h3>
            <button
              onClick={onRefresh}
              className="p-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors"
              title="Refresh tasks"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2.5 max-h-[580px] overflow-y-auto pr-1">
            {tasks.length === 0 ? (
              <div className="text-center py-10 text-xs text-zinc-500">
                No tasks executed yet. Send a message in WhatsApp chat to start!
              </div>
            ) : (
              tasks.map(t => (
                <div
                  key={t.id}
                  onClick={() => setSelectedTaskId(t.id)}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                    selectedTask?.id === t.id
                      ? 'bg-zinc-800 border-zinc-600 shadow-md ring-1 ring-white/10'
                      : 'bg-zinc-950/70 border-zinc-850 hover:bg-zinc-800/60 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-[11px] text-zinc-400">{t.id}</span>
                    {getStatusBadge(t.status)}
                  </div>
                  <div className="text-xs font-bold text-zinc-100 line-clamp-1">
                    {t.plan?.summary || t.intent}
                  </div>
                  <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-zinc-800/80 text-[11px] text-zinc-400">
                    <div>{getRiskBadge(t.risk)}</div>
                    <div className="font-mono">{new Date(t.created_at).toLocaleTimeString()}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Selected Task Details & DAG Visualizer */}
        <div className="lg:col-span-7 space-y-4">
          {selectedTask ? (
            <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-xl space-y-6">
              {/* Task Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-800">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-extrabold text-white">{selectedTask.plan?.summary || selectedTask.intent}</h2>
                    {getRiskBadge(selectedTask.risk)}
                  </div>
                  <div className="text-xs text-zinc-400 mt-1.5 flex items-center gap-3 font-mono">
                    <span>Task ID: <code className="text-zinc-300">{selectedTask.id}</code></span>
                    <span>•</span>
                    <span>Corr: <code className="text-zinc-300">{selectedTask.correlation_id}</code></span>
                  </div>
                </div>
                <div>{getStatusBadge(selectedTask.status)}</div>
              </div>

              {/* State Machine Step Progression Visualizer */}
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-3 font-mono">
                  State Machine DAG Flow
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                  {STATE_FLOW.map((state, idx) => {
                    const currentIndex = STATE_FLOW.indexOf(selectedTask.status);
                    const isDone = currentIndex > idx || selectedTask.status === 'COMPLETED';
                    const isCurrent = selectedTask.status === state;
                    const isFailed = (selectedTask.status === 'REJECTED' || selectedTask.status === 'DENIED' || selectedTask.status === 'FAILED') && idx >= currentIndex;

                    return (
                      <div
                        key={state}
                        className={`p-2.5 rounded-xl border text-center transition-all ${
                          isCurrent
                            ? 'bg-zinc-100 text-zinc-950 font-bold border-white shadow-md'
                            : isDone
                            ? 'bg-zinc-800/80 text-zinc-200 border-zinc-700'
                            : isFailed
                            ? 'bg-rose-950/20 text-rose-400 border-rose-900/40'
                            : 'bg-zinc-950/60 text-zinc-600 border-zinc-800'
                        }`}
                      >
                        <div className="text-[9px] font-mono uppercase tracking-wider">{idx + 1}</div>
                        <div className="text-[10px] truncate mt-0.5 font-medium">{state.replace('_', ' ')}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Multi-Tool Execution DAG Steps */}
              <div className="space-y-3">
                <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 font-mono">
                  Planned DAG Tool Steps ({selectedTask.steps.length})
                </div>

                <div className="space-y-2.5">
                  {selectedTask.steps.map((step, idx) => (
                    <div
                      key={step.id}
                      className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-2 hover:border-zinc-700 transition-all"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-lg bg-zinc-800 text-zinc-300 font-mono text-[10px] font-bold flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <span className="font-bold text-white font-mono">{step.tool_name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          {step.requires_approval && (
                            <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                              Requires Approval
                            </span>
                          )}
                          <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                            step.status === 'COMPLETED' ? 'bg-zinc-800 text-zinc-200 border border-zinc-700' :
                            step.status === 'RUNNING' ? 'bg-sky-500/20 text-sky-300' :
                            step.status === 'FAILED' ? 'bg-rose-500/20 text-rose-300' : 'bg-zinc-900 text-zinc-500'
                          }`}>
                            {step.status}
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-zinc-400">{step.description}</p>

                      {step.provider_reference && (
                        <div className="flex items-center gap-2 text-[11px] font-mono text-zinc-300 bg-zinc-900/90 p-2 rounded-xl border border-zinc-800">
                          <ShieldCheck className="w-3.5 h-3.5 text-zinc-300 shrink-0" />
                          <span>Provider Verified ID: <code className="text-white font-bold">{step.provider_reference}</code></span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-12 text-center text-zinc-500 text-xs">
              Select a task on the left to inspect its state machine and tool execution DAG.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
