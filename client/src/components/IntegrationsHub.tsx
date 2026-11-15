import React, { useState, useEffect } from 'react';
import { Integration, InstalledApp } from '../types.js';
import { Shield, CheckCircle2, XCircle, AlertTriangle, Key, ExternalLink, RefreshCw, Smartphone, Zap, Plane, Film, Train, Car, Utensils, Lock } from 'lucide-react';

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
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-xl">
        <h2 className="text-base font-extrabold text-white mb-1.5">Universal Smartphone App Bridge</h2>
        <p className="text-xs text-zinc-400 leading-relaxed max-w-3xl">
          Project Orbit connects seamlessly to the consumer applications already installed on your device (BookMyShow, Zepto, Blinkit, Skyscanner). When requested on WhatsApp, Orbit communicates directly with the app, executes real search and hold operations, gates final payments behind your cryptographic consent, and returns verified digital passes.
        </p>
      </div>

      {/* Connected Phone Apps Shelf */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Smartphone className="w-5 h-5 text-zinc-200" />
            <h3 className="text-sm font-bold text-white">Installed Phone Applications</h3>
          </div>
          <span className="text-xs text-zinc-400 font-mono">
            {apps.filter(a => a.installed).length} of {apps.length} Apps Connected
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {apps.map(app => (
            <div
              key={app.id}
              className={`rounded-3xl p-5 border transition-all ${
                app.installed
                  ? 'bg-zinc-900 border-zinc-800 hover:border-zinc-700 shadow-xl'
                  : 'bg-zinc-950/60 border-zinc-900 opacity-60'
              }`}
            >
              <div className="flex items-start justify-between mb-3.5">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-zinc-800 flex items-center justify-center text-xl shadow border border-zinc-700">
                    {app.icon_emoji}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                      <span>{app.name}</span>
                      {app.installed && (
                        <span className="w-2 h-2 rounded-full bg-zinc-200"></span>
                      )}
                    </h4>
                    <span className="text-[10px] text-zinc-400 font-mono">{app.app_version || 'Installed'}</span>
                  </div>
                </div>

                <button
                  onClick={() => handleToggleApp(app.id, app.installed)}
                  disabled={isTogglingApp}
                  className={`text-[10px] font-bold px-3 py-1.5 rounded-xl transition-all border ${
                    app.installed
                      ? 'bg-zinc-100 text-zinc-950 border-white shadow-sm hover:bg-white'
                      : 'bg-zinc-800 text-zinc-400 border-zinc-700 hover:text-white'
                  }`}
                >
                  {app.installed ? 'Connected' : 'Connect'}
                </button>
              </div>

              <div className="bg-zinc-950 rounded-2xl p-3 text-[11px] space-y-2 border border-zinc-800/80">
                <div className="flex justify-between text-zinc-400">
                  <span>Linked Account:</span>
                  <span className="text-zinc-200 font-medium truncate max-w-[150px]">{app.linked_account}</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Default Payment:</span>
                  <span className="text-zinc-200 font-mono text-[10px]">{app.default_payment}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Core Provider Integrations */}
      <div className="border-t border-zinc-800 pt-6 space-y-4">
        <h3 className="text-sm font-bold text-white">Enterprise Workspace Integrations</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Google Workspace Card */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-zinc-800 border border-zinc-700 flex items-center justify-center text-xl shadow">
                  📁
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Google Workspace</h3>
                  <p className="text-xs text-zinc-400">Gmail & Google Calendar Tool Provider</p>
                </div>
              </div>
              <span className={`text-[10px] font-mono px-2.5 py-1 rounded-xl font-bold border ${
                googleIntegration?.status === 'CONNECTED'
                  ? 'bg-zinc-800 text-zinc-100 border-zinc-700'
                  : 'bg-zinc-950 text-zinc-500 border-zinc-800'
              }`}>
                {googleIntegration?.status || 'DISCONNECTED'}
              </span>
            </div>

            <p className="text-xs text-zinc-400 leading-relaxed">
              Provides authorized scope for searching threads, drafting emails, reading availability, and booking calendar events (Journeys A & B).
            </p>

            <div className="pt-2">
              <button
                onClick={() => onToggleIntegration('google_workspace', googleIntegration?.status !== 'CONNECTED')}
                disabled={isLoading}
                className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition-all border ${
                  googleIntegration?.status === 'CONNECTED'
                    ? 'bg-zinc-800 text-zinc-300 border-zinc-700 hover:bg-zinc-750'
                    : 'bg-zinc-100 text-zinc-950 border-white hover:bg-white shadow-md'
                }`}
              >
                {googleIntegration?.status === 'CONNECTED' ? 'Disconnect Google Workspace' : 'Authorize Google Workspace'}
              </button>
            </div>
          </div>

          {/* Skyscanner Mobility Card */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-zinc-800 border border-zinc-700 flex items-center justify-center text-xl shadow">
                  ✈️
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Skyscanner Global Flights</h3>
                  <p className="text-xs text-zinc-400">Live Airline Fares & Seat Reservation</p>
                </div>
              </div>
              <span className="text-[10px] font-mono px-2.5 py-1 rounded-xl font-bold bg-zinc-800 text-zinc-100 border border-zinc-700">
                CONNECTED
              </span>
            </div>

            <p className="text-xs text-zinc-400 leading-relaxed">
              Connects to Skyscanner mobile API for searching domestic and international flight options, locking seats, and issuing confirmed PNR boarding passes.
            </p>

            <div className="pt-2">
              <button
                disabled
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-zinc-950 text-zinc-500 border border-zinc-850 cursor-default"
              >
                Phone App Session Active
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
