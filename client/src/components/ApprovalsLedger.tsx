import React, { useState } from 'react';
import { Approval } from '../types.js';
import { Check, X, AlertTriangle, Key, Lock } from 'lucide-react';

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
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5 text-slate-800" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">Cryptographically Bound Approval Ledger</h3>
            <p className="text-xs text-slate-600 mt-1">
              Every external side effect requires approval bound to an immutable SHA-256 hash, recipient, expiry, and single-use nonce (PRD FR-06).
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs px-3 py-1 rounded-xl bg-slate-100 text-slate-800 border border-slate-200 font-mono font-semibold">
            Replay Protected
          </span>
          <span className="text-xs px-3 py-1 rounded-xl bg-slate-100 text-slate-800 border border-slate-200 font-mono font-semibold">
            One-Time Nonce
          </span>
        </div>
      </div>

      {tamperError && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-xs text-rose-700 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{tamperError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Approvals List */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">All Approval Records</h3>
            <span className="text-xs text-slate-500 font-mono">Total: {approvals.length}</span>
          </div>

          <div className="space-y-2.5 max-h-[580px] overflow-y-auto pr-1">
            {approvals.length === 0 ? (
              <div className="text-center py-10 text-xs text-slate-400">
                No approvals recorded yet. Initiate an action in WhatsApp to trigger one.
              </div>
            ) : (
              approvals.map(appr => (
                <div
                  key={appr.id}
                  onClick={() => setSelectedApprovalId(appr.id)}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                    selectedApproval?.id === appr.id
                      ? 'bg-slate-50 border-slate-400 shadow-xs ring-1 ring-slate-300'
                      : 'bg-white border-slate-200 hover:bg-slate-50/80 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-mono text-[11px] text-slate-500">{appr.id}</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      appr.decision === 'PENDING' ? 'bg-amber-100 text-amber-800 border border-amber-200 animate-pulse' :
                      appr.decision === 'APPROVED' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                      'bg-rose-100 text-rose-800 border border-rose-200'
                    }`}>
                      {appr.decision}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-slate-900 line-clamp-1">
                    {appr.action_preview.title}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500 truncate">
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
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">{selectedApproval.action_preview.title}</h2>
                  <div className="text-xs text-slate-500 mt-1 font-mono">
                    Approval ID: <span className="text-slate-800 font-bold">{selectedApproval.id}</span>
                  </div>
                </div>
                <div className={`px-3 py-1 rounded-full text-xs font-bold ${
                  selectedApproval.decision === 'PENDING' ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                  selectedApproval.decision === 'APPROVED' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                  'bg-rose-100 text-rose-800 border border-rose-200'
                }`}>
                  {selectedApproval.decision}
                </div>
              </div>

              {/* Action Proposal Preview */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                <div className="text-[10px] uppercase font-bold text-slate-500 tracking-wider font-mono">
                  Action Summary
                </div>
                <p className="text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
                  {selectedApproval.action_preview.summary}
                </p>
                {selectedApproval.action_preview.recipient_or_target && (
                  <div className="text-xs text-slate-600 pt-2 border-t border-slate-200">
                    <span className="font-semibold text-slate-800">Target / Recipient:</span> {selectedApproval.action_preview.recipient_or_target}
                  </div>
                )}
              </div>

              {/* Cryptographic Proof Verification Card */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 font-mono text-xs">
                <div className="text-[10px] uppercase font-bold text-slate-600 tracking-wider flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-slate-700" />
                  <span>Immutable Cryptographic Binding</span>
                </div>
                <div className="space-y-1.5 text-[11px]">
                  <div className="flex justify-between items-center text-slate-600">
                    <span>SHA-256 Payload Hash:</span>
                    <span className="text-slate-900 font-bold truncate max-w-[280px]">
                      {selectedApproval.payload_hash}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-slate-600">
                    <span>One-Time Nonce:</span>
                    <span className="text-slate-900 truncate max-w-[280px]">
                      {selectedApproval.nonce}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-slate-600">
                    <span>Expiry Timestamp:</span>
                    <span className="text-slate-900">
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
                      className="py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-xs transition-all active:scale-95 flex items-center justify-center gap-2"
                    >
                      <Check className="w-4 h-4" />
                      <span>Approve & Authorize Side Effect</span>
                    </button>
                    <button
                      onClick={() => handleDecisionClick(selectedApproval.id, 'DENY')}
                      disabled={isLoading}
                      className="py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs shadow-xs transition-all active:scale-95 border border-slate-200 flex items-center justify-center gap-2"
                    >
                      <X className="w-4 h-4" />
                      <span>Deny & Discard Task</span>
                    </button>
                  </div>

                  {/* Security Tamper Simulation */}
                  <button
                    onClick={() => handleDecisionClick(selectedApproval.id, 'APPROVE', true)}
                    disabled={isLoading}
                    className="w-full py-2.5 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs border border-rose-200 transition-all flex items-center justify-center gap-2"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Test PRD FR-06 Tamper Detection (Simulate Modified Payload)</span>
                  </button>
                </div>
              ) : (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center justify-between font-mono">
                  <span>Decision locked: <strong className="text-slate-900">{selectedApproval.decision}</strong></span>
                  <span>{selectedApproval.decision_at ? new Date(selectedApproval.decision_at).toLocaleTimeString() : ''}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center text-slate-400 text-xs">
              Select an approval on the left to inspect its cryptographic binding.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
