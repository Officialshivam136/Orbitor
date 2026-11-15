import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header.js';
import { WhatsAppSimulator } from './components/WhatsAppSimulator.js';
import { TaskTracker } from './components/TaskTracker.js';
import { ApprovalsLedger } from './components/ApprovalsLedger.js';
import { IntegrationsHub } from './components/IntegrationsHub.js';
import { RemindersHub } from './components/RemindersHub.js';
import { MemoryPrivacy } from './components/MemoryPrivacy.js';
import { AuditTrail } from './components/AuditTrail.js';
import { TestSuite } from './components/TestSuite.js';
import { SettingsPanel } from './components/SettingsPanel.js';
import { Task, Message, Approval, Reminder, MemoryItem, Integration, AuditEvent } from './types.js';

export function App() {
  const [activeTab, setActiveTab] = useState('chat');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([]);
  const [isPaused, setIsPaused] = useState(false);
  const [walletBalance, setWalletBalance] = useState<number>(1500);
  const [isLoading, setIsLoading] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [
        tasksRes,
        messagesRes,
        approvalsRes,
        integrationsRes,
        remindersRes,
        memoriesRes,
        auditRes,
        userRes
      ] = await Promise.all([
        fetch('/api/tasks').then(r => r.json()),
        fetch('/api/messages').then(r => r.json()),
        fetch('/api/approvals').then(r => r.json()),
        fetch('/api/integrations').then(r => r.json()),
        fetch('/api/reminders').then(r => r.json()),
        fetch('/api/memories').then(r => r.json()),
        fetch('/api/audit').then(r => r.json()),
        fetch('/api/user').then(r => r.json())
      ]);

      if (tasksRes.success) setTasks(tasksRes.tasks);
      if (messagesRes.success) setMessages(messagesRes.messages);
      if (approvalsRes.success) setApprovals(approvalsRes.approvals);
      if (integrationsRes.success) setIntegrations(integrationsRes.integrations);
      if (remindersRes.success) setReminders(remindersRes.reminders);
      if (memoriesRes.success) setMemories(memoriesRes.memories);
      if (auditRes.success) setAuditEvents(auditRes.events);
      if (userRes.success && userRes.user) {
        setIsPaused(userRes.user.status === 'PAUSED');
        if (typeof userRes.user.wallet_balance_inr === 'number') {
          setWalletBalance(userRes.user.wallet_balance_inr);
        }
      }
    } catch (err) {
      console.error('Error fetching dashboard state:', err);
    }
  }, []);

  useEffect(() => {
    fetchData();

    // Zero-latency real-time updates via Server-Sent Events (SSE)
    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource('/api/events');
      eventSource.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          if (parsed.type && parsed.type !== 'CONNECTED') {
            fetchData();
          }
        } catch (e) {
          // ignore parse error
        }
      };
    } catch (err) {
      console.warn('SSE connection failed, falling back to polling:', err);
    }

    const interval = setInterval(fetchData, 4000);
    return () => {
      clearInterval(interval);
      if (eventSource) eventSource.close();
    };
  }, [fetchData]);

  // Audio voice note upload (PRD Section 4 P2)
  const handleUploadAudio = async (blob: Blob, hintText?: string) => {
    setIsLoading(true);
    try {
      const formData = new FormData();
      formData.append('audio', blob, 'voice_note.webm');
      if (hintText) formData.append('hintText', hintText);

      await fetch('/api/messages/upload-audio', {
        method: 'POST',
        body: formData
      });
      await fetchData();
    } catch (err) {
      console.error('Audio upload failed:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Document file attachment upload (PRD Section 4 P1)
  const handleUploadFile = async (file: File) => {
    setIsLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      await fetch('/api/messages/upload-file', {
        method: 'POST',
        body: formData
      });
      await fetchData();
    } catch (err) {
      console.error('File upload failed:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Handlers
  const handleSendMessage = async (text: string) => {
    setIsLoading(true);
    // Instant optimistic UI update (0ms perceived latency)
    const optimisticMsg: Message = {
      id: `temp_opt_${Date.now()}`,
      conversation_id: 'conv_orbit_demo_01',
      direction: 'INBOUND',
      type: 'TEXT',
      content: text,
      timestamp: new Date().toISOString()
    };
    setMessages(prev => [...prev, optimisticMsg]);

    try {
      await fetch('/api/messages/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text })
      });
      await fetchData();
    } catch (err) {
      console.error('Failed to send message:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApprove = async (approvalId: string, decision: 'APPROVE' | 'DENY', simulateTamper?: boolean) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/approvals/${approvalId}/decide`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, simulateTamper })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Approval rejected');
      }
      await fetchData();
    } catch (err: any) {
      alert(`Approval Alert: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTogglePause = async () => {
    try {
      const nextPaused = !isPaused;
      const res = await fetch('/api/user/pause', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paused: nextPaused })
      });
      const data = await res.json();
      if (data.success) {
        setIsPaused(nextPaused);
        await fetchData();
      }
    } catch (err) {
      console.error('Failed to toggle agent status:', err);
    }
  };

  const handleExportData = async () => {
    try {
      const res = await fetch('/api/user/export', { method: 'POST' });
      const json = await res.json();
      if (json.success) {
        const blob = new Blob([JSON.stringify(json.data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `project-orbit-user-export-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      console.error('Failed to export data:', err);
    }
  };

  const handlePurgeAccount = async () => {
    try {
      const res = await fetch('/api/user/delete', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        alert('All personal data has been deleted in compliance with privacy regulations.');
        window.location.reload();
      }
    } catch (err) {
      console.error('Failed to purge account:', err);
    }
  };

  const handleToggleIntegration = async (provider: string, connected: boolean) => {
    try {
      await fetch('/api/integrations/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, connected })
      });
      await fetchData();
    } catch (err) {
      console.error('Failed to toggle integration:', err);
    }
  };

  const handleCreateReminder = async (text: string, dueAt: string) => {
    try {
      await fetch('/api/reminders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, dueAt })
      });
      await fetchData();
    } catch (err) {
      console.error('Failed to create reminder:', err);
    }
  };

  const handleSnoozeReminder = async (id: string, minutes: number) => {
    try {
      await fetch(`/api/reminders/${id}/snooze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ minutes })
      });
      await fetchData();
    } catch (err) {
      console.error('Failed to snooze reminder:', err);
    }
  };

  const handleCancelReminder = async (id: string) => {
    try {
      await fetch(`/api/reminders/${id}`, { method: 'DELETE' });
      await fetchData();
    } catch (err) {
      console.error('Failed to cancel reminder:', err);
    }
  };

  const handleAddMemory = async (key: string, value: string, category: string) => {
    try {
      await fetch('/api/memories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, value, category })
      });
      await fetchData();
    } catch (err) {
      console.error('Failed to add memory item:', err);
    }
  };

  const handleDeleteMemory = async (id: string) => {
    try {
      await fetch(`/api/memories/${id}`, { method: 'DELETE' });
      await fetchData();
    } catch (err) {
      console.error('Failed to delete memory item:', err);
    }
  };

  const handleResetConversation = async () => {
    try {
      await fetch('/api/messages/reset', { method: 'POST' });
      await fetchData();
    } catch (err) {
      console.error('Failed to reset conversation:', err);
    }
  };

  const pendingApprovalsCount = approvals.filter(a => a.decision === 'PENDING').length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans relative selection:bg-emerald-500 selection:text-black">
      {/* Dynamic 3D Ambient Glow Backdrops */}
      <div className="fixed top-0 left-1/4 w-[500px] h-[500px] bg-emerald-500/10 rounded-full blur-[140px] pointer-events-none -z-10"></div>
      <div className="fixed bottom-10 right-1/4 w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-[140px] pointer-events-none -z-10"></div>
      <div className="fixed top-1/2 right-10 w-[300px] h-[300px] bg-sky-500/5 rounded-full blur-[100px] pointer-events-none -z-10"></div>
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isPaused={isPaused}
        onTogglePause={handleTogglePause}
        onExport={handleExportData}
        pendingApprovalsCount={pendingApprovalsCount}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {activeTab === 'chat' && (
          <WhatsAppSimulator
            messages={messages}
            onSendMessage={handleSendMessage}
            onApprove={handleApprove}
            isLoading={isLoading}
            onReset={handleResetConversation}
            onUploadAudio={handleUploadAudio}
            onUploadFile={handleUploadFile}
            walletBalance={walletBalance}
            onSetWalletBalance={async (bal) => {
              setWalletBalance(bal);
              try {
                await fetch('/api/user/wallet-balance', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ balance: bal })
                });
                await fetchData();
              } catch (err) {
                console.error('Failed to update wallet balance:', err);
              }
            }}
          />
        )}

        {activeTab === 'tasks' && (
          <TaskTracker tasks={tasks} onRefresh={fetchData} />
        )}

        {activeTab === 'approvals' && (
          <ApprovalsLedger
            approvals={approvals}
            onDecide={handleApprove}
            isLoading={isLoading}
          />
        )}

        {activeTab === 'integrations' && (
          <IntegrationsHub
            integrations={integrations}
            onToggleIntegration={handleToggleIntegration}
            isLoading={isLoading}
          />
        )}

        {activeTab === 'reminders' && (
          <RemindersHub
            reminders={reminders}
            onCreateReminder={handleCreateReminder}
            onSnoozeReminder={handleSnoozeReminder}
            onCancelReminder={handleCancelReminder}
            isLoading={isLoading}
          />
        )}

        {activeTab === 'memory' && (
          <MemoryPrivacy
            memories={memories}
            onAddMemory={handleAddMemory}
            onDeleteMemory={handleDeleteMemory}
            onExportData={handleExportData}
            onPurgeAccount={handlePurgeAccount}
            isLoading={isLoading}
          />
        )}

        {activeTab === 'audit' && (
          <AuditTrail auditEvents={auditEvents} />
        )}

        {activeTab === 'tests' && (
          <TestSuite onRunComplete={fetchData} />
        )}

        {activeTab === 'settings' && (
          <SettingsPanel onSaved={fetchData} />
        )}
      </main>
    </div>
  );
}

export default App;
