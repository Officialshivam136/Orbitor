// Project Orbit — Studio Command Deck Header
// Neutral Platinum & Crisp Slate Design

import React, { useState } from 'react';
import { Bot, Shield, CheckCircle2, Pause, Play, Download, Volume2, VolumeX, Sparkles, Activity, Layers, Cpu, Lock } from 'lucide-react';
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
    { id: 'chat', label: 'Live Agent Node', icon: '💬', badgeText: 'Live' },
    { id: 'tasks', label: 'Execution DAG', icon: '🔄' },
    { id: 'approvals', label: 'Approval Ledger', icon: '🛡️', badge: pendingApprovalsCount },
    { id: 'integrations', label: 'Device Apps', icon: '📱', badgeText: '7 Connected' },
    { id: 'reminders', label: 'Reminders', icon: '⏰' },
    { id: 'memory', label: 'Neural Memory', icon: '🧠' },
    { id: 'audit', label: 'Audit Trail', icon: '📜' },
    { id: 'tests', label: 'Test Studio', icon: '🧪', badgeText: '14/14' },
    { id: 'settings', label: 'Settings', icon: '⚙️' }
  ];

  return (
    <header className="border-b border-slate-250 bg-white/95 backdrop-blur-xl sticky top-0 z-50 shadow-xs">
      {/* Top Environment Context Ribbon */}
      <div className="border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-1.5 text-[11px] flex flex-wrap items-center justify-between gap-3 text-slate-600 bg-slate-50/80">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 font-mono text-slate-800 font-semibold">
            <span className="w-2 h-2 rounded-full bg-slate-900 animate-pulse"></span>
            <span>NODE-01: MUMBAI REGION</span>
          </div>
          <span className="text-slate-300">|</span>
          <div className="flex items-center gap-1 text-slate-600">
            <Lock className="w-3 h-3 text-slate-500" />
            <span>SHA-256 Vault: Enforced</span>
          </div>
          <span className="text-slate-300 hidden sm:inline">|</span>
          <div className="hidden sm:flex items-center gap-1 font-mono text-slate-600">
            <Activity className="w-3 h-3 text-slate-500" />
            <span>Telemetry: 3.2ms</span>
          </div>
        </div>

        <div className="flex items-center gap-3 text-[10px] font-mono">
          <span className="text-slate-500">ENV: PRODUCTION-V2</span>
          <span className="text-slate-300">•</span>
          <span className="text-slate-700 font-bold">100% PRD COMPLIANT</span>
        </div>
      </div>

      {/* Main Command Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Brand Emblem */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="relative group cursor-pointer">
              <div className="w-10 h-10 rounded-2xl bg-slate-100 border border-slate-300 flex items-center justify-center shadow-xs group-hover:border-slate-400 transition-all">
                <Bot className="w-5 h-5 text-slate-900 group-hover:scale-110 transition-transform" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-base text-slate-900 tracking-tight">
                  Project Orbit
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs">
                  Neural Studio
                </span>
              </div>
              <p className="text-xs text-slate-500 flex items-center gap-2">
                <span>Autonomous Mobile Assistant</span>
              </p>
            </div>
          </div>

          {/* Center Navigation Pills */}
          <nav className="hidden xl:flex items-center gap-1 bg-slate-100/90 border border-slate-200 p-1 rounded-2xl shadow-inner">
            {tabs.map(tab => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all relative ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                  }`}
                >
                  <span>{tab.icon}</span>
                  <span>{tab.label}</span>

                  {typeof tab.badge === 'number' && tab.badge > 0 && (
                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                      isActive ? 'bg-white text-slate-900' : 'bg-amber-100 text-amber-800 border border-amber-300'
                    }`}>
                      {tab.badge}
                    </span>
                  )}

                  {tab.badgeText && (
                    <span className={`px-1.5 py-0.2 rounded text-[9px] font-mono font-bold ${
                      isActive ? 'bg-slate-800 text-slate-200' : 'bg-slate-200 text-slate-700'
                    }`}>
                      {tab.badgeText}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Audio Toggle */}
            <button
              onClick={toggleSound}
              className={`p-2 rounded-xl border text-xs font-medium transition-all ${
                soundOn
                  ? 'bg-slate-100 border-slate-300 text-slate-800 hover:border-slate-400'
                  : 'bg-white border-slate-200 text-slate-400 hover:text-slate-600'
              }`}
              title={soundOn ? 'Audio active (Click to mute)' : 'Audio muted (Click to unmute)'}
            >
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {/* Pause / Resume Agent */}
            <button
              onClick={onTogglePause}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all shadow-2xs ${
                isPaused
                  ? 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
                  : 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
              }`}
            >
              {isPaused ? (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Resume</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pause Node</span>
                </>
              )}
            </button>

            {/* Export Ledger Data */}
            <button
              onClick={onExport}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-250 transition-all shadow-2xs"
              title="Export complete GDPR ledger"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile & Tablet Secondary Tab Bar */}
        <div className="xl:hidden flex items-center gap-1 overflow-x-auto py-2.5 border-t border-slate-200 scrollbar-none">
          {tabs.map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 bg-white border border-slate-200'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
                {typeof tab.badge === 'number' && tab.badge > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                    {tab.badge}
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
