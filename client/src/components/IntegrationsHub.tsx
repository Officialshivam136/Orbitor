import React, { useState, useEffect } from 'react';
import { Integration, InstalledApp } from '../types.js';
import { Smartphone } from 'lucide-react';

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
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs">
        <h2 className="text-base font-extrabold text-slate-900 mb-1.5">Universal Smartphone App Bridge</h2>
        <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
          Project Orbit connects seamlessly to the consumer applications already installed on your device (BookMyShow, Zepto, Blinkit, Skyscanner). When requested on WhatsApp, Orbit communicates directly with the app, executes real search and hold operations, gates final payments behind your cryptographic consent, and returns verified digital passes.
        </p>
      </div>

      {/* Connected Phone Apps Shelf */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Smartphone className="w-5 h-5 text-slate-800" />
            <h3 className="text-sm font-bold text-slate-900">Installed Phone Applications</h3>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            {apps.filter(a => a.installed).length} of {apps.length} Apps Connected
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {apps.map(app => (
            <div
              key={app.id}
              className={`rounded-3xl p-5 border transition-all ${
                app.installed
                  ? 'bg-white border-slate-200 hover:border-slate-300 shadow-xs'
                  : 'bg-slate-50 border-slate-200 opacity-60'
              }`}
            >
              <div className="flex items-start justify-between mb-3.5">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-slate-100 flex items-center justify-center text-xl shadow-xs border border-slate-200">
                    {app.icon_emoji}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <span>{app.name}</span>
                      {app.installed && (
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      )}
                    </h4>
                    <span className="text-[10px] text-slate-500 font-mono">{app.app_version || 'Installed'}</span>
                  </div>
                </div>

                <button
                  onClick={() => handleToggleApp(app.id, app.installed)}
                  disabled={isTogglingApp}
                  className={`text-[10px] font-bold px-3 py-1.5 rounded-xl transition-all border ${
                    app.installed
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs hover:bg-slate-800'
                      : 'bg-slate-100 text-slate-600 border-slate-200 hover:text-slate-900 hover:bg-slate-200'
                  }`}
                >
                  {app.installed ? 'Connected' : 'Connect'}
                </button>
              </div>

              <div className="bg-slate-50 rounded-2xl p-3 text-[11px] space-y-2 border border-slate-200">
                <div className="flex justify-between text-slate-500">
                  <span>Linked Account:</span>
                  <span className="text-slate-900 font-medium truncate max-w-[150px]">{app.linked_account}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Default Payment:</span>
                  <span className="text-slate-900 font-mono text-[10px]">{app.default_payment}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Core Provider Integrations */}
      <div className="border-t border-slate-200 pt-6 space-y-4">
        <h3 className="text-sm font-bold text-slate-900">Enterprise Workspace Integrations</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Google Workspace Card */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-xl shadow-xs">
                  📁
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Google Workspace</h3>
                  <p className="text-xs text-slate-500">Gmail & Google Calendar Tool Provider</p>
                </div>
              </div>
              <span className={`text-[10px] font-mono px-2.5 py-1 rounded-xl font-bold border ${
                googleIntegration?.status === 'CONNECTED'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-slate-100 text-slate-500 border-slate-200'
              }`}>
                {googleIntegration?.status || 'DISCONNECTED'}
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Provides authorized scope for searching threads, drafting emails, reading availability, and booking calendar events (Journeys A & B).
            </p>

            <div className="pt-2">
              <button
                onClick={() => onToggleIntegration('google_workspace', googleIntegration?.status !== 'CONNECTED')}
                disabled={isLoading}
                className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition-all border ${
                  googleIntegration?.status === 'CONNECTED'
                    ? 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                    : 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800 shadow-xs'
                }`}
              >
                {googleIntegration?.status === 'CONNECTED' ? 'Disconnect Google Workspace' : 'Authorize Google Workspace'}
              </button>
            </div>
          </div>

          {/* Skyscanner Mobility Card */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-xl shadow-xs">
                  ✈️
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Skyscanner Global Flights</h3>
                  <p className="text-xs text-slate-500">Live Airline Fares & Seat Reservation</p>
                </div>
              </div>
              <span className="text-[10px] font-mono px-2.5 py-1 rounded-xl font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                CONNECTED
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Connects to Skyscanner mobile API for searching domestic and international flight options, locking seats, and issuing confirmed PNR boarding passes.
            </p>

            <div className="pt-2">
              <button
                disabled
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-slate-100 text-slate-500 border border-slate-200 cursor-default"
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
