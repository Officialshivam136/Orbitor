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
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-zinc-800 text-zinc-100 border border-zinc-700">SUCCESS</span>;
      case 'BLOCKED':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">BLOCKED</span>;
      case 'WARNING':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">WARNING</span>;
      case 'FAILED':
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-zinc-800 text-zinc-400">FAILED</span>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-extrabold text-white mb-1">Append-Only Audit Ledger (PRD FR-10)</h2>
          <p className="text-xs text-zinc-400">
            Immutable log of all agent tool actions, approval checks, policy interventions, and security triggers. Credentials and raw PII are never logged.
          </p>
        </div>

        {/* Filter */}
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-zinc-400" />
          <select
            value={filterActor}
            onChange={e => setFilterActor(e.target.value)}
            className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-zinc-500"
          >
            <option value="ALL">All Actors</option>
            <option value="USER">USER</option>
            <option value="AGENT">AGENT</option>
            <option value="APPROVAL_GATEWAY">APPROVAL_GATEWAY</option>
            <option value="SYSTEM">SYSTEM</option>
          </select>
        </div>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-950/80 text-zinc-400 uppercase text-[10px] tracking-wider border-b border-zinc-800 font-mono">
              <tr>
                <th className="py-3.5 px-5">Timestamp</th>
                <th className="py-3.5 px-5">Actor</th>
                <th className="py-3.5 px-5">Action</th>
                <th className="py-3.5 px-5">Status</th>
                <th className="py-3.5 px-5">Payload Summary / Event Details</th>
                <th className="py-3.5 px-5">Provider Ref / Flags</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80 font-sans">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-zinc-500">
                    No audit records logged yet.
                  </td>
                </tr>
              ) : (
                filtered.map(evt => (
                  <tr key={evt.id} className="hover:bg-zinc-850/50 transition-colors">
                    <td className="py-3.5 px-5 font-mono text-[11px] text-zinc-400 whitespace-nowrap">
                      {new Date(evt.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <span className="font-mono text-[11px] font-semibold text-zinc-300 bg-zinc-800 px-2.5 py-0.5 rounded-lg border border-zinc-700/60">
                        {evt.actor}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 whitespace-nowrap font-bold text-zinc-100">
                      {evt.action}
                    </td>
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      {getStatusBadge(evt.status)}
                    </td>
                    <td className="py-3.5 px-5 text-zinc-300 max-w-md truncate">
                      {evt.payload_summary}
                    </td>
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      {evt.security_flag ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-950 text-rose-300 border border-rose-800/60 flex items-center gap-1 w-fit">
                          <AlertTriangle className="w-3 h-3 text-rose-400" />
                          <span>{evt.security_flag}</span>
                        </span>
                      ) : evt.provider_reference ? (
                        <span className="font-mono text-[11px] text-zinc-300 font-semibold">
                          {evt.provider_reference}
                        </span>
                      ) : (
                        <span className="text-zinc-600 font-mono">—</span>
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
