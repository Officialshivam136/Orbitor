import React, { useState } from 'react';
import { Approval } from '../types.js';
import { Shield, Check, X, AlertTriangle, Key, Clock, Lock, FileCode, CheckCircle2, RefreshCw } from 'lucide-react';

interface ApprovalsLedgerProps {
  approvals: Approval[];
  onDecide: (approvalId: string, decision: 'APPROVE' | 'DENY', simulateTamper?: boolean) => Promise<void>;
  isLoading: boolean;
}

export const ApprovalsLedger: React.FC<ApprovalsLedgerProps> = ({
  approvals,
  onDecide,
  isLoading
}) => {
  const [selectedApprovalId, setSelectedApprovalId] = useState<string | null>(approvals[0]?.id || null);
  const [tamperError, setTamperError] = useState<string | null>(null);

  const selectedApproval = approvals.find(a => a.id === selectedApprovalId) || approvals[0];

  const handleDecisionClick = async (id: string, decision: 'APPROVE' | 'DENY', simulateTamper?: boolean) => {
    setTamperError(null);
    try {
      await onDecide(id, decision, simulateTamper);
    } catch (err: any) {
      setTamperError(err.message || 'Operation failed.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Informational banner about Approval binding */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-2xl bg-zinc-800 border border-zinc-700 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5 text-zinc-200" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-white">Cryptographically Bound Approval Ledger</h3>
            <p className="text-xs text-zinc-400 mt-1">
              Every external side effect requires approval bound to an immutable SHA-256 hash, recipient, expiry, and single-use nonce (PRD FR-06).
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs px-3 py-1 rounded-xl bg-zinc-800 text-zinc-200 border border-zinc-700 font-mono font-semibold">
            Replay Protected
          </span>
          <span className="text-xs px-3 py-1 rounded-xl bg-zinc-800 text-zinc-200 border border-zinc-700 font-mono font-semibold">
            One-Time Nonce
          </span>
        </div>
      </div>

      {tamperError && (
        <div className="bg-rose-950/40 border border-rose-800/60 rounded-2xl p-4 text-xs text-rose-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{tamperError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Approvals List */}
        <div className="lg:col-span-5 bg-zinc-900 border border-zinc-800 rounded-3xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">All Approval Records</h3>
            <span className="text-xs text-zinc-400 font-mono">Total: {approvals.length}</span>
          </div>

          <div className="space-y-2.5 max-h-[580px] overflow-y-auto pr-1">
            {approvals.length === 0 ? (
              <div className="text-center py-10 text-xs text-zinc-500">
                No approvals recorded yet. Initiate an action in WhatsApp to trigger one.
              </div>
            ) : (
              approvals.map(appr => (
                <div
                  key={appr.id}
                  onClick={() => setSelectedApprovalId(appr.id)}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                    selectedApproval?.id === appr.id
                      ? 'bg-zinc-800 border-zinc-600 shadow-md ring-1 ring-white/10'
                      : 'bg-zinc-950/70 border-zinc-850 hover:bg-zinc-800/60 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-mono text-[11px] text-zinc-400">{appr.id}</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      appr.decision === 'PENDING' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse' :
                      appr.decision === 'APPROVED' ? 'bg-zinc-800 text-zinc-200 border border-zinc-700' :
                      'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                    }`}>
                      {appr.decision}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-zinc-100 line-clamp-1">
                    {appr.action_preview.title}
                  </div>
                  <div className="mt-1 text-[11px] text-zinc-400 truncate">
                    Target: {appr.action_preview.recipient_or_target || 'N/A'}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Selected Approval Details & Inspection */}
        <div className="lg:col-span-7 space-y-4">
          {selectedApproval ? (
            <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-xl space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-800">
                <div>
                  <h2 className="text-base font-extrabold text-white">{selectedApproval.action_preview.title}</h2>
                  <div className="text-xs text-zinc-400 mt-1 font-mono">
                    Approval ID: <span className="text-zinc-200 font-bold">{selectedApproval.id}</span>
                  </div>
                </div>
                <div className={`px-3 py-1 rounded-full text-xs font-bold ${
                  selectedApproval.decision === 'PENDING' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                  selectedApproval.decision === 'APPROVED' ? 'bg-zinc-800 text-zinc-200 border border-zinc-700' :
                  'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                }`}>
                  {selectedApproval.decision}
                </div>
              </div>

              {/* Action Proposal Preview */}
              <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-800 space-y-2">
                <div className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider font-mono">
                  Action Summary
                </div>
                <p className="text-xs text-zinc-200 whitespace-pre-wrap leading-relaxed">
                  {selectedApproval.action_preview.summary}
                </p>
                {selectedApproval.action_preview.recipient_or_target && (
                  <div className="text-xs text-zinc-400 pt-2 border-t border-zinc-850">
                    <span className="font-semibold text-zinc-300">Target / Recipient:</span> {selectedApproval.action_preview.recipient_or_target}
                  </div>
                )}
              </div>

              {/* Cryptographic Proof Verification Card */}
              <div className="p-4 rounded-2xl bg-zinc-950/80 border border-zinc-800 space-y-3 font-mono text-xs">
                <div className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-zinc-300" />
                  <span>Immutable Cryptographic Binding</span>
                </div>
                <div className="space-y-1.5 text-[11px]">
                  <div className="flex justify-between items-center text-zinc-400">
                    <span>SHA-256 Payload Hash:</span>
                    <span className="text-zinc-200 font-bold truncate max-w-[280px]">
                      {selectedApproval.payload_hash}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-zinc-400">
                    <span>One-Time Nonce:</span>
                    <span className="text-zinc-200 truncate max-w-[280px]">
                      {selectedApproval.nonce}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-zinc-400">
                    <span>Expiry Timestamp:</span>
                    <span className="text-zinc-200">
                      {new Date(selectedApproval.expires_at).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Decision Action Buttons */}
              {selectedApproval.decision === 'PENDING' ? (
                <div className="space-y-3 pt-2">
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => handleDecisionClick(selectedApproval.id, 'APPROVE')}
                      disabled={isLoading}
                      className="py-3 px-4 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 font-bold text-xs shadow-md transition-all active:scale-95 flex items-center justify-center gap-2"
                    >
                      <Check className="w-4 h-4" />
                      <span>Approve & Authorize Side Effect</span>
                    </button>
                    <button
                      onClick={() => handleDecisionClick(selectedApproval.id, 'DENY')}
                      disabled={isLoading}
                      className="py-3 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs shadow transition-all active:scale-95 border border-zinc-700 flex items-center justify-center gap-2"
                    >
                      <X className="w-4 h-4" />
                      <span>Deny & Discard Task</span>
                    </button>
                  </div>

                  {/* Security Tamper Simulation */}
                  <button
                    onClick={() => handleDecisionClick(selectedApproval.id, 'APPROVE', true)}
                    disabled={isLoading}
                    className="w-full py-2.5 px-3 rounded-xl bg-rose-950/20 hover:bg-rose-950/40 text-rose-300 font-semibold text-xs border border-rose-800/40 transition-all flex items-center justify-center gap-2"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Test PRD FR-06 Tamper Detection (Simulate Modified Payload)</span>
                  </button>
                </div>
              ) : (
                <div className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-400 flex items-center justify-between font-mono">
                  <span>Decision locked: <strong>{selectedApproval.decision}</strong></span>
                  <span>{selectedApproval.decision_at ? new Date(selectedApproval.decision_at).toLocaleTimeString() : ''}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-12 text-center text-zinc-500 text-xs">
              Select an approval on the left to inspect its cryptographic binding.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
