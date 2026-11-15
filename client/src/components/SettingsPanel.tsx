import React, { useState, useEffect } from 'react';
import { OrbitConfig } from '../types.js';
import { Key, Shield, Smartphone, Globe, CheckCircle2, Copy, Save, ExternalLink, RefreshCw } from 'lucide-react';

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
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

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

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 2000);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-xl">
        <h2 className="text-base font-extrabold text-white mb-1">Configuration & Credentials Studio</h2>
        <p className="text-xs text-zinc-400 leading-relaxed">
          Manage your production and sandbox keys. You can operate in local simulation mode or connect official Meta Cloud API & Google OAuth keys.
        </p>
      </div>

      {statusMessage && (
        <div className="bg-zinc-800 border border-zinc-700 text-zinc-200 rounded-2xl p-4 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-zinc-100" />
          <span>{statusMessage}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Runtime Mode Selector */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-xl space-y-4">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
            Environment Operating Mode
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div
              onClick={() => setMode('SANDBOX_SIMULATOR')}
              className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                mode === 'SANDBOX_SIMULATOR'
                  ? 'bg-zinc-800 border-white ring-1 ring-white/20'
                  : 'bg-zinc-950 border-zinc-800 hover:bg-zinc-850'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-xs text-white">🧪 Sandbox Simulator Node</span>
                {mode === 'SANDBOX_SIMULATOR' && (
                  <span className="w-2 h-2 rounded-full bg-white"></span>
                )}
              </div>
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                Internal testing with high-fidelity mock tools, instant verification, and zero API costs.
              </p>
            </div>

            <div
              onClick={() => setMode('PRODUCTION_CLOUD')}
              className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                mode === 'PRODUCTION_CLOUD'
                  ? 'bg-zinc-800 border-white ring-1 ring-white/20'
                  : 'bg-zinc-950 border-zinc-800 hover:bg-zinc-850'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-xs text-white">⚡ Production Cloud API</span>
                {mode === 'PRODUCTION_CLOUD' && (
                  <span className="w-2 h-2 rounded-full bg-white"></span>
                )}
              </div>
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                Connect live Meta WhatsApp Cloud Webhooks and live Google OAuth 2.0 endpoints.
              </p>
            </div>
          </div>
        </div>

        {/* Gemini API Key */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
              Google Gemini LLM Credentials
            </h3>
            <span className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full ${
              config?.hasGeminiKey ? 'bg-zinc-800 text-zinc-200 border border-zinc-700' : 'bg-zinc-950 text-zinc-500 border border-zinc-800'
            }`}>
              {config?.hasGeminiKey ? 'KEY CONFIGURED' : 'RUNNING LOCAL FALLBACK'}
            </span>
          </div>

          <div>
            <label className="text-xs text-zinc-400 block mb-1">Gemini API Key</label>
            <input
              type="password"
              value={geminiApiKey}
              onChange={e => setGeminiApiKey(e.target.value)}
              placeholder={config?.hasGeminiKey ? '••••••••••••••••••••••••' : 'AIzaSy... (Leave empty to use local engine)'}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-zinc-500 font-mono"
            />
          </div>
        </div>

        {/* WhatsApp Meta Cloud API */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-xl space-y-4">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
            Meta WhatsApp Cloud API Configuration
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-zinc-400 block mb-1">WhatsApp Phone Number ID</label>
              <input
                type="text"
                value={whatsappPhoneId}
                onChange={e => setWhatsappPhoneId(e.target.value)}
                placeholder="e.g. 109823487123984"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-zinc-500 font-mono"
              />
            </div>

            <div>
              <label className="text-xs text-zinc-400 block mb-1">Verify Token (Webhook Challenge)</label>
              <input
                type="text"
                value={whatsappVerifyToken}
                onChange={e => setWhatsappVerifyToken(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-zinc-500 font-mono"
              />
            </div>

            <div className="md:col-span-2">
              <label className="text-xs text-zinc-400 block mb-1">System User Access Token</label>
              <input
                type="password"
                value={whatsappAccessToken}
                onChange={e => setWhatsappAccessToken(e.target.value)}
                placeholder={config?.hasWhatsappToken ? '••••••••••••••••••••••••' : 'EAAG...'}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-zinc-500 font-mono"
              />
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isSaving}
            className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-zinc-100 hover:bg-white text-zinc-950 font-bold text-xs shadow-xl transition-all active:scale-95"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Saving...' : 'Save Configuration'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
