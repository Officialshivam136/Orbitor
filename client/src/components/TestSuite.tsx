import React, { useState } from 'react';
import { TestResultItem } from '../types.js';
import { Play, CheckCircle2, XCircle, Clock, ShieldCheck, Zap, AlertCircle } from 'lucide-react';

interface TestSuiteProps {
  onRunComplete?: () => void;
}

export const TestSuite: React.FC<TestSuiteProps> = ({ onRunComplete }) => {
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<TestResultItem[]>([]);
  const [summary, setSummary] = useState<string | null>(null);
  const [allPassed, setAllPassed] = useState<boolean | null>(null);

  const handleRunTests = async () => {
    setIsRunning(true);
    try {
      const res = await fetch('/api/test-suite/run', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setResults(data.results);
        setSummary(data.summary);
        setAllPassed(data.allPassed);
        if (onRunComplete) onRunComplete();
      }
    } catch (err) {
      console.error('Failed to run test suite:', err);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Test Suite Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-white">PRD Section 13 Acceptance Test Suite</h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              Definition of Done
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Automated regression coverage verifying all P0 journeys, approval replay defenses, prompt-injection containment, and idempotency guarantees.
          </p>
        </div>

        <button
          onClick={handleRunTests}
          disabled={isRunning}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs shadow-lg transition-all active:scale-95 ${
            isRunning
              ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
              : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/25'
          }`}
        >
          {isRunning ? (
            <>
              <div className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></div>
              <span>Running PRD Scenarios...</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-current" />
              <span>Run All 8 Acceptance Scenarios</span>
            </>
          )}
        </button>
      </div>

      {/* Summary Scorecard */}
      {summary && (
        <div className={`p-4 rounded-2xl border flex items-center justify-between ${
          allPassed
            ? 'bg-emerald-950/30 border-emerald-800/60 text-emerald-300'
            : 'bg-red-950/30 border-red-800/60 text-red-300'
        }`}>
          <div className="flex items-center gap-3">
            {allPassed ? (
              <CheckCircle2 className="w-6 h-6 text-emerald-400" />
            ) : (
              <XCircle className="w-6 h-6 text-red-400" />
            )}
            <div>
              <div className="font-bold text-sm">
                {allPassed ? '100% PRD Acceptance Criteria Passed' : 'Some Tests Failed'}
              </div>
              <div className="text-xs opacity-90">{summary}</div>
            </div>
          </div>

          <div className="text-xs font-mono font-semibold">
            Status: {allPassed ? 'READY FOR MVP PILOT' : 'ACTION REQUIRED'}
          </div>
        </div>
      )}

      {/* Test Scenarios List */}
      <div className="space-y-3">
        {results.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center space-y-3">
            <ShieldCheck className="w-10 h-10 text-emerald-400 mx-auto" />
            <h3 className="text-sm font-bold text-white">Click "Run All 8 Acceptance Scenarios" to Validate</h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Executes the full test matrix specified in PRD Section 13 including Journey A, B, C, D, Replay Defense, Hash Integrity, Prompt Injection, and Webhook Idempotency.
            </p>
          </div>
        ) : (
          results.map((test, index) => (
            <div
              key={test.id}
              className={`p-4 rounded-xl border transition-all ${
                test.passed
                  ? 'bg-slate-900 border-slate-800 hover:border-slate-700'
                  : 'bg-red-950/20 border-red-900/40'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-400">{test.id}</span>
                    <span className="text-[10px] uppercase font-bold text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
                      {test.category}
                    </span>
                    <h4 className="text-xs font-bold text-white">{test.name}</h4>
                  </div>
                  <p className="text-xs text-slate-400">{test.description}</p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>{test.durationMs}ms</span>
                  </span>

                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 ${
                    test.passed
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                      : 'bg-red-500/10 text-red-400 border border-red-500/30'
                  }`}>
                    {test.passed ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                    <span>{test.passed ? 'PASSED' : 'FAILED'}</span>
                  </span>
                </div>
              </div>

              {test.details && (
                <div className="mt-3 pt-2.5 border-t border-slate-800/80 font-mono text-[11px] text-slate-400 bg-slate-950/60 p-2.5 rounded-lg">
                  Assertion: {test.details}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
