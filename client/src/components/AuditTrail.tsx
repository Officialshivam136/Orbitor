import React, { useState } from 'react';
import { AuditEvent } from '../types.js';
import { Shield, ShieldAlert, CheckCircle2, Clock, Filter, AlertTriangle } from 'lucide-react';

interface AuditTrailProps {
  auditEvents: AuditEvent[];
}

export const AuditTrail: React.FC<AuditTrailProps> = ({ auditEvents }) => {
  const [filterActor, setFilterActor] = useState<string>('ALL');

  const filtered = filterActor === 'ALL'
    ? auditEvents
    : auditEvents.filter(e => e.actor === filterActor);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'SUCCESS':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">SUCCESS</span>;
      case 'BLOCKED':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-500/20 text-red-400 border border-red-500/30">BLOCKED</span>;
      case 'WARNING':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">WARNING</span>;
      case 'FAILED':
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-700 text-slate-300">FAILED</span>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-white mb-1">Append-Only Audit Ledger (FR-10)</h2>
          <p className="text-xs text-slate-400">
            Immutable log of all agent tool actions, approval checks, policy interventions, and security triggers. Credentials are never logged.
          </p>
        </div>

        {/* Filter */}
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={filterActor}
            onChange={e => setFilterActor(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
          >
            <option value="ALL">All Actors</option>
            <option value="USER">USER</option>
            <option value="AGENT">AGENT</option>
            <option value="APPROVAL_GATEWAY">APPROVAL_GATEWAY</option>
            <option value="SYSTEM">SYSTEM</option>
          </select>
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Payload Summary / Event Details</th>
                <th className="py-3 px-4">Provider Ref / Flags</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-sans">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No audit records logged yet.
                  </td>
                </tr>
              ) : (
                filtered.map(evt => (
                  <tr key={evt.id} className="hover:bg-slate-850/40 transition-colors">
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                      {new Date(evt.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="font-mono text-[11px] font-semibold text-slate-300 bg-slate-800 px-2 py-0.5 rounded">
                        {evt.actor}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap font-semibold text-slate-200">
                      {evt.action}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {getStatusBadge(evt.status)}
                    </td>
                    <td className="py-3 px-4 text-slate-300 max-w-md truncate">
                      {evt.payload_summary}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {evt.security_flag ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-950 text-red-300 border border-red-800/60 flex items-center gap-1 w-fit">
                          <AlertTriangle className="w-3 h-3 text-red-400" />
                          <span>{evt.security_flag}</span>
                        </span>
                      ) : evt.provider_reference ? (
                        <code className="text-[10px] font-mono text-emerald-400 bg-emerald-950/40 px-1.5 py-0.5 rounded">
                          {evt.provider_reference}
                        </code>
                      ) : (
                        <span className="text-slate-600">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
