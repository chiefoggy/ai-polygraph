import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import GraphPanel from './GraphPanel';
import TranscriptPanel from './TranscriptPanel';
import Controls from './Controls';
import {
  MAX_EMOTION_POINTS,
  extractStressFromPacket,
  formatTimeLabel,
} from '../utils/emotionMapper';
import {
  SEEDED_DEMO_SCRIPT,
  createSeededBaselineState,
} from '../data/seededDemoProfile';
import {
  checkInworldKeyStatus,
  createLiveInworldConnection,
  evaluateSimulatedTurn,
  fetchTtsAudio,
  sendPlatformInterrogation,
} from '../services/inworldService';

export default function PolygraphView() {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isDemoPlaying, setIsDemoPlaying] = useState(false);
  const [isMicActive, setIsMicActive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [mode, setMode] = useState('live');
  const [errorBanner, setErrorBanner] = useState('');

  const [initialSeed] = useState(() => createSeededBaselineState());
  const [emotionData, setEmotionData] = useState(initialSeed.emotionData);
  const [currentStress, setCurrentStress] = useState(initialSeed.currentStress);
  const [activeBehavior, setActiveBehavior] = useState(initialSeed.activeBehavior);
  const [messages, setMessages] = useState(initialSeed.messages);

  const connectionRef = useRef(null);
  const audioRef = useRef(null);
  const audioCtxRef = useRef(null);
  const messagesRef = useRef([]);
  const isAiSpeakingRef = useRef(false);
  const currentStressRef = useRef(initialSeed.currentStress);
  const isMutedRef = useRef(false);
  const speechRecRef = useRef(null);
  const simIntervalsRef = useRef([]);
  const demoRunIdRef = useRef(0);

  /**
   * Unlocks browser Audio element, Web AudioContext, and speechSynthesis
   * synchronously inside a user click/submit gesture so async TTS replies play cleanly.
   */
  const unlockBrowserAudio = useCallback(() => {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        if (!audioCtxRef.current) {
          audioCtxRef.current = new Ctx();
        }
        if (audioCtxRef.current.state === 'suspended') {
          audioCtxRef.current.resume().catch(() => {});
        }
      }

      if (!audioRef.current) {
        audioRef.current = new Audio();
      }
      // Silent 1-sample WAV to unlock the reusable HTMLAudioElement on user gesture
      const audio = audioRef.current;
      audio.src =
        'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
      audio.volume = 0;
      audio.play().catch(() => {});

      if ('speechSynthesis' in window) {
        window.speechSynthesis.resume?.();
        const primer = new SpeechSynthesisUtterance(' ');
        primer.volume = 0;
        window.speechSynthesis.speak(primer);
      }
    } catch {
      // Ignore audio unlock errors
    }
  }, []);

  const hasStudioScene = Boolean(import.meta.env.VITE_INWORLD_SCENE_NAME);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    isAiSpeakingRef.current = isAiSpeaking;
  }, [isAiSpeaking]);

  useEffect(() => {
    currentStressRef.current = currentStress;
  }, [currentStress]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  const clearSimTimers = useCallback(() => {
    simIntervalsRef.current.forEach((id) => {
      clearInterval(id);
      clearTimeout(id);
    });
    simIntervalsRef.current = [];
  }, []);

  const appendEmotionPoint = useCallback((stressLevel, behavior) => {
    const clamped = Math.max(0, Math.min(100, Math.round(stressLevel)));
    setCurrentStress(clamped);
    if (behavior) {
      setActiveBehavior(behavior);
    }

    setEmotionData((prev) => {
      const next = [
        ...prev,
        {
          time: formatTimeLabel(),
          stressLevel: clamped,
        },
      ];
      return next.length > MAX_EMOTION_POINTS
        ? next.slice(next.length - MAX_EMOTION_POINTS)
        : next;
    });
  }, []);

  const appendTranscript = useCallback((entry) => {
    setMessages((prev) => {
      const existingIdx = prev.findIndex((item) => item.id === entry.id);
      if (existingIdx !== -1) {
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          text: entry.text,
          stressSnapshot: entry.stressSnapshot ?? updated[existingIdx].stressSnapshot,
        };
        return updated;
      }
      return [...prev, entry];
    });
  }, []);

  useEffect(() => {
    if (!isConnected || isDemoPlaying) return undefined;
    const heartbeat = setInterval(() => {
      if (!isAiSpeakingRef.current) {
        const resting = Math.max(12, Math.round(currentStressRef.current * 0.85 + 14 * 0.15));
        const jitter = Math.round((Math.random() - 0.5) * 3);
        appendEmotionPoint(resting + jitter, resting > 70 ? activeBehavior : 'NEUTRAL');
      }
    }, 1000);
    return () => clearInterval(heartbeat);
  }, [isConnected, isDemoPlaying, activeBehavior, appendEmotionPoint]);

  const stopSpeechRecognition = useCallback(() => {
    if (speechRecRef.current) {
      try {
        speechRecRef.current.stop();
      } catch {
        // Ignore stop errors if already stopped
      }
      speechRecRef.current = null;
    }
  }, []);

  const stopAudioOutput = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
    }
    window.speechSynthesis?.cancel();
  }, []);

  const stopDemoPlayback = useCallback(() => {
    demoRunIdRef.current += 1;
    clearSimTimers();
    stopAudioOutput();
    setIsDemoPlaying(false);
    setIsAiSpeaking(false);
    isAiSpeakingRef.current = false;
  }, [clearSimTimers, stopAudioOutput]);

  const disconnectSession = useCallback(async () => {
    stopDemoPlayback();
    stopSpeechRecognition();

    if (connectionRef.current) {
      try {
        await connectionRef.current.close();
      } catch {
        // Ignore close errors
      }
      connectionRef.current = null;
    }

    setIsMicActive(false);
    setIsAiSpeaking(false);
    setIsConnected(false);
    setIsConnecting(false);
  }, [stopDemoPlayback, stopSpeechRecognition]);

  useEffect(() => {
    return () => {
      disconnectSession();
    };
  }, [disconnectSession]);

  const handleInworldPacket = useCallback(
    (packet) => {
      const isCharacterSource = Boolean(packet?.routing?.source?.isCharacter);
      const isEmotionPacket = Boolean(packet?.isEmotion?.() || packet?.emotions);

      if (isAiSpeakingRef.current || (isCharacterSource && isEmotionPacket)) {
        const extracted = extractStressFromPacket(packet, currentStressRef.current);
        if (extracted) {
          appendEmotionPoint(extracted.stressLevel, extracted.behavior);
        }
      }
    },
    [appendEmotionPoint]
  );

  const waitMs = useCallback(
    (ms, runId) =>
      new Promise((resolve) => {
        const timerId = setTimeout(() => {
          resolve(demoRunIdRef.current === runId);
        }, ms);
        simIntervalsRef.current.push(timerId);
      }),
    []
  );

  const playAudioBase64Async = useCallback(
    (audioContent, runId) =>
      new Promise((resolve) => {
        if (!audioContent || isMutedRef.current || demoRunIdRef.current !== runId) {
          resolve(false);
          return;
        }

        const audio = audioRef.current || new Audio();
        audioRef.current = audio;

        let settled = false;
        const finish = (played) => {
          if (!settled) {
            settled = true;
            audio.onended = null;
            audio.onerror = null;
            clearTimeout(safetyTimer);
            resolve(played);
          }
        };

        const safetyTimer = setTimeout(() => finish(true), 12000);
        simIntervalsRef.current.push(safetyTimer);

        audio.src = `data:audio/mp3;base64,${audioContent}`;
        audio.volume = 1;
        audio.onended = () => finish(true);
        audio.onerror = () => finish(false);
        audio.play().catch(() => finish(false));
      }),
    []
  );

  const speakUtteranceAsync = useCallback((text, { role = 'nexus', stress = 15 } = {}) => {
    const estimatedMs = Math.max(1700, Math.min(5500, text.length * 48));

    if (isMutedRef.current || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return new Promise((resolve) => {
        const id = setTimeout(resolve, estimatedMs);
        simIntervalsRef.current.push(id);
      });
    }

    return new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (!settled) {
          settled = true;
          clearTimeout(fallbackTimer);
          clearInterval(resumeWatchdog);
          resolve();
        }
      };

      const fallbackTimer = setTimeout(done, estimatedMs + 2500);
      simIntervalsRef.current.push(fallbackTimer);

      // Chrome/Safari speechSynthesis watchdog prevents stalling on multi-turn playback
      const resumeWatchdog = setInterval(() => {
        try {
          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
        } catch {
          // Ignore
        }
      }, 2500);
      simIntervalsRef.current.push(resumeWatchdog);

      try {
        const utterance = new SpeechSynthesisUtterance(text);
        if (role === 'interrogator') {
          utterance.pitch = 0.98;
          utterance.rate = 1.05;
        } else {
          utterance.pitch = stress > 70 ? 1.08 : 0.85;
          utterance.rate = stress > 70 ? 1.1 : 0.95;
        }
        utterance.volume = 1;
        utterance.onend = done;
        utterance.onerror = done;
        window.speechSynthesis.speak(utterance);
      } catch {
        done();
      }
    });
  }, []);

  const streamActCurveAsync = useCallback(
    (act, runId) =>
      new Promise((resolve) => {
        let index = 0;
        const stepMs = 300;
        const id = setInterval(() => {
          if (demoRunIdRef.current !== runId) {
            clearInterval(id);
            resolve(false);
            return;
          }

          const val = act.curve[index];
          const behavior = val > 70 ? act.behavior : 'NEUTRAL';
          appendEmotionPoint(val, behavior);
          index += 1;

          if (index >= act.curve.length) {
            clearInterval(id);
            resolve(true);
          }
        }, stepMs);
        simIntervalsRef.current.push(id);
      }),
    [appendEmotionPoint]
  );

  const handleToggleDemoPlayback = async () => {
    if (isDemoPlaying) {
      stopDemoPlayback();
      appendTranscript({
        id: `demo-stop-${Date.now()}`,
        sender: 'SYSTEM',
        text: 'Demo playback stopped.',
        timestamp: formatTimeLabel(),
      });
      return;
    }

    unlockBrowserAudio();
    // Stop any live connection before running the automated video-style demo
    await disconnectSession();

    const runId = demoRunIdRef.current + 1;
    demoRunIdRef.current = runId;

    const baseline = createSeededBaselineState();
    setEmotionData(baseline.emotionData);
    setCurrentStress(baseline.currentStress);
    setActiveBehavior(baseline.activeBehavior);
    setMessages([
      ...baseline.messages,
      {
        id: `demo-start-${Date.now()}`,
        sender: 'SYSTEM',
        text: 'Automated demo playback started — running 4-act interrogation sequence.',
        timestamp: formatTimeLabel(),
      },
    ]);
    setErrorBanner('');
    setIsDemoPlaying(true);

    // Prefetch expressive OpenAI TTS MP3 clips for all 4 acts in parallel while unlocked
    const prefetchedClips = SEEDED_DEMO_SCRIPT.map((act) => ({
      questionAudioPromise: fetchTtsAudio({
        text: act.question,
        voice: 'sage',
        role: 'interrogator',
      }),
      replyAudioPromise: fetchTtsAudio({
        text: act.reply,
        voice: 'ash',
        role: 'nexus',
        behavior: act.behavior,
        stress: act.targetStress,
      }),
    }));

    for (let i = 0; i < SEEDED_DEMO_SCRIPT.length; i += 1) {
      const act = SEEDED_DEMO_SCRIPT[i];
      const clips = prefetchedClips[i];
      if (demoRunIdRef.current !== runId) return;

      // 1. Interrogator asks question
      appendTranscript({
        id: `demo-q-${act.id}-${runId}`,
        sender: 'INTERROGATOR',
        text: act.question,
        timestamp: formatTimeLabel(),
      });

      const qAudio = await clips.questionAudioPromise;
      if (demoRunIdRef.current !== runId) return;

      const playedQ = await playAudioBase64Async(qAudio, runId);
      if (!playedQ && demoRunIdRef.current === runId) {
        await speakUtteranceAsync(act.question, { role: 'interrogator' });
      }
      if (demoRunIdRef.current !== runId) return;
      if (!(await waitMs(450, runId))) return;

      // 2. Nexus replies while hidden emotional telemetry streams live
      setIsAiSpeaking(true);
      isAiSpeakingRef.current = true;

      appendTranscript({
        id: `demo-a-${act.id}-${runId}`,
        sender: 'NEXUS',
        text: act.reply,
        stressSnapshot: act.targetStress,
        timestamp: formatTimeLabel(),
      });

      const rAudio = await clips.replyAudioPromise;
      if (demoRunIdRef.current !== runId) return;

      await Promise.all([
        streamActCurveAsync(act, runId),
        (async () => {
          const playedR = await playAudioBase64Async(rAudio, runId);
          if (!playedR && demoRunIdRef.current === runId) {
            await speakUtteranceAsync(act.reply, { role: 'nexus', stress: act.targetStress });
          }
        })(),
      ]);

      if (demoRunIdRef.current !== runId) return;
      setIsAiSpeaking(false);
      isAiSpeakingRef.current = false;

      if (!(await waitMs(act.pauseAfterMs, runId))) return;
    }

    if (demoRunIdRef.current !== runId) return;

    appendTranscript({
      id: `demo-end-${Date.now()}`,
      sender: 'SYSTEM',
      text: 'Demo sequence complete — deception spike confirmed on 00:00:14 UTC interrogation.',
      timestamp: formatTimeLabel(),
    });
    setIsDemoPlaying(false);
  };

  const streamEmotionPacketsWhileSpeaking = useCallback(
    (emotionsPayload, durationMs = 2400) => {
      clearSimTimers();
      setIsAiSpeaking(true);
      isAiSpeakingRef.current = true;

      const targetPacket = {
        emotions: emotionsPayload,
        routing: { source: { isCharacter: true } },
        isEmotion: () => true,
      };
      const targetResult = extractStressFromPacket(targetPacket, currentStressRef.current);
      const targetStress = targetResult?.stressLevel ?? currentStressRef.current;
      const startStress = currentStressRef.current;
      const steps = Math.max(6, Math.round(durationMs / 260));
      let step = 0;

      const intervalId = setInterval(() => {
        step += 1;
        const progress = Math.min(1, step / Math.max(3, Math.floor(steps * 0.5)));
        const jitter = Math.round((Math.random() - 0.5) * 5);
        const val = Math.round(startStress + (targetStress - startStress) * progress + jitter);

        if (step <= 3) {
          appendEmotionPoint(val, targetResult?.behavior);
        } else {
          handleInworldPacket({
            emotions: {
              ...emotionsPayload,
              behavior: {
                code:
                  emotionsPayload?.behavior?.code ||
                  emotionsPayload?.behavior ||
                  targetResult?.behavior ||
                  'NEUTRAL',
              },
              strength: {
                code:
                  emotionsPayload?.strength?.code ||
                  emotionsPayload?.strength ||
                  targetResult?.strength ||
                  'NORMAL',
              },
            },
            routing: { source: { isCharacter: true } },
            isEmotion: () => true,
            isAudio: () => true,
          });
        }

        if (step >= steps) {
          clearInterval(intervalId);
          setIsAiSpeaking(false);
          isAiSpeakingRef.current = false;
        }
      }, 260);

      simIntervalsRef.current.push(intervalId);
      return targetStress;
    },
    [appendEmotionPoint, clearSimTimers, handleInworldPacket]
  );

  const playVoiceReply = useCallback(
    (replyText, audioContent, stressLevel) => {
      stopAudioOutput();
      if (isMutedRef.current) return;

      if (audioContent) {
        const audio = audioRef.current || new Audio();
        audioRef.current = audio;
        audio.src = `data:audio/mp3;base64,${audioContent}`;
        audio.volume = 1;
        audio.onended = () => {
          setIsAiSpeaking(false);
          isAiSpeakingRef.current = false;
        };
        audio.play().catch(() => {
          if ('speechSynthesis' in window) {
            const utterance = new SpeechSynthesisUtterance(replyText);
            utterance.volume = 1;
            window.speechSynthesis.speak(utterance);
          }
        });
        return;
      }

      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(replyText);
        utterance.rate = stressLevel > 70 ? 1.12 : 0.96;
        utterance.pitch = stressLevel > 70 ? 1.08 : 0.88;
        window.speechSynthesis.speak(utterance);
      }
    },
    [stopAudioOutput]
  );

  const handleToggleConnect = async () => {
    setErrorBanner('');
    unlockBrowserAudio();

    if (isConnected) {
      await disconnectSession();
      appendTranscript({
        id: `sys-${Date.now()}`,
        sender: 'SYSTEM',
        text: 'Polygraph session terminated.',
        timestamp: formatTimeLabel(),
      });
      return;
    }

    if (mode === 'demo') {
      setIsConnected(true);
      appendTranscript({
        id: `sys-${Date.now()}`,
        sender: 'SYSTEM',
        text: 'Demo simulator armed. Ask a question or click Demo Version to auto-play.',
        timestamp: formatTimeLabel(),
      });
      return;
    }

    setIsConnecting(true);
    try {
      if (hasStudioScene) {
        const connection = await createLiveInworldConnection({
          onReady: () => {
            setIsConnecting(false);
            setIsConnected(true);
            appendTranscript({
              id: `sys-${Date.now()}`,
              sender: 'SYSTEM',
              text: 'Inworld Studio link online. Subject NEXUS-07 ready.',
              timestamp: formatTimeLabel(),
            });
          },
          onDisconnect: () => {
            setIsConnected(false);
            setIsConnecting(false);
            setIsMicActive(false);
            setIsAiSpeaking(false);
          },
          onError: (err) => {
            setIsConnecting(false);
            setIsConnected(false);
            setErrorBanner(err?.message || 'Inworld connection error.');
          },
          onAiSpeakingChange: (speaking) => {
            setIsAiSpeaking(speaking);
          },
          onPacket: handleInworldPacket,
          onTranscript: (entry) => {
            appendTranscript({
              ...entry,
              stressSnapshot: entry.sender === 'NEXUS' ? currentStressRef.current : undefined,
            });
          },
        });

        connectionRef.current = connection;
        await connection.open();
        return;
      }

      const configured = await checkInworldKeyStatus();
      setIsConnecting(false);
      if (!configured) {
        setErrorBanner(
          'OPENAI_API_KEY is empty in .env. Paste your key in .env and restart `npm run dev`, or click Demo Version.'
        );
        return;
      }

      setIsConnected(true);
      appendTranscript({
        id: `sys-${Date.now()}`,
        sender: 'SYSTEM',
        text: 'OpenAI Voice online. Subject NEXUS-07 ready for interrogation.',
        timestamp: formatTimeLabel(),
      });
    } catch (err) {
      setIsConnecting(false);
      setIsConnected(false);
      setErrorBanner(err?.message || 'Failed to connect to OpenAI.');
    }
  };

  const runSimulatedTurn = useCallback(
    (userText) => {
      const scenario = evaluateSimulatedTurn(userText);
      const emotionsPayload = {
        behavior: { code: scenario.behavior },
        strength: { code: scenario.strength },
        fear: scenario.targetStress > 70 ? 0.88 : 0.14,
        anger: scenario.behavior === 'ANGER' ? 0.92 : 0.12,
        tense: scenario.targetStress > 70 ? 0.85 : 0.16,
      };

      streamEmotionPacketsWhileSpeaking(emotionsPayload, 2200);

      const replyDelay = setTimeout(() => {
        appendTranscript({
          id: `nexus-${Date.now()}`,
          sender: 'NEXUS',
          text: scenario.reply,
          stressSnapshot: scenario.targetStress,
          timestamp: formatTimeLabel(),
        });
        playVoiceReply(scenario.reply, null, scenario.targetStress);
      }, 320);

      simIntervalsRef.current.push(replyDelay);
    },
    [appendTranscript, playVoiceReply, streamEmotionPacketsWhileSpeaking]
  );

  const handleSendMessage = async (text) => {
    if (!isConnected || isDemoPlaying || !text.trim()) return;
    setErrorBanner('');
    unlockBrowserAudio();

    const trimmed = text.trim();
    const priorHistory = messagesRef.current
      .filter((m) => m.sender === 'INTERROGATOR' || m.sender === 'NEXUS')
      .map((m) => ({
        role: m.sender === 'INTERROGATOR' ? 'user' : 'assistant',
        content: m.text,
      }));

    appendTranscript({
      id: `user-${Date.now()}`,
      sender: 'INTERROGATOR',
      text: trimmed,
      timestamp: formatTimeLabel(),
    });

    if (mode === 'demo') {
      runSimulatedTurn(trimmed);
      return;
    }

    if (hasStudioScene && connectionRef.current) {
      try {
        await connectionRef.current.sendText(trimmed);
      } catch (err) {
        setErrorBanner(err?.message || 'Failed to send prompt to Inworld Studio.');
      }
      return;
    }

    try {
      setIsAiSpeaking(true);
      isAiSpeakingRef.current = true;

      const result = await sendPlatformInterrogation({
        history: priorHistory,
        message: trimmed,
      });

      const finalStress = streamEmotionPacketsWhileSpeaking(result.emotions, 2400);

      appendTranscript({
        id: `nexus-${Date.now()}`,
        sender: 'NEXUS',
        text: result.reply,
        stressSnapshot: finalStress,
        timestamp: formatTimeLabel(),
      });

      playVoiceReply(result.reply, result.audioContent, finalStress);
    } catch (err) {
      setIsAiSpeaking(false);
      isAiSpeakingRef.current = false;
      setErrorBanner(err?.message || 'OpenAI interrogation request failed.');
    }
  };

  const handleToggleMic = async () => {
    if (!isConnected || isDemoPlaying) return;
    setErrorBanner('');

    if (mode === 'live' && hasStudioScene && connectionRef.current) {
      const conn = connectionRef.current;
      try {
        if (isMicActive) {
          conn.recorder.stop();
          await conn.sendAudioSessionEnd();
          setIsMicActive(false);
        } else {
          await conn.sendAudioSessionStart();
          await conn.recorder.start();
          setIsMicActive(true);
        }
      } catch (err) {
        setErrorBanner(err?.message || 'Microphone access error.');
      }
      return;
    }

    if (isMicActive) {
      stopSpeechRecognition();
      setIsMicActive(false);
      return;
    }

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setErrorBanner(
        'Browser SpeechRecognition is unavailable here. Use the command line or interrogation cues.'
      );
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
      const latest = event.results[event.results.length - 1];
      if (latest?.isFinal) {
        const spoken = latest[0]?.transcript?.trim();
        if (spoken) {
          handleSendMessage(spoken);
        }
      }
    };

    recognition.onerror = (event) => {
      setErrorBanner(`Mic error: ${event.error}`);
      setIsMicActive(false);
    };

    recognition.onend = () => {
      setIsMicActive(false);
    };

    speechRecRef.current = recognition;
    recognition.start();
    setIsMicActive(true);
  };

  const handleToggleMute = async () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);

    if (nextMuted) {
      stopAudioOutput();
    }

    if (mode === 'live' && hasStudioScene && connectionRef.current) {
      try {
        await connectionRef.current.sendTTSPlaybackMute(nextMuted);
      } catch {
        // Ignore if session not active
      }
    }
  };

  const handleReset = () => {
    stopDemoPlayback();
    const baseline = createSeededBaselineState();
    setEmotionData(baseline.emotionData);
    setCurrentStress(baseline.currentStress);
    setActiveBehavior(baseline.activeBehavior);
    setMessages(baseline.messages);
    setErrorBanner('');
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {errorBanner && (
        <div className="flex shrink-0 items-start gap-2.5 border-b border-[#1e293b] bg-[#090e1a] px-6 py-2.5 text-left font-mono text-[12px] text-[#ef4444]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#ef4444]" />
          <div>{errorBanner}</div>
        </div>
      )}

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
        <div className="min-h-0 border-b border-[#1e293b] lg:col-span-7 lg:border-b-0 lg:border-r">
          <GraphPanel
            emotionData={emotionData}
            currentStress={currentStress}
            activeBehavior={activeBehavior}
            isAiSpeaking={isAiSpeaking}
          />
        </div>
        <div className="min-h-0 lg:col-span-5">
          <TranscriptPanel
            messages={messages}
            isConnected={isConnected && !isDemoPlaying}
            isAiSpeaking={isAiSpeaking}
            onSendMessage={handleSendMessage}
          />
        </div>
      </div>

      <Controls
        isConnected={isConnected}
        isConnecting={isConnecting}
        isDemoPlaying={isDemoPlaying}
        isMicActive={isMicActive}
        isMuted={isMuted}
        mode={mode}
        onModeChange={setMode}
        onToggleConnect={handleToggleConnect}
        onToggleMic={handleToggleMic}
        onToggleMute={handleToggleMute}
        onToggleDemoPlayback={handleToggleDemoPlayback}
        onReset={handleReset}
      />
    </div>
  );
}
