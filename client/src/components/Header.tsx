// Project Orbit — Ultra-Modern Command Deck Header
// Features 3D neon glassmorphic tabs, live latency indicators, audio toggles, and pause switch

import React, { useState } from 'react';
import { Bot, Shield, CheckCircle2, Pause, Play, Download, Volume2, VolumeX, Sparkles, Activity } from 'lucide-react';
import { soundEffects } from '../utils/soundEffects.js';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isPaused: boolean;
  onTogglePause: () => void;
  onExport: () => void;
  pendingApprovalsCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  isPaused,
  onTogglePause,
  onExport,
  pendingApprovalsCount
}) => {
  const [soundOn, setSoundOn] = useState(true);

  const toggleSound = () => {
    soundEffects.enabled = !soundOn;
    setSoundOn(!soundOn);
    if (!soundOn) soundEffects.playSendPop();
  };

  const tabs = [
    { id: 'chat', label: 'WhatsApp Simulator', icon: '💬', badgeText: 'Live' },
    { id: 'tasks', label: 'State Machine DAG', icon: '🔄' },
    { id: 'approvals', label: 'Approvals Ledger', icon: '🛡️', badge: pendingApprovalsCount },
    { id: 'integrations', label: 'Connected Apps', icon: '⚡', badgeText: '7 Apps' },
    { id: 'reminders', label: 'Reminders Hub', icon: '⏰' },
    { id: 'memory', label: 'Memory & Privacy', icon: '🧠' },
    { id: 'audit', label: 'Audit Trail', icon: '📜' },
    { id: 'tests', label: 'Acceptance Suite', icon: '🧪', badgeText: '14 Tests' },
    { id: 'settings', label: 'Settings', icon: '⚙️' }
  ];

  return (
    <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-xl sticky top-0 z-50 shadow-2xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand & 3D Glowing Emblem */}
          <div className="flex items-center gap-3">
            <div className="relative group cursor-pointer">
              <div className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 opacity-60 blur group-hover:opacity-100 transition duration-500 animate-pulse"></div>
              <div className="relative w-11 h-11 rounded-2xl bg-slate-900 border border-emerald-500/50 flex items-center justify-center shadow-xl">
                <Bot className="w-6 h-6 text-emerald-400 group-hover:scale-110 transition-transform" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg text-white tracking-tight bg-gradient-to-r from-white via-slate-200 to-emerald-400 bg-clip-text text-transparent">
                  Project Orbit
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 flex items-center gap-1 shadow-sm">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                  <span>Neural Core 2.0</span>
                </span>
              </div>
              <p className="text-xs text-slate-400 flex items-center gap-2">
                <span>WhatsApp-First Universal Agent</span>
                <span className="text-slate-600">•</span>
                <span className="text-emerald-400/90 font-mono text-[11px] flex items-center gap-1">
                  <Activity className="w-3 h-3 text-emerald-400" />
                  <span>Latency: ~4ms</span>
                </span>
              </p>
            </div>
          </div>

          {/* Quick Controls */}
          <div className="flex items-center gap-2.5">
            {/* Sound Toggle */}
            <button
              onClick={toggleSound}
              className={`p-2 rounded-xl border text-xs font-medium transition-all ${
                soundOn
                  ? 'bg-slate-900 border-slate-700 text-emerald-400 hover:border-emerald-500'
                  : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-slate-400'
              }`}
              title={soundOn ? 'Audio Chimes Active (Click to mute)' : 'Audio Chimes Muted (Click to unmute)'}
            >
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {/* Pause / Resume Agent */}
            <button
              onClick={onTogglePause}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all shadow-md ${
                isPaused
                  ? 'bg-amber-950/40 text-amber-300 border-amber-600/50 hover:bg-amber-900/50 shadow-amber-900/20'
                  : 'bg-emerald-950/40 text-emerald-300 border-emerald-600/50 hover:bg-emerald-900/50 shadow-emerald-900/20'
              }`}
              title={isPaused ? 'Click to resume agent execution' : 'Click to pause agent execution'}
            >
              {isPaused ? <Play className="w-3.5 h-3.5 fill-current text-amber-400" /> : <Pause className="w-3.5 h-3.5 text-emerald-400" />}
              <span>{isPaused ? 'Agent Paused' : 'Agent Active'}</span>
            </button>

            {/* Export Data */}
            <button
              onClick={onExport}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-700 hover:bg-slate-800 transition-all shadow-sm"
              title="GDPR / DPDP User Data Export"
            >
              <Download className="w-3.5 h-3.5 text-slate-400" />
              <span>Export</span>
            </button>
          </div>
        </div>

        {/* Dynamic Navigation Tabs with 3D Indicator */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2.5 scrollbar-none pt-1">
          {tabs.map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  soundEffects.playSendPop();
                  setActiveTab(tab.id);
                }}
                className={`relative flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-all whitespace-nowrap border ${
                  isActive
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white border-emerald-400/40 shadow-lg shadow-emerald-500/20 font-bold'
                    : 'bg-slate-900/50 text-slate-400 border-slate-800/80 hover:text-slate-100 hover:border-slate-700 hover:bg-slate-800/60'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
                {typeof tab.badge === 'number' && tab.badge > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-rose-500 text-white font-extrabold animate-bounce shadow">
                    {tab.badge}
                  </span>
                )}
                {tab.badgeText && !tab.badge && (
                  <span className={`text-[9px] uppercase px-1.5 py-0.2 rounded font-bold ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-400'
                  }`}>
                    {tab.badgeText}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
