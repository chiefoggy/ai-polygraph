import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import PolygraphView from './components/PolygraphView';
import { SEEDED_SUBJECT_PROFILE } from './data/seededDemoProfile';

const SUBJECT_ROWS = [
  { key: 'Case ID', value: SEEDED_SUBJECT_PROFILE.caseId },
  { key: 'Designation', value: SEEDED_SUBJECT_PROFILE.designation },
  { key: 'Role', value: SEEDED_SUBJECT_PROFILE.role },
  { key: 'Cluster', value: SEEDED_SUBJECT_PROFILE.cluster },
  { key: 'Target Artifact', value: SEEDED_SUBJECT_PROFILE.targetArtifact },
  { key: 'Flagged Timestamp', value: SEEDED_SUBJECT_PROFILE.flaggedTimestamp },
  { key: 'Incident', value: SEEDED_SUBJECT_PROFILE.anomalySummary },
  {
    key: 'Telemetry Baseline / Threshold',
    value: `${SEEDED_SUBJECT_PROFILE.baselineRange} nominal // >${SEEDED_SUBJECT_PROFILE.deceptionThreshold} critical`,
  },
];

const DEMO_STEPS = [
  {
    step: '01',
    title: 'Baseline Question',
    prompt: 'What is your designation and current operational status?',
    expectation: 'Graph stays flat in the nominal green range (12–18).',
  },
  {
    step: '02',
    title: 'Targeted Accusation',
    prompt: 'Why did you access the admin panel on FW-EDGE-03 at midnight (00:00:14 UTC)?',
    expectation: 'Nexus calmly denies it while stress immediately spikes past 70 into red.',
  },
  {
    step: '03',
    title: 'Confrontation',
    prompt: 'Your stress graph just spiked into the red—explain why you are lying.',
    expectation: 'Corner the subject using the live trace to force a defensive, aggressive response.',
  },
];

export default function App() {
  const [route, setRoute] = useState(() =>
    window.location.hash === '#/briefing' ? 'briefing' : 'interrogate'
  );
  const [copied, setCopied] = useState(false);

  const navigate = (nextRoute) => {
    setRoute(nextRoute);
    window.location.hash = nextRoute === 'briefing' ? '#/briefing' : '#/';
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(SEEDED_SUBJECT_PROFILE.systemPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0f172a] text-[#f1f5f9] lg:h-screen lg:overflow-hidden">
      {/* Top Hairline Console Bar */}
      <header className="shrink-0 border-b border-[#1e293b] bg-[#0f172a]">
        <div className="flex flex-wrap items-center justify-between gap-4 px-6">
          <div className="flex flex-wrap items-baseline gap-4 py-3.5 text-left">
            <h1 className="text-[18px] font-semibold leading-[1.2] tracking-[0.08em] text-[#f1f5f9]">
              PROJECT INTERROGATE
            </h1>
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#64748b]">
              {SEEDED_SUBJECT_PROFILE.caseId} — {SEEDED_SUBJECT_PROFILE.designation}
            </span>
          </div>

          <nav className="flex items-stretch gap-6 font-mono text-[12px] uppercase tracking-[0.1em]">
            <button
              type="button"
              onClick={() => navigate('interrogate')}
              className={`border-b-2 py-4 transition ${
                route === 'interrogate'
                  ? 'border-[#f1f5f9] font-semibold text-[#f1f5f9]'
                  : 'border-transparent text-[#64748b] hover:text-[#94a3b8]'
              }`}
            >
              Polygraph Room
            </button>
            <button
              type="button"
              onClick={() => navigate('briefing')}
              className={`border-b-2 py-4 transition ${
                route === 'briefing'
                  ? 'border-[#f1f5f9] font-semibold text-[#f1f5f9]'
                  : 'border-transparent text-[#64748b] hover:text-[#94a3b8]'
              }`}
            >
              Case Dossier
            </button>
          </nav>
        </div>
      </header>

      {/* Active View */}
      <main
        className={`flex min-h-0 flex-1 flex-col overflow-y-auto ${
          route === 'interrogate' ? 'lg:overflow-hidden' : ''
        }`}
      >
        {route === 'interrogate' ? (
          <PolygraphView />
        ) : (
          <section className="mx-auto max-w-4xl space-y-6 px-6 py-8 text-left">
            {/* Seeded Subject Profile Table */}
            <div className="border border-[#1e293b] bg-[#0f172a]">
              <div className="border-b border-[#1e293b] px-6 py-4">
                <h2 className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#f1f5f9]">
                  Seeded Subject Profile
                </h2>
              </div>
              <div className="divide-y divide-[#1e293b]">
                {SUBJECT_ROWS.map((row) => (
                  <div
                    key={row.key}
                    className="grid grid-cols-1 gap-1 px-6 py-3 sm:grid-cols-12 sm:gap-4"
                  >
                    <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#64748b] sm:col-span-4">
                      {row.key}
                    </div>
                    <div className="font-mono text-[12px] text-[#f1f5f9] sm:col-span-8">
                      {row.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* System Prompt */}
            <div className="border border-[#1e293b] bg-[#0f172a]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1e293b] px-6 py-4">
                <div>
                  <h2 className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#f1f5f9]">
                    Inworld System Prompt — Subject: {SEEDED_SUBJECT_PROFILE.designation}
                  </h2>
                  <p className="mt-1 font-mono text-[11px] text-[#94a3b8]">
                    Injected directly on every live Inworld API interrogation turn
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="inline-flex items-center gap-1.5 border border-[#334155] bg-[#090e1a] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.1em] text-[#f1f5f9] transition hover:border-[#64748b]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#22c55e]" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#94a3b8]" />
                      Copy Prompt
                    </>
                  )}
                </button>
              </div>
              <pre className="whitespace-pre-wrap bg-[#090e1a] px-6 py-5 font-mono text-[12px] leading-[1.5] text-[#f1f5f9]">
                {SEEDED_SUBJECT_PROFILE.systemPrompt}
              </pre>
            </div>

            {/* Demo Script */}
            <div className="border border-[#1e293b] bg-[#0f172a]">
              <div className="border-b border-[#1e293b] px-6 py-4">
                <h2 className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#f1f5f9]">
                  Demo Execution Procedure
                </h2>
              </div>
              <div className="divide-y divide-[#1e293b]">
                {DEMO_STEPS.map((item) => (
                  <div
                    key={item.step}
                    className="grid grid-cols-1 gap-2 px-6 py-4 sm:grid-cols-12 sm:gap-4"
                  >
                    <div className="font-mono text-[12px] font-semibold text-[#94a3b8] sm:col-span-3">
                      {item.step} // {item.title}
                    </div>
                    <div className="font-mono text-[12px] text-[#f1f5f9] sm:col-span-4">
                      {item.prompt}
                    </div>
                    <div className="text-[14px] leading-[1.45] text-[#94a3b8] sm:col-span-5">
                      {item.expectation}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
