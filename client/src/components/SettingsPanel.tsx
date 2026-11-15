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
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg">
        <h2 className="text-base font-bold text-white mb-1">Configuration & Credentials Manager</h2>
        <p className="text-xs text-slate-400">
          Configure production provider credentials or evaluate using the built-in deterministic sandbox engine. Secrets are isolated and never logged.
        </p>
      </div>

      {statusMessage && (
        <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-800/60 text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{statusMessage}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Execution Mode Selector */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Globe className="w-4 h-4 text-emerald-400" />
            <span>Agent Operating Mode</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div
              onClick={() => setMode('SANDBOX_SIMULATOR')}
              className={`p-4 rounded-xl border cursor-pointer transition-all ${
                mode === 'SANDBOX_SIMULATOR'
                  ? 'bg-slate-800 border-emerald-500 shadow-md ring-1 ring-emerald-500/30'
                  : 'bg-slate-950 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-emerald-400">Sandbox Simulator (Recommended for Demo)</span>
                {mode === 'SANDBOX_SIMULATOR' && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Uses local deterministic intent parsing and offline provider sandboxes. Zero external API keys or Meta accounts required to run 100% of features.
              </p>
            </div>

            <div
              onClick={() => setMode('PRODUCTION_CLOUD')}
              className={`p-4 rounded-xl border cursor-pointer transition-all ${
                mode === 'PRODUCTION_CLOUD'
                  ? 'bg-slate-800 border-emerald-500 shadow-md ring-1 ring-emerald-500/30'
                  : 'bg-slate-950 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-blue-400">Production Cloud Mode</span>
                {mode === 'PRODUCTION_CLOUD' && <CheckCircle2 className="w-4 h-4 text-blue-400" />}
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Connects live Meta WhatsApp Cloud API and Google Workspace APIs. Dispatches actual WhatsApp messages and syncs live email/calendar.
              </p>
            </div>
          </div>
        </div>

        {/* LLM Gateway Provider */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Key className="w-4 h-4 text-emerald-400" />
            <span>LLM Model Gateway (Google Gemini API)</span>
          </h3>

          <div>
            <label className="text-xs text-slate-400 block mb-1">Gemini API Key</label>
            <div className="relative">
              <input
                type="password"
                value={geminiApiKey}
                onChange={e => setGeminiApiKey(e.target.value)}
                placeholder={config?.hasGeminiKey ? `Active (${config.geminiApiKeyMasked})` : 'Enter AI Studio Gemini API Key...'}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Supports Gemini 1.5 Flash / Pro. When not set, the built-in deterministic engine powers all task understanding with zero latency.
            </p>
          </div>
        </div>

        {/* WhatsApp Business Platform Cloud API */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-emerald-400" />
            <span>Meta WhatsApp Business Platform Credentials</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-slate-400 block mb-1">Phone Number ID</label>
              <input
                type="text"
                value={whatsappPhoneId}
                onChange={e => setWhatsappPhoneId(e.target.value)}
                placeholder="e.g. 109842095829102"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">Webhook Verify Token</label>
              <input
                type="text"
                value={whatsappVerifyToken}
                onChange={e => setWhatsappVerifyToken(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="text-xs text-slate-400 block mb-1">WhatsApp System User Access Token</label>
              <input
                type="password"
                value={whatsappAccessToken}
                onChange={e => setWhatsappAccessToken(e.target.value)}
                placeholder={config?.hasWhatsappToken ? 'Token configured (Leave blank to keep)' : 'EAABw...'}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Webhook Callback Info Box */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs space-y-2">
            <div className="font-semibold text-slate-300">Meta Webhook Configuration Details:</div>
            <div className="flex items-center justify-between text-slate-400 bg-slate-900 p-2 rounded-lg font-mono text-[11px]">
              <span>Callback URL: https://your-server.com/api/webhook/whatsapp</span>
              <button
                type="button"
                onClick={() => copyToClipboard('https://your-server.com/api/webhook/whatsapp', 'url')}
                className="text-emerald-400 hover:text-emerald-300 text-[10px]"
              >
                {copiedField === 'url' ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <div className="flex items-center justify-between text-slate-400 bg-slate-900 p-2 rounded-lg font-mono text-[11px]">
              <span>Verify Token: {whatsappVerifyToken}</span>
              <button
                type="button"
                onClick={() => copyToClipboard(whatsappVerifyToken, 'token')}
                className="text-emerald-400 hover:text-emerald-300 text-[10px]"
              >
                {copiedField === 'token' ? 'Copied!' : 'Copy'}
              </button>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/25 transition-all"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Saving...' : 'Save Configuration'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
