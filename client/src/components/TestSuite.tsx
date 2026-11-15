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
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-extrabold text-white">Acceptance Test Studio (PRD Section 13)</h2>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-zinc-800 text-zinc-200 border border-zinc-700">
              Definition of Done
            </span>
          </div>
          <p className="text-xs text-zinc-400 mt-1 max-w-2xl leading-relaxed">
            Automated regression coverage verifying all P0 journeys, replay defense, prompt-injection containment, quick-commerce, and travel bookings.
          </p>
        </div>

        <button
          onClick={handleRunTests}
          disabled={isRunning}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs shadow-lg transition-all active:scale-95 ${
            isRunning
              ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
              : 'bg-zinc-100 hover:bg-white text-zinc-950 shadow-white/5'
          }`}
        >
          {isRunning ? (
            <>
              <div className="w-4 h-4 border-2 border-zinc-500 border-t-transparent rounded-full animate-spin"></div>
              <span>Executing Tests...</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-current" />
              <span>Run All 14 Acceptance Scenarios</span>
            </>
          )}
        </button>
      </div>

      {/* Summary Scorecard */}
      {summary && (
        <div className={`p-5 rounded-3xl border flex items-center justify-between ${
          allPassed
            ? 'bg-zinc-900 border-zinc-700 text-zinc-100'
            : 'bg-rose-950/30 border-rose-800/60 text-rose-300'
        }`}>
          <div className="flex items-center gap-3.5">
            {allPassed ? (
              <CheckCircle2 className="w-6 h-6 text-zinc-100" />
            ) : (
              <XCircle className="w-6 h-6 text-rose-400" />
            )}
            <div>
              <div className="font-extrabold text-sm">
                {allPassed ? '100% PRD Acceptance Criteria Passed (14/14)' : 'Some Tests Failed'}
              </div>
              <div className="text-xs text-zinc-400 mt-0.5">{summary}</div>
            </div>
          </div>

          <div className="text-xs font-mono font-bold px-3 py-1 rounded-xl bg-zinc-800 text-zinc-200 border border-zinc-700">
            {allPassed ? 'READY FOR MVP PILOT' : 'ACTION REQUIRED'}
          </div>
        </div>
      )}

      {/* Test Scenarios List */}
      <div className="space-y-3">
        {results.map(test => (
          <div
            key={test.id}
            className={`p-4 rounded-2xl border transition-all ${
              test.passed
                ? 'bg-zinc-900/80 border-zinc-800 hover:border-zinc-700'
                : 'bg-rose-950/20 border-rose-800/40'
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="mt-0.5">
                  {test.passed ? (
                    <CheckCircle2 className="w-4 h-4 text-zinc-200" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-400" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold text-zinc-400 bg-zinc-800 px-2 py-0.5 rounded">
                      {test.id}
                    </span>
                    <span className="text-xs font-bold text-white">{test.name}</span>
                    <span className="text-[10px] font-mono text-zinc-400 px-2 py-0.5 rounded bg-zinc-950 border border-zinc-800">
                      {test.category}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{test.description}</p>
                  {test.details && (
                    <div className="text-[11px] font-mono text-zinc-400 bg-zinc-950 p-2 rounded-xl mt-2 border border-zinc-850">
                      Result: <span className="text-zinc-200">{test.details}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="text-right shrink-0">
                <span className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-xl border ${
                  test.passed
                    ? 'bg-zinc-800 text-zinc-200 border-zinc-700'
                    : 'bg-rose-950 text-rose-300 border-rose-800'
                }`}>
                  {test.passed ? 'PASSED' : 'FAILED'}
                </span>
                <div className="text-[10px] text-zinc-500 font-mono mt-1">{test.durationMs}ms</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
