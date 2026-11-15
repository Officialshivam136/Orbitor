import React, { useState, useEffect } from 'react';
import { OrbitConfig } from '../types.js';
import { CheckCircle2, Save, Database, Activity, RefreshCw } from 'lucide-react';

interface SettingsPanelProps {
  onSaved?: () => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({ onSaved }) => {
  const [config, setConfig] = useState<OrbitConfig | null>(null);
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [whatsappPhoneId, setWhatsappPhoneId] = useState('');
  const [whatsappAccessToken, setWhatsappAccessToken] = useState('');
  const [whatsappVerifyToken, setWhatsappVerifyToken] = useState('');
  const [whatsappAppSecret, setWhatsappAppSecret] = useState('');
  const [googleClientId, setGoogleClientId] = useState('');
  const [googleClientSecret, setGoogleClientSecret] = useState('');
  const [mode, setMode] = useState<'SANDBOX_SIMULATOR' | 'PRODUCTION_CLOUD'>('SANDBOX_SIMULATOR');
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [compactStats, setCompactStats] = useState<any>(null);
  const [isCompacting, setIsCompacting] = useState(false);

  const fetchConfig = async () => {
    try {
      const res = await fetch('/api/settings');
      const data = await res.json();
      if (data.success && data.config) {
        setConfig(data.config);
        setWhatsappPhoneId(data.config.whatsappPhoneNumberId || '');
        setWhatsappVerifyToken(data.config.whatsappVerifyToken || 'orbit_pilot_verify_token_2026');
        setGoogleClientId(data.config.googleClientId || '');
        setMode(data.config.mode || 'SANDBOX_SIMULATOR');
      }
    } catch (err) {
      console.error('Failed to load settings:', err);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          geminiApiKey: geminiApiKey || undefined,
          whatsappPhoneNumberId: whatsappPhoneId,
          whatsappAccessToken: whatsappAccessToken || undefined,
          whatsappVerifyToken: whatsappVerifyToken,
          whatsappAppSecret: whatsappAppSecret || undefined,
          googleClientId: googleClientId,
          googleClientSecret: googleClientSecret || undefined,
          mode
        })
      });
      const data = await res.json();
      if (data.success) {
        setConfig(data.config);
        setStatusMessage('Settings updated successfully!');
        setGeminiApiKey('');
        setWhatsappAccessToken('');
        setWhatsappAppSecret('');
        setGoogleClientSecret('');
        if (onSaved) onSaved();
      }
    } catch (err) {
      console.error('Failed to save settings:', err);
      setStatusMessage('Error saving configuration.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCompact = async () => {
    setIsCompacting(true);
    try {
      const res = await fetch('/api/admin/compact', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setCompactStats(data);
        setStatusMessage(`Storage vacuumed! Reduced database by ${Math.round((1 - data.result.afterBytes / (data.result.beforeBytes || 1)) * 100)}% (current size: ${data.currentStats.sizeKb} KB).`);
      }
    } catch (err) {
      console.error('Compaction failed:', err);
    } finally {
      setIsCompacting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs">
        <h2 className="text-base font-extrabold text-slate-900 mb-1">Configuration & Credentials Studio</h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          Manage your production and sandbox keys. You can operate in local simulation mode or connect official Meta Cloud API & Google OAuth keys.
        </p>
      </div>

      {statusMessage && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl p-4 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{statusMessage}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Runtime Mode Selector */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-mono">
            Environment Operating Mode
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div
              onClick={() => setMode('SANDBOX_SIMULATOR')}
              className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                mode === 'SANDBOX_SIMULATOR'
                  ? 'bg-slate-50 border-slate-900 ring-1 ring-slate-900/10 shadow-xs'
                  : 'bg-white border-slate-200 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-xs text-slate-900">🧪 Sandbox Simulator Node</span>
                {mode === 'SANDBOX_SIMULATOR' && (
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-900"></span>
                )}
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Internal testing with high-fidelity mock tools, instant verification, and zero API costs.
              </p>
            </div>

            <div
              onClick={() => setMode('PRODUCTION_CLOUD')}
              className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                mode === 'PRODUCTION_CLOUD'
                  ? 'bg-slate-50 border-slate-900 ring-1 ring-slate-900/10 shadow-xs'
                  : 'bg-white border-slate-200 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-xs text-slate-900">⚡ Production Cloud API</span>
                {mode === 'PRODUCTION_CLOUD' && (
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-900"></span>
                )}
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Connect live Meta WhatsApp Cloud Webhooks and live Google OAuth 2.0 endpoints.
              </p>
            </div>
          </div>
        </div>

        {/* Gemini API Key */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-mono">
              Google Gemini LLM Credentials
            </h3>
            <span className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full ${
              config?.hasGeminiKey ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-slate-100 text-slate-600 border border-slate-200'
            }`}>
              {config?.hasGeminiKey ? 'KEY CONFIGURED' : 'RUNNING LOCAL FALLBACK'}
            </span>
          </div>

          <div>
            <label className="text-xs text-slate-600 block mb-1">Gemini API Key</label>
            <input
              type="password"
              value={geminiApiKey}
              onChange={e => setGeminiApiKey(e.target.value)}
              placeholder={config?.hasGeminiKey ? '••••••••••••••••••••••••' : 'AIzaSy... (Leave empty to use local engine)'}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-slate-400 font-mono"
            />
          </div>
        </div>

        {/* WhatsApp Meta Cloud API */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-mono">
            Meta WhatsApp Cloud API Configuration
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-slate-600 block mb-1">WhatsApp Phone Number ID</label>
              <input
                type="text"
                value={whatsappPhoneId}
                onChange={e => setWhatsappPhoneId(e.target.value)}
                placeholder="e.g. 109823487123984"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-slate-400 font-mono"
              />
            </div>

            <div>
              <label className="text-xs text-slate-600 block mb-1">Verify Token (Webhook Challenge)</label>
              <input
                type="text"
                value={whatsappVerifyToken}
                onChange={e => setWhatsappVerifyToken(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-slate-400 font-mono"
              />
            </div>

            <div className="md:col-span-2">
              <label className="text-xs text-slate-600 block mb-1">System User Access Token</label>
              <input
                type="password"
                value={whatsappAccessToken}
                onChange={e => setWhatsappAccessToken(e.target.value)}
                placeholder={config?.hasWhatsappToken ? '••••••••••••••••••••••••' : 'EAAG...'}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-slate-400 font-mono"
              />
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isSaving}
            className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-xs transition-all active:scale-95"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Saving...' : 'Save Configuration'}</span>
          </button>
        </div>
      </form>

      {/* Production Storage & Scalability Vacuum Engine */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-mono flex items-center gap-2">
              <Database className="w-4 h-4 text-slate-700" />
              <span>Storage Maintenance & Vacuum Engine</span>
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              Prunes old completed test tasks, bounds audit event logs to sliding windows, and optimizes disk I/O for high-concurrency production deployments.
            </p>
          </div>

          <button
            type="button"
            onClick={handleCompact}
            disabled={isCompacting}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-300 shadow-2xs transition-all active:scale-95 shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isCompacting ? 'animate-spin' : ''}`} />
            <span>{isCompacting ? 'Vacuuming...' : 'Vacuum & Compact DB'}</span>
          </button>
        </div>

        {compactStats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl">
              <div className="text-[10px] text-slate-500 uppercase font-bold">Storage Size</div>
              <div className="text-sm font-black text-slate-900 font-mono mt-0.5">{compactStats.currentStats.sizeKb} KB</div>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl">
              <div className="text-[10px] text-slate-500 uppercase font-bold">Active Messages</div>
              <div className="text-sm font-black text-slate-900 font-mono mt-0.5">{compactStats.currentStats.messagesCount}</div>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl">
              <div className="text-[10px] text-slate-500 uppercase font-bold">Total Tasks</div>
              <div className="text-sm font-black text-slate-900 font-mono mt-0.5">{compactStats.currentStats.tasksCount}</div>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl">
              <div className="text-[10px] text-slate-500 uppercase font-bold">Audit Events</div>
              <div className="text-sm font-black text-slate-900 font-mono mt-0.5">{compactStats.currentStats.auditEventsCount}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
