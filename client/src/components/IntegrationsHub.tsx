import React, { useState, useEffect } from 'react';
import { Integration, InstalledApp } from '../types.js';
import { Shield, CheckCircle2, XCircle, AlertTriangle, Key, ExternalLink, RefreshCw, Smartphone, Zap, Plane, Film, Train, Car, Utensils } from 'lucide-react';

interface IntegrationsHubProps {
  integrations: Integration[];
  onToggleIntegration: (provider: string, connected: boolean) => Promise<void>;
  isLoading: boolean;
}

export const IntegrationsHub: React.FC<IntegrationsHubProps> = ({
  integrations,
  onToggleIntegration,
  isLoading
}) => {
  const googleIntegration = integrations.find(i => i.provider === 'google_workspace');
  const [apps, setApps] = useState<InstalledApp[]>([]);
  const [isTogglingApp, setIsTogglingApp] = useState(false);

  useEffect(() => {
    fetch('/api/user/apps')
      .then(r => r.json())
      .then(d => {
        if (d.success && d.apps) setApps(d.apps);
      })
      .catch(console.error);
  }, []);

  const handleToggleApp = async (appId: string, currentInstalled: boolean) => {
    setIsTogglingApp(true);
    try {
      const res = await fetch('/api/user/apps/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appId, installed: !currentInstalled })
      });
      const data = await res.json();
      if (data.success && data.apps) {
        setApps(data.apps);
      }
    } catch (err) {
      console.error('Failed to toggle app:', err);
    } finally {
      setIsTogglingApp(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Overview Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg">
        <h2 className="text-base font-bold text-white mb-1">Universal Multi-App Ecosystem</h2>
        <p className="text-xs text-slate-400">
          Project Orbit acts as an autonomous mobile bridge for apps installed on your device. When you ask on WhatsApp to order groceries or book flights, Orbit communicates directly with that app on your behalf, gates payment behind your cryptographic approval, and returns the confirmed receipt in chat.
        </p>
      </div>

      {/* Connected Phone Apps Shelf */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">Connected Phone Apps (On User Mobile Device)</h3>
          </div>
          <span className="text-xs text-slate-400">
            {apps.filter(a => a.installed).length} of {apps.length} Apps Active on Phone
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {apps.map(app => (
            <div
              key={app.id}
              className={`rounded-2xl p-4 border transition-all ${
                app.installed
                  ? 'bg-slate-900 border-slate-800 hover:border-slate-700 shadow-md'
                  : 'bg-slate-950/60 border-slate-800/50 opacity-60'
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-xl shadow border border-slate-700/50">
                    {app.icon_emoji}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                      <span>{app.name}</span>
                      {app.installed && (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                      )}
                    </h4>
                    <span className="text-[10px] text-slate-400 font-mono">{app.app_version || 'Installed'}</span>
                  </div>
                </div>

                <button
                  onClick={() => handleToggleApp(app.id, app.installed)}
                  disabled={isTogglingApp}
                  className={`text-[10px] font-bold px-2.5 py-1 rounded-lg transition-colors border ${
                    app.installed
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                      : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                  }`}
                >
                  {app.installed ? 'Installed' : 'Enable'}
                </button>
              </div>

              <div className="bg-slate-950 rounded-xl p-2.5 text-[11px] space-y-1.5 border border-slate-800/80">
                <div className="flex justify-between text-slate-400">
                  <span>Linked Account:</span>
                  <span className="text-slate-200 font-medium truncate max-w-[150px]">{app.linked_account}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Default Payment:</span>
                  <span className="text-emerald-400 font-mono text-[10px]">{app.default_payment}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-slate-800/80 pt-4">
        <h3 className="text-sm font-bold text-white mb-4">Core Provider Integrations</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Google Workspace Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-white p-2.5 flex items-center justify-center shadow">
                <svg viewBox="0 0 24 24" className="w-full h-full">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Google Workspace</h3>
                <p className="text-xs text-slate-400">Gmail & Google Calendar</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 ${
                googleIntegration?.status === 'CONNECTED'
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                  : 'bg-slate-800 text-slate-400 border border-slate-700'
              }`}>
                {googleIntegration?.status === 'CONNECTED' ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Connected</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-3.5 h-3.5 text-slate-400" />
                    <span>Disconnected</span>
                  </>
                )}
              </span>
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-2 text-xs">
            <div className="flex justify-between text-slate-300">
              <span className="text-slate-400">Account:</span>
              <span className="font-mono text-white">{googleIntegration?.account_email || 'alex.founder@company.com'}</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span className="text-slate-400">Token Reference:</span>
              <span className="font-mono text-emerald-400">sec_tok_gsuite_live_ref (Vault Isolated)</span>
            </div>
          </div>

          {/* Scopes */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Authorized Scopes (Least Privilege)
            </div>
            <div className="flex flex-wrap gap-1.5">
              <span className="text-[10px] font-mono bg-slate-800 text-slate-300 px-2 py-0.5 rounded border border-slate-700">
                gmail.readonly
              </span>
              <span className="text-[10px] font-mono bg-slate-800 text-slate-300 px-2 py-0.5 rounded border border-slate-700">
                gmail.send (Approval gated)
              </span>
              <span className="text-[10px] font-mono bg-slate-800 text-slate-300 px-2 py-0.5 rounded border border-slate-700">
                calendar.readonly
              </span>
              <span className="text-[10px] font-mono bg-slate-800 text-slate-300 px-2 py-0.5 rounded border border-slate-700">
                calendar.events (Approval gated)
              </span>
            </div>
          </div>

          <div className="pt-2">
            <button
              onClick={() => onToggleIntegration('google_workspace', googleIntegration?.status !== 'CONNECTED')}
              disabled={isLoading}
              className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs transition-colors flex items-center justify-center gap-2 ${
                googleIntegration?.status === 'CONNECTED'
                  ? 'bg-red-950/40 hover:bg-red-950/60 text-red-300 border border-red-800/50'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow'
              }`}
            >
              {googleIntegration?.status === 'CONNECTED' ? (
                <>
                  <XCircle className="w-4 h-4" />
                  <span>Disconnect & Revoke OAuth Tokens</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  <span>Connect Google Workspace</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* WhatsApp Cloud API Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-600 p-2.5 flex items-center justify-center shadow text-white font-bold text-xl">
                WA
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">WhatsApp Business Platform</h3>
                <p className="text-xs text-slate-400">Meta Cloud API / Webhook</p>
              </div>
            </div>

            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Active</span>
            </span>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-2 text-xs">
            <div className="flex justify-between text-slate-300">
              <span className="text-slate-400">Webhook Status:</span>
              <span className="font-mono text-emerald-400">Verified & Subscribed</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span className="text-slate-400">Bound Phone Number:</span>
              <span className="font-mono text-white">+1 (555) •••-2834</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span className="text-slate-400">Signature Verification:</span>
              <span className="font-mono text-blue-400">HMAC-SHA256 Enabled</span>
            </div>
          </div>

          <div className="text-xs text-slate-400 leading-relaxed bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
            <strong>Swappable Channel Architecture (PRD Section 7):</strong> The channel adapter is completely decoupled from the agent core. If required, SMS, web chat, or another messaging provider can be swapped without touching the orchestration engine.
          </div>
        </div>
      </div>
    </div>
  );
};
