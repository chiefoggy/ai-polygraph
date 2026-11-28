import React, { useEffect, useRef, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { Activity, AlertTriangle, ShieldCheck } from 'lucide-react';
import { STRESS_THRESHOLD } from '../utils/emotionMapper';
import { SEEDED_SUBJECT_PROFILE } from '../data/seededDemoProfile';

export default function GraphPanel({ emotionData, currentStress, activeBehavior, isAiSpeaking }) {
  const containerRef = useRef(null);
  const [chartHeight, setChartHeight] = useState(380);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateHeight = () => {
      if (el.clientHeight > 0) {
        setChartHeight(el.clientHeight);
      }
    };

    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const isCritical = currentStress > STRESS_THRESHOLD;
  const peakStress = emotionData.reduce(
    (max, pt) => (pt.stressLevel > max ? pt.stressLevel : max),
    0
  );
  const plotTop = 16;
  const plotBottom = Math.max(plotTop + 40, chartHeight - 16);

  return (
    <section className="flex h-full flex-col bg-[#0f172a]">
      {/* Chamber Header + Oversized Numeric Telemetry */}
      <div className="flex items-start justify-between gap-4 border-b border-[#1e293b] px-6 py-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Activity
              className={`h-4 w-4 ${isCritical ? 'text-[#ef4444]' : 'text-[#22c55e]'} ${
                isAiSpeaking ? 'animate-pulse' : ''
              }`}
            />
            <h2 className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#f1f5f9]">
              Sub-Vocal Affect Telemetry
            </h2>
          </div>
          <p className="font-mono text-[11px] leading-[1.3] text-[#94a3b8]">
            {isAiSpeaking
              ? `STREAM ACTIVE — ${SEEDED_SUBJECT_PROFILE.designation} SPEAKING`
              : `SUBJECT: ${SEEDED_SUBJECT_PROFILE.designation} // TARGET: ${SEEDED_SUBJECT_PROFILE.flaggedTimestamp}`}
          </p>
        </div>

        {/* Colour strictly on numerals & icon glyphs */}
        <div className="flex items-baseline gap-3 text-left">
          <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#94a3b8]">
            {isCritical ? (
              <AlertTriangle className="h-3.5 w-3.5 text-[#ef4444]" />
            ) : (
              <ShieldCheck className="h-3.5 w-3.5 text-[#22c55e]" />
            )}
            <span>STRESS</span>
          </div>
          <div
            className={`font-mono text-[44px] font-bold leading-none tabular-nums ${
              isCritical ? 'text-[#ef4444]' : 'text-[#22c55e]'
            }`}
          >
            {currentStress}
          </div>
        </div>
      </div>

      {/* Single-Line Subject Evidence Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1e293b] bg-[#0f172a] px-6 py-2 font-mono text-[11px] text-[#64748b]">
        <span className="truncate">
          EVIDENCE: {SEEDED_SUBJECT_PROFILE.targetArtifact}
        </span>
        <span className="shrink-0">
          {SEEDED_SUBJECT_PROFILE.cluster} // BASELINE {SEEDED_SUBJECT_PROFILE.baselineRange}
        </span>
      </div>

      {/* Recessed Polygraph Trace Bed */}
      <div
        ref={containerRef}
        className="relative min-h-[320px] flex-1 bg-[#090e1a] px-3 py-2"
      >
        {/* 70% Deception Threshold Hairline */}
        <div
          className="pointer-events-none absolute left-0 right-0 z-10 border-t border-dashed border-[#ef4444]/40 px-6"
          style={{ top: '30%' }}
        >
          <span className="-mt-4 inline-block bg-[#090e1a] pr-2 font-mono text-[11px] uppercase tracking-[0.1em] text-[#ef4444]">
            THRESHOLD 70
          </span>
        </div>

        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={emotionData} margin={{ top: 16, right: 12, left: 12, bottom: 16 }}>
            <defs>
              <linearGradient
                id="colorStress"
                x1="0"
                y1={plotBottom}
                x2="0"
                y2={plotTop}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#22c55e" />
                <stop offset="68%" stopColor="#22c55e" />
                <stop offset="72%" stopColor="#ef4444" />
                <stop offset="100%" stopColor="#ef4444" />
              </linearGradient>
            </defs>

            <XAxis dataKey="time" hide />
            <YAxis domain={[0, 100]} hide />

            <Tooltip
              cursor={{ stroke: '#334155', strokeWidth: 1 }}
              content={({ active, payload }) => {
                if (!active || !payload || !payload.length) return null;
                const point = payload[0].payload;
                const high = point.stressLevel > STRESS_THRESHOLD;
                return (
                  <div className="border border-[#334155] bg-[#0f172a] px-3 py-2 font-mono text-[12px]">
                    <div className="text-[#94a3b8]">{point.time}</div>
                    <div className={high ? 'font-bold text-[#ef4444]' : 'font-bold text-[#22c55e]'}>
                      STRESS {point.stressLevel}
                    </div>
                  </div>
                );
              }}
            />

            <Line
              dataKey="stressLevel"
              dot={false}
              stroke="url(#colorStress)"
              strokeWidth={3}
              type="monotone"
              isAnimationActive={true}
              animationDuration={250}
              animationEasing="ease-out"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Dense 1-Row Telemetry Strip (Real Quantities Only) */}
      <div className="grid grid-cols-2 border-t border-[#1e293b] sm:grid-cols-4">
        <div className="border-b border-r border-[#1e293b] px-4 py-2.5 sm:border-b-0">
          <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#64748b]">
            Vector
          </div>
          <div
            className={`font-mono text-[12px] font-semibold ${
              isCritical ? 'text-[#ef4444]' : 'text-[#f1f5f9]'
            }`}
          >
            {activeBehavior || 'NEUTRAL'}
          </div>
        </div>

        <div className="border-b border-[#1e293b] px-4 py-2.5 sm:border-b-0 sm:border-r">
          <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#64748b]">
            Peak
          </div>
          <div
            className={`font-mono text-[12px] font-semibold tabular-nums ${
              peakStress > STRESS_THRESHOLD ? 'text-[#ef4444]' : 'text-[#f1f5f9]'
            }`}
          >
            {peakStress}/100
          </div>
        </div>

        <div className="border-r border-[#1e293b] px-4 py-2.5">
          <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#64748b]">
            Window
          </div>
          <div className="font-mono text-[12px] font-semibold tabular-nums text-[#f1f5f9]">
            {emotionData.length}/50
          </div>
        </div>

        <div className="px-4 py-2.5">
          <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#64748b]">
            Assessment
          </div>
          <div
            className={`font-mono text-[12px] font-semibold ${
              isCritical ? 'text-[#ef4444]' : 'text-[#22c55e]'
            }`}
          >
            {isCritical ? 'DECEPTION SPIKE' : 'BASELINE'}
          </div>
        </div>
      </div>
    </section>
  );
}
