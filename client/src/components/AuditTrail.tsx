import React, { useState } from 'react';
import { AuditEvent } from '../types.js';
import { Filter, AlertTriangle } from 'lucide-react';

interface AuditTrailProps {
  auditEvents: AuditEvent[];
}

export const AuditTrail: React.FC<AuditTrailProps> = ({ auditEvents }) => {
  const [filterActor, setFilterActor] = useState<string>('ALL');
  const [visibleLimit, setVisibleLimit] = useState<number>(50);

  const filtered = filterActor === 'ALL'
    ? auditEvents
    : auditEvents.filter(e => e.actor === filterActor);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'SUCCESS':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">SUCCESS</span>;
      case 'BLOCKED':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">BLOCKED</span>;
      case 'WARNING':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">WARNING</span>;
      case 'FAILED':
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">FAILED</span>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-extrabold text-slate-900 mb-1">Append-Only Audit Ledger (PRD FR-10)</h2>
          <p className="text-xs text-slate-600">
            Immutable log of all agent tool actions, approval checks, policy interventions, and security triggers. Credentials and raw PII are never logged.
          </p>
        </div>

        {/* Filter */}
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-500" />
          <select
            value={filterActor}
            onChange={e => setFilterActor(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-slate-400 shadow-2xs"
          >
            <option value="ALL">All Actors</option>
            <option value="USER">USER</option>
            <option value="AGENT">AGENT</option>
            <option value="APPROVAL_GATEWAY">APPROVAL_GATEWAY</option>
            <option value="SYSTEM">SYSTEM</option>
          </select>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] tracking-wider border-b border-slate-200 font-mono">
              <tr>
                <th className="py-3.5 px-5">Timestamp</th>
                <th className="py-3.5 px-5">Actor</th>
                <th className="py-3.5 px-5">Action</th>
                <th className="py-3.5 px-5">Status</th>
                <th className="py-3.5 px-5">Payload Summary / Event Details</th>
                <th className="py-3.5 px-5">Provider Ref / Flags</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-sans">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    No audit records logged yet.
                  </td>
                </tr>
              ) : (
                filtered.slice(0, visibleLimit).map(evt => (
                  <tr key={evt.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-5 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {new Date(evt.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <span className="font-mono text-[11px] font-semibold text-slate-800 bg-slate-100 px-2.5 py-0.5 rounded-lg border border-slate-200">
                        {evt.actor}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 whitespace-nowrap font-bold text-slate-900">
                      {evt.action}
                    </td>
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      {getStatusBadge(evt.status)}
                    </td>
                    <td className="py-3.5 px-5 text-slate-700 max-w-md truncate">
                      {evt.payload_summary}
                    </td>
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      {evt.security_flag ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-1 w-fit">
                          <AlertTriangle className="w-3 h-3 text-rose-600" />
                          <span>{evt.security_flag}</span>
                        </span>
                      ) : evt.provider_reference ? (
                        <span className="font-mono text-[11px] text-slate-900 font-semibold">
                          {evt.provider_reference}
                        </span>
                      ) : (
                        <span className="text-slate-400 font-mono">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Load More Pagination */}
        {filtered.length > visibleLimit && (
          <div className="p-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 px-6">
            <span>Showing top {visibleLimit} of {filtered.length} audit entries</span>
            <button
              type="button"
              onClick={() => setVisibleLimit(l => l + 50)}
              className="py-1.5 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold border border-slate-200 shadow-2xs transition-all active:scale-95"
            >
              Load 50 More ({filtered.length - visibleLimit} remaining)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
