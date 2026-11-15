import React, { useState } from 'react';
import { Approval } from '../types.js';
import { Shield, Check, X, AlertTriangle, Key, Clock, Lock, FileCode, CheckCircle2 } from 'lucide-react';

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
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Cryptographically Bound Approval Ledger</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Every external side effect requires approval bound to an immutable SHA-256 hash, recipient, expiry, and single-use nonce (PRD FR-06).
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-semibold">
            Replay Protected
          </span>
          <span className="text-xs px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/30 font-semibold">
            One-Time Nonce
          </span>
        </div>
      </div>

      {tamperError && (
        <div className="bg-red-950/40 border border-red-800/60 rounded-xl p-4 text-xs text-red-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
          <span>{tamperError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Approvals List */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white">All Approval Records</h3>
            <span className="text-xs text-slate-400">Total: {approvals.length}</span>
          </div>

          <div className="space-y-2 max-h-[550px] overflow-y-auto pr-1">
            {approvals.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-500">
                No approvals created yet. Initiate an email or calendar task in WhatsApp to trigger one.
              </div>
            ) : (
              approvals.map(appr => (
                <div
                  key={appr.id}
                  onClick={() => setSelectedApprovalId(appr.id)}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                    selectedApproval?.id === appr.id
                      ? 'bg-slate-800/90 border-amber-500/60 shadow-md ring-1 ring-amber-500/30'
                      : 'bg-slate-950/60 border-slate-800/80 hover:bg-slate-800/40 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-mono text-[11px] text-slate-400">{appr.id}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      appr.decision === 'PENDING' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse' :
                      appr.decision === 'APPROVED' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                      'bg-red-500/20 text-red-300 border border-red-500/30'
                    }`}>
                      {appr.decision}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-slate-200 line-clamp-1">
                    {appr.action_preview.title}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400 truncate">
                    Target: {appr.action_preview.recipient_or_target || 'N/A'}
                  </div>
                  <div className="mt-2 pt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px] font-mono text-slate-500">
                    <span>Hash: {appr.payload_hash.substring(0, 10)}...</span>
                    <span>{appr.used ? 'Used' : 'Unused'}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Selected Approval Details & Live Controls */}
        <div className="lg:col-span-7 space-y-4">
          {selectedApproval ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-6">
              {/* Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-white">{selectedApproval.action_preview.title}</h2>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      {selectedApproval.action_preview.action_type}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    Approval ID: <code className="text-slate-300">{selectedApproval.id}</code>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-400">Expires At:</div>
                  <div className="text-xs font-mono text-slate-200">
                    {new Date(selectedApproval.expires_at).toLocaleTimeString()}
                  </div>
                </div>
              </div>

              {/* Action Summary */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3 text-xs">
                <div className="text-slate-200 leading-relaxed">
                  {selectedApproval.action_preview.summary}
                </div>

                {selectedApproval.action_preview.recipient_or_target && (
                  <div className="flex items-center gap-2 text-slate-300">
                    <span className="font-semibold text-slate-400">Recipient / Target:</span>
                    <code className="text-emerald-400 bg-emerald-950/50 px-2 py-0.5 rounded border border-emerald-800/40">
                      {selectedApproval.action_preview.recipient_or_target}
                    </code>
                  </div>
                )}

                {selectedApproval.action_preview.warning && (
                  <div className="bg-amber-950/30 border border-amber-800/40 rounded-lg p-3 text-amber-300 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{selectedApproval.action_preview.warning}</span>
                  </div>
                )}
              </div>

              {/* Cryptographic Proof Badges */}
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Cryptographic Integrity Verification
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-1">
                    <div className="text-slate-500 text-[10px] uppercase font-bold flex items-center gap-1">
                      <Key className="w-3 h-3 text-emerald-400" />
                      <span>Canonical SHA-256 Payload Hash</span>
                    </div>
                    <div className="text-emerald-400 text-[11px] break-all">
                      {selectedApproval.payload_hash}
                    </div>
                  </div>

                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-1">
                    <div className="text-slate-500 text-[10px] uppercase font-bold flex items-center gap-1">
                      <Lock className="w-3 h-3 text-blue-400" />
                      <span>One-Time Nonce (Replay Proof)</span>
                    </div>
                    <div className="text-blue-400 text-[11px] break-all">
                      {selectedApproval.nonce}
                    </div>
                  </div>
                </div>
              </div>

              {/* Immutable Canonical JSON Payload Inspector */}
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <FileCode className="w-3.5 h-3.5" />
                  <span>Immutable Canonical Payload Preview</span>
                </div>
                <pre className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-[11px] font-mono text-slate-300 overflow-x-auto max-h-48 leading-relaxed">
                  {JSON.stringify(selectedApproval.canonical_payload, null, 2)}
                </pre>
              </div>

              {/* Decision Action Controls */}
              {selectedApproval.decision === 'PENDING' ? (
                <div className="pt-2 border-t border-slate-800 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => handleDecisionClick(selectedApproval.id, 'APPROVE')}
                      disabled={isLoading}
                      className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/20 transition-all active:scale-95 disabled:opacity-50"
                    >
                      <Check className="w-4 h-4" />
                      <span>Authorize & Execute Action</span>
                    </button>

                    <button
                      onClick={() => handleDecisionClick(selectedApproval.id, 'DENY')}
                      disabled={isLoading}
                      className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 transition-all active:scale-95 disabled:opacity-50"
                    >
                      <X className="w-4 h-4" />
                      <span>Deny & Cancel</span>
                    </button>
                  </div>

                  {/* Simulate Tampering Button for Security Demonstration */}
                  <button
                    onClick={() => handleDecisionClick(selectedApproval.id, 'APPROVE', true)}
                    disabled={isLoading}
                    className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-red-950/30 hover:bg-red-950/50 text-red-300 border border-red-800/40 text-[11px] font-semibold transition-colors"
                    title="Simulate malicious modification of payload before execution to test hash verification"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                    <span>Simulate Tamper Attack (Alters Payload Hash to demonstrate rejection)</span>
                  </button>
                </div>
              ) : (
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span className="text-slate-300">
                      Decision recorded: <strong className="text-white">{selectedApproval.decision}</strong>
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500">
                    Channel: {selectedApproval.decided_by_channel || 'N/A'}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-500 text-xs">
              Select an approval from the left to inspect its cryptographic binding.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
