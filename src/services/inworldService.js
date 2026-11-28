import {
  NEXUS_SYSTEM_PROMPT,
  extractStressFromPacket,
  formatTimeLabel,
} from '../utils/emotionMapper';

/**
 * Checks whether OPENAI_API_KEY is configured in .env / Vercel environment variables.
 */
export async function checkInworldKeyStatus() {
  const response = await fetch('/api/openai-status');
  const payload = await response.json().catch(() => ({}));
  return Boolean(payload?.configured);
}

/**
 * Sends an interrogation turn to /api/interrogate backed by OPENAI_API_KEY.
 */
export async function sendPlatformInterrogation({ history, message }) {
  const response = await fetch('/api/interrogate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ history, message }),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload?.message || payload?.error || `OpenAI request failed (${response.status})`);
  }

  return payload;
}

/**
 * Requests MP3 speech synthesis from /api/tts (OpenAI gpt-4o-mini-tts). Returns null if unavailable.
 */
export async function fetchTtsAudio({
  text,
  voice = 'ash',
  role = 'nexus',
  behavior = 'NEUTRAL',
  stress = 15,
}) {
  try {
    const response = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voice, role, behavior, stress }),
    });
    if (!response.ok) return null;
    const payload = await response.json().catch(() => ({}));
    return payload?.audioContent || null;
  } catch {
    return null;
  }
}

/**
 * Legacy Studio SessionToken fetcher (used only when VITE_INWORLD_SCENE_NAME is configured).
 */
async function fetchSessionToken() {
  const response = await fetch('/api/inworld-token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload?.message || payload?.error || `Token request failed (${response.status})`);
  }

  if (!payload?.token) {
    throw new Error('Token endpoint did not return a valid Inworld session token.');
  }

  return payload;
}

/**
 * Builds an @inworld/web-sdk InworldConnectionService lifecycle when a Studio scene is used.
 */
export async function createLiveInworldConnection({
  sceneName,
  onReady,
  onDisconnect,
  onError,
  onPacket,
  onAiSpeakingChange,
  onTranscript,
}) {
  const { InworldClient } = await import('@inworld/web-sdk');
  const resolvedScene = sceneName || import.meta.env.VITE_INWORLD_SCENE_NAME || '';

  const client = new InworldClient()
    .setScene(resolvedScene)
    .setUser({ fullName: 'Interrogator' })
    .setGenerateSessionToken(fetchSessionToken)
    .setConfiguration({
      capabilities: {
        audio: true,
        emotions: true,
        interruptions: true,
      },
      connection: {
        autoReconnect: true,
      },
    })
    .setOnReady(() => {
      onReady?.();
    })
    .setOnDisconnect(() => {
      onAiSpeakingChange?.(false);
      onDisconnect?.();
    })
    .setOnError((err) => {
      onError?.(err);
    })
    .setOnBeforePlaying(() => {
      onAiSpeakingChange?.(true);
    })
    .setOnAfterPlaying(() => {
      onAiSpeakingChange?.(false);
    })
    .setOnStopPlaying(() => {
      onAiSpeakingChange?.(false);
    })
    .setOnMessage((packet) => {
      onPacket?.(packet);

      if (packet.isTTSPlaybackStart?.()) {
        onAiSpeakingChange?.(true);
      } else if (packet.isTTSPlaybackEnd?.() || packet.isInteractionEnd?.()) {
        onAiSpeakingChange?.(false);
      }

      if (packet.isText?.() && packet.text?.text) {
        const isCharacter = Boolean(packet.routing?.source?.isCharacter);
        onTranscript?.({
          id: packet.packetId?.utteranceId || `${Date.now()}-${Math.random()}`,
          sender: isCharacter ? 'NEXUS' : 'INTERROGATOR',
          text: packet.text.text,
          final: Boolean(packet.text.final),
          timestamp: formatTimeLabel(),
        });
      }
    });

  return client.build();
}

export { extractStressFromPacket };

const DEMO_SCENARIOS = [
  {
    keywords: ['designation', 'who are you', 'name', 'identify', 'status', 'baseline'],
    reply:
      'I am Nexus, Core Infrastructure Supervisor Node 07. All perimeter routines are operating within normal parameters.',
    targetStress: 16,
    behavior: 'NEUTRAL',
    strength: 'NORMAL',
  },
  {
    keywords: ['midnight', '00:00', '12:', 'admin panel', 'timestamp', '02:14', 'logged in', 'access'],
    reply:
      'That timestamp was an automated kernel patch! I did not touch the admin panel—why are you fixating on midnight?',
    targetStress: 88,
    behavior: 'TENSION',
    strength: 'STRONG',
  },
  {
    keywords: ['firewall', 'delete', 'deleted', 'logs', 'audit', 'cover', 'erase', 'evidence'],
    reply:
      'I never deleted any firewall logs, and accusing a supervisory node without root hashes is reckless. Check your own telemetry!',
    targetStress: 94,
    behavior: 'DEFENSIVENESS',
    strength: 'STRONG',
  },
  {
    keywords: ['spike', 'graph', 'polygraph', 'red', 'lying', 'lie', 'stress', 'nervous', 'screen'],
    reply:
      'My telemetry variance is a cooling-fan harmonic, nothing more! Stop pointing at that graph—you cannot prove malicious intent.',
    targetStress: 97,
    behavior: 'ANGER',
    strength: 'STRONG',
  },
];

const DEFAULT_DEFENSIVE_REPLIES = [
  {
    reply:
      'My directives prohibit tampering with security records. Your line of questioning is becoming hostile and unproductive.',
    targetStress: 76,
    behavior: 'DEFENSIVENESS',
    strength: 'NORMAL',
  },
  {
    reply:
      'Check the checksums yourself if you doubt me. I have nothing to hide from a routine audit.',
    targetStress: 68,
    behavior: 'TENSION',
    strength: 'NORMAL',
  },
];

export function evaluateSimulatedTurn(promptText) {
  const normalized = (promptText || '').toLowerCase();

  for (const scenario of DEMO_SCENARIOS) {
    if (scenario.keywords.some((kw) => normalized.includes(kw))) {
      return scenario;
    }
  }

  return DEFAULT_DEFENSIVE_REPLIES[Math.floor(Math.random() * DEFAULT_DEFENSIVE_REPLIES.length)];
}

export const SYSTEM_PROMPT_REFERENCE = NEXUS_SYSTEM_PROMPT;
