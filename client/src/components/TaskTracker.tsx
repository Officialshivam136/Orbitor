import React, { useState } from 'react';
import { Task, TaskStatus, RiskLevel } from '../types.js';
import { CheckCircle2, Clock, AlertTriangle, ShieldCheck, ArrowRight, XCircle, Info, RefreshCw } from 'lucide-react';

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
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-500/20 text-red-400 border border-red-500/30">HIGH RISK</span>;
      case 'MEDIUM':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">MEDIUM RISK</span>;
      case 'LOW':
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">LOW RISK</span>;
    }
  };

  const getStatusBadge = (status: TaskStatus) => {
    switch (status) {
      case 'COMPLETED':
        return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Completed</span>;
      case 'AWAITING_APPROVAL':
        return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1 animate-pulse"><Clock className="w-3 h-3" /> Awaiting Approval</span>;
      case 'RUNNING':
        return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-300 border border-blue-500/30 flex items-center gap-1"><RefreshCw className="w-3 h-3 animate-spin" /> Running</span>;
      case 'REJECTED':
      case 'FAILED':
      case 'DENIED':
        return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-red-500/20 text-red-300 border border-red-500/30 flex items-center gap-1"><XCircle className="w-3 h-3" /> {status}</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-700 text-slate-300">{status}</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Overview stats header */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400 uppercase font-semibold">Total Executable Tasks</div>
          <div className="text-2xl font-bold text-white mt-1">{tasks.length}</div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-amber-400 uppercase font-semibold">Awaiting Approval</div>
          <div className="text-2xl font-bold text-amber-400 mt-1">
            {tasks.filter(t => t.status === 'AWAITING_APPROVAL').length}
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-emerald-400 uppercase font-semibold">Completed & Verified</div>
          <div className="text-2xl font-bold text-emerald-400 mt-1">
            {tasks.filter(t => t.status === 'COMPLETED').length}
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-red-400 uppercase font-semibold">Blocked / Rejected</div>
          <div className="text-2xl font-bold text-red-400 mt-1">
            {tasks.filter(t => t.status === 'REJECTED' || t.status === 'DENIED' || t.status === 'FAILED').length}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Task List */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <span>All Task Objects (FR-04)</span>
            </h3>
            <button
              onClick={onRefresh}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
              title="Refresh tasks"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2 max-h-[550px] overflow-y-auto pr-1">
            {tasks.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-500">
                No tasks executed yet. Send a message in WhatsApp chat to start!
              </div>
            ) : (
              tasks.map(t => (
                <div
                  key={t.id}
                  onClick={() => setSelectedTaskId(t.id)}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                    selectedTask?.id === t.id
                      ? 'bg-slate-800/90 border-emerald-500/60 shadow-md ring-1 ring-emerald-500/30'
                      : 'bg-slate-950/60 border-slate-800/80 hover:bg-slate-800/40 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-mono text-[11px] text-slate-400">{t.id}</span>
                    {getStatusBadge(t.status)}
                  </div>
                  <div className="text-xs font-semibold text-slate-200 line-clamp-1">
                    {t.plan?.summary || t.intent}
                  </div>
                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-800/60 text-[11px] text-slate-400">
                    <div>{getRiskBadge(t.risk)}</div>
                    <div>{new Date(t.created_at).toLocaleTimeString()}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Selected Task Details & State Machine */}
        <div className="lg:col-span-7 space-y-4">
          {selectedTask ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-6">
              {/* Task Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-white">{selectedTask.plan?.summary || selectedTask.intent}</h2>
                    {getRiskBadge(selectedTask.risk)}
                  </div>
                  <div className="text-xs text-slate-400 mt-1 flex items-center gap-3">
                    <span>Task ID: <code className="text-slate-300">{selectedTask.id}</code></span>
                    <span>•</span>
                    <span>Correlation ID: <code className="text-slate-300">{selectedTask.correlation_id}</code></span>
                  </div>
                </div>
                <div>{getStatusBadge(selectedTask.status)}</div>
              </div>

              {/* State Machine Step Progression Visualizer */}
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  State Machine Lifecycle (PRD Section 10)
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
                            ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold ring-1 ring-emerald-500/40'
                            : isDone
                            ? 'bg-slate-800/80 border-slate-700 text-slate-300'
                            : isFailed
                            ? 'bg-red-950/20 border-red-900/40 text-red-400 opacity-60'
                            : 'bg-slate-950/40 border-slate-800 text-slate-500 opacity-60'
                        }`}
                      >
                        <div className="text-[10px] font-mono text-slate-400">0{idx + 1}</div>
                        <div className="text-[11px] truncate mt-0.5">{state}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Side Effects & Policy Warning */}
              {selectedTask.plan?.side_effects && selectedTask.plan.side_effects.length > 0 && (
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3.5 flex items-start gap-3 text-xs text-amber-200">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-amber-300">Expected External Side Effects:</div>
                    <ul className="list-disc list-inside mt-1 space-y-0.5 text-slate-300">
                      {selectedTask.plan.side_effects.map((se, i) => (
                        <li key={i}>{se}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {/* Execution Steps */}
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  Step-by-Step Tool Execution Plan
                </div>

                <div className="space-y-3">
                  {selectedTask.steps.map(step => (
                    <div
                      key={step.id}
                      className="bg-slate-950 border border-slate-800/90 rounded-xl p-4 text-xs space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center font-mono font-bold text-[10px]">
                            {step.step_number}
                          </span>
                          <span className="font-bold text-white">{step.description}</span>
                          <code className="text-[10px] text-emerald-400 bg-emerald-950/50 px-1.5 py-0.5 rounded border border-emerald-800/40">
                            {step.tool_name}
                          </code>
                        </div>
                        <div className="flex items-center gap-2">
                          {step.requires_approval && (
                            <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/30 px-1.5 py-0.5 rounded">
                              Approval Gated
                            </span>
                          )}
                          <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                            step.status === 'COMPLETED' ? 'bg-emerald-500/20 text-emerald-300' :
                            step.status === 'RUNNING' ? 'bg-blue-500/20 text-blue-300' :
                            step.status === 'FAILED' ? 'bg-red-500/20 text-red-300' :
                            'bg-slate-800 text-slate-400'
                          }`}>
                            {step.status}
                          </span>
                        </div>
                      </div>

                      {/* Provider Reference Verification (PRD Critical Rule) */}
                      {step.provider_reference && (
                        <div className="flex items-center gap-2 text-[11px] text-emerald-400 bg-emerald-950/30 border border-emerald-800/30 rounded-lg px-2.5 py-1">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                          <span>
                            Verified Provider Reference ID: <code className="font-mono">{step.provider_reference}</code>
                          </span>
                        </div>
                      )}

                      {/* Error if failed */}
                      {step.error_message && (
                        <div className="text-[11px] text-red-400 bg-red-950/30 border border-red-800/40 rounded-lg p-2">
                          Error: {step.error_message}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Provider Response Verification Footnote */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs text-slate-400 flex items-center gap-2">
                <Info className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  <strong>Strict Verification Rule (PRD Page 8):</strong> Success is verified against upstream provider APIs (Google OAuth / Meta) before marking a task COMPLETED.
                </span>
              </div>
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-500 text-xs">
              Select a task from the left to inspect its state machine and tool execution details.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
