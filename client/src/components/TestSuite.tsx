import React, { useState } from 'react';
import { TestResultItem } from '../types.js';
import { Play, CheckCircle2, XCircle } from 'lucide-react';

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
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-extrabold text-slate-900">Acceptance Test Studio (PRD Section 13)</h2>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
              Definition of Done
            </span>
          </div>
          <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-relaxed">
            Automated regression coverage verifying all P0 journeys, replay defense, prompt-injection containment, quick-commerce, and travel bookings.
          </p>
        </div>

        <button
          onClick={handleRunTests}
          disabled={isRunning}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs shadow-xs transition-all active:scale-95 ${
            isRunning
              ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
              : 'bg-slate-900 hover:bg-slate-800 text-white shadow-slate-900/10'
          }`}
        >
          {isRunning ? (
            <>
              <div className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></div>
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
            ? 'bg-white border-emerald-200 text-emerald-900 shadow-xs'
            : 'bg-rose-50 border-rose-200 text-rose-900'
        }`}>
          <div className="flex items-center gap-3.5">
            {allPassed ? (
              <CheckCircle2 className="w-6 h-6 text-emerald-600" />
            ) : (
              <XCircle className="w-6 h-6 text-rose-600" />
            )}
            <div>
              <div className="font-extrabold text-sm text-slate-900">
                {allPassed ? '100% PRD Acceptance Criteria Passed (14/14)' : 'Some Tests Failed'}
              </div>
              <div className="text-xs text-slate-600 mt-0.5">{summary}</div>
            </div>
          </div>

          <div className="text-xs font-mono font-bold px-3 py-1 rounded-xl bg-slate-100 text-slate-800 border border-slate-200">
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
                ? 'bg-white border-slate-200 hover:border-slate-300 shadow-2xs'
                : 'bg-rose-50 border-rose-200'
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="mt-0.5">
                  {test.passed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-600" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                      {test.id}
                    </span>
                    <span className="text-xs font-bold text-slate-900">{test.name}</span>
                    <span className="text-[10px] font-mono text-slate-500 px-2 py-0.5 rounded bg-slate-50 border border-slate-200">
                      {test.category}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{test.description}</p>
                  {test.details && (
                    <div className="text-[11px] font-mono text-slate-600 bg-slate-50 p-2 rounded-xl mt-2 border border-slate-200">
                      Result: <span className="text-slate-900 font-semibold">{test.details}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="text-right shrink-0">
                <span className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-xl border ${
                  test.passed
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-rose-100 text-rose-800 border-rose-200'
                }`}>
                  {test.passed ? 'PASSED' : 'FAILED'}
                </span>
                <div className="text-[10px] text-slate-400 font-mono mt-1">{test.durationMs}ms</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
