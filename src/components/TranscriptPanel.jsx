import React, { useEffect, useRef, useState } from 'react';
import { CornerDownLeft, FileText } from 'lucide-react';
import { STRESS_THRESHOLD } from '../utils/emotionMapper';
import { SEEDED_DEMO_CUES, SEEDED_SUBJECT_PROFILE } from '../data/seededDemoProfile';

export default function TranscriptPanel({
  messages,
  isConnected,
  isAiSpeaking,
  onSendMessage,
}) {
  const [inputText, setInputText] = useState('');
  const scrollRef = useRef(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isAiSpeaking]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed || !isConnected) return;
    onSendMessage(trimmed);
    setInputText('');
  };

  return (
    <section className="flex h-full min-h-[420px] flex-col bg-[#0f172a]">
      {/* Stenography Header */}
      <div className="flex items-center justify-between border-b border-[#1e293b] px-6 py-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#94a3b8]" />
            <h2 className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#f1f5f9]">
              Stenography Record
            </h2>
          </div>
          <p className="font-mono text-[11px] leading-[1.3] text-[#94a3b8]">
            {SEEDED_SUBJECT_PROFILE.designation} // {SEEDED_SUBJECT_PROFILE.role}
          </p>
        </div>
        <span className="font-mono text-[11px] tabular-nums text-[#64748b]">
          {String(messages.length).padStart(2, '0')} ENTRIES
        </span>
      </div>

      {/* Scrolling Forensic Log */}
      <div
        ref={scrollRef}
        className="interrogate-scroll flex-1 divide-y divide-[#1e293b] overflow-y-auto"
      >
        {messages.length === 0 ? (
          <div className="px-6 py-5 text-left">
            <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#64748b]">
              00:00:00 // RECORD STANDBY
            </div>
            <p className="mt-2 text-[14px] leading-[1.45] text-[#94a3b8]">
              Session is offline. Connect below or click Seed Demo to preview the full interrogation arc.
            </p>
          </div>
        ) : (
          messages.map((entry) => {
            const isNexus = entry.sender === 'NEXUS';
            const isSystem = entry.sender === 'SYSTEM';

            if (isSystem) {
              return (
                <div key={entry.id} className="bg-[#090e1a]/60 px-6 py-2.5 font-mono text-[11px] text-[#64748b]">
                  <span className="mr-3 tabular-nums">{entry.timestamp}</span>
                  <span>// {entry.text}</span>
                </div>
              );
            }

            const highStress =
              typeof entry.stressSnapshot === 'number' &&
              entry.stressSnapshot > STRESS_THRESHOLD;

            return (
              <div key={entry.id} className="px-6 py-3.5 text-left">
                <div className="mb-1 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.1em]">
                    <span className="tabular-nums text-[#64748b]">{entry.timestamp}</span>
                    <span className={isNexus ? 'font-semibold text-[#f1f5f9]' : 'text-[#94a3b8]'}>
                      {isNexus ? SEEDED_SUBJECT_PROFILE.designation : 'INTERROGATOR'}
                    </span>
                  </div>
                  {isNexus && typeof entry.stressSnapshot === 'number' && (
                    <span
                      className={`font-mono text-[11px] font-semibold tabular-nums ${
                        highStress ? 'text-[#ef4444]' : 'text-[#22c55e]'
                      }`}
                    >
                      STRESS {entry.stressSnapshot}
                    </span>
                  )}
                </div>
                <p className="text-[14px] leading-[1.45] text-[#f1f5f9]">{entry.text}</p>
              </div>
            );
          })
        )}
      </div>

      {/* Dense Single-Line Interrogation Cues */}
      <div className="border-t border-[#1e293b] px-6 py-3">
        <div className="mb-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[#64748b]">
          Interrogation Cues
        </div>
        <div className="divide-y divide-[#1e293b] border border-[#1e293b]">
          {SEEDED_DEMO_CUES.map((cue) => (
            <button
              key={cue.code}
              type="button"
              disabled={!isConnected}
              onClick={() => onSendMessage(cue.prompt)}
              className="flex w-full items-center gap-3 bg-[#090e1a] px-3 py-1.5 text-left font-mono text-[11px] leading-[1.3] text-[#94a3b8] transition hover:bg-[#1e293b]/50 hover:text-[#f1f5f9] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span className="shrink-0 tabular-nums text-[#64748b]">{cue.code}</span>
              <span className="truncate">{cue.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Command Input Line */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center border-t border-[#1e293b] bg-[#090e1a]"
      >
        <span className="pl-6 font-mono text-[12px] text-[#64748b]">&gt;</span>
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          disabled={!isConnected}
          placeholder={
            isConnected
              ? 'Enter question or speak via microphone...'
              : 'Connect session to begin questioning...'
          }
          className="flex-1 bg-transparent px-3 py-3.5 font-mono text-[12px] text-[#f1f5f9] placeholder-[#64748b] outline-none disabled:cursor-not-allowed disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!isConnected || !inputText.trim()}
          className="inline-flex h-full items-center gap-1.5 border-l border-[#1e293b] px-5 py-3.5 font-mono text-[12px] font-semibold uppercase tracking-[0.1em] text-[#f1f5f9] transition hover:bg-[#1e293b] disabled:cursor-not-allowed disabled:text-[#64748b]"
        >
          <span>SEND</span>
          <CornerDownLeft className="h-3.5 w-3.5" />
        </button>
      </form>
    </section>
  );
}
