import React from 'react';
import { Mic, MicOff, Play, Power, RotateCcw, Square, Volume2, VolumeX } from 'lucide-react';

export default function Controls({
  isConnected,
  isConnecting,
  isDemoPlaying,
  isMicActive,
  isMuted,
  mode,
  onModeChange,
  onToggleConnect,
  onToggleMic,
  onToggleMute,
  onToggleDemoPlayback,
  onReset,
}) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-4 border-t border-[#1e293b] bg-[#0f172a] px-6 py-3.5">
      {/* Left: Connection Readout & Mode Switch */}
      <div className="flex flex-wrap items-center gap-6">
        <div className="flex items-center gap-2.5">
          <span
            className={`h-2 w-2 rounded-full ${
              isDemoPlaying
                ? 'animate-pulse bg-[#22c55e]'
                : isConnected
                  ? 'bg-[#22c55e]'
                  : isConnecting
                    ? 'animate-ping bg-[#94a3b8]'
                    : 'bg-[#475569]'
            }`}
          />
          <span className="font-mono text-[12px] uppercase tracking-[0.12em] text-[#94a3b8]">
            Link:{' '}
            <span
              className={
                isConnected || isDemoPlaying ? 'font-semibold text-[#22c55e]' : 'text-[#f1f5f9]'
              }
            >
              {isDemoPlaying
                ? 'DEMO PLAYING'
                : isConnecting
                  ? 'HANDSHAKING'
                  : isConnected
                    ? 'ONLINE'
                    : 'OFFLINE'}
            </span>
          </span>
        </div>

        <div className="flex border border-[#334155] font-mono text-[11px] uppercase tracking-[0.1em]">
          <button
            type="button"
            disabled={isConnected || isConnecting || isDemoPlaying}
            onClick={() => onModeChange('live')}
            className={`px-3 py-1.5 transition ${
              mode === 'live'
                ? 'bg-[#1e293b] font-semibold text-[#f1f5f9]'
                : 'bg-[#090e1a] text-[#64748b] hover:text-[#94a3b8]'
            } disabled:cursor-not-allowed disabled:opacity-60`}
          >
            OpenAI Voice
          </button>
          <button
            type="button"
            disabled={isConnected || isConnecting || isDemoPlaying}
            onClick={() => onModeChange('demo')}
            className={`border-l border-[#334155] px-3 py-1.5 transition ${
              mode === 'demo'
                ? 'bg-[#1e293b] font-semibold text-[#f1f5f9]'
                : 'bg-[#090e1a] text-[#64748b] hover:text-[#94a3b8]'
            } disabled:cursor-not-allowed disabled:opacity-60`}
          >
            Demo Simulator
          </button>
        </div>
      </div>

      {/* Right: Tactile Hardware Controls */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onToggleDemoPlayback}
          disabled={isConnecting}
          title="Play automated 4-act live interrogation demo"
          className={`inline-flex items-center gap-2 border px-4 py-2 font-mono text-[12px] font-semibold uppercase tracking-[0.1em] transition ${
            isDemoPlaying
              ? 'border-[#ef4444] bg-[#090e1a] text-[#ef4444] hover:bg-[#1e293b]'
              : 'border-[#22c55e] bg-[#090e1a] text-[#22c55e] hover:bg-[#1e293b]'
          } disabled:cursor-not-allowed disabled:opacity-50`}
        >
          {isDemoPlaying ? (
            <>
              <Square className="h-3.5 w-3.5" />
              Stop Demo
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5" />
              Demo Version
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleConnect}
          disabled={isConnecting || isDemoPlaying}
          className={`inline-flex items-center gap-2 border px-4 py-2 font-mono text-[12px] font-semibold uppercase tracking-[0.1em] transition ${
            isConnected
              ? 'border-[#334155] bg-[#090e1a] text-[#ef4444] hover:border-[#ef4444]'
              : 'border-[#f1f5f9] bg-[#f1f5f9] text-[#0f172a] hover:bg-white'
          } disabled:cursor-not-allowed disabled:opacity-50`}
        >
          <Power className="h-3.5 w-3.5" />
          {isConnecting
            ? 'Connecting...'
            : isConnected
              ? 'Terminate'
              : mode === 'live'
                ? 'Connect OpenAI'
                : 'Arm Session'}
        </button>

        <button
          type="button"
          onClick={onToggleMic}
          disabled={!isConnected || isDemoPlaying}
          className={`inline-flex items-center gap-2 border px-4 py-2 font-mono text-[12px] font-semibold uppercase tracking-[0.1em] transition ${
            isMicActive
              ? 'border-[#ef4444] bg-[#090e1a] text-[#ef4444]'
              : 'border-[#334155] bg-[#090e1a] text-[#f1f5f9] hover:border-[#64748b]'
          } disabled:cursor-not-allowed disabled:opacity-40`}
        >
          {isMicActive ? (
            <>
              <Mic className="h-3.5 w-3.5 animate-pulse" />
              Mic Live
            </>
          ) : (
            <>
              <MicOff className="h-3.5 w-3.5 text-[#94a3b8]" />
              Mic Off
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          disabled={!isConnected && !isDemoPlaying}
          title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
          className="inline-flex items-center gap-1.5 border border-[#334155] bg-[#090e1a] px-3 py-2 font-mono text-[12px] uppercase text-[#94a3b8] transition hover:border-[#64748b] hover:text-[#f1f5f9] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">{isMuted ? 'Muted' : 'Audio'}</span>
        </button>

        <button
          type="button"
          onClick={onReset}
          title="Reset to Armed Baseline"
          className="inline-flex items-center gap-1.5 border border-[#334155] bg-[#090e1a] px-3 py-2 font-mono text-[12px] uppercase text-[#94a3b8] transition hover:border-[#64748b] hover:text-[#f1f5f9]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset</span>
        </button>
      </div>
    </section>
  );
}
