export const NEXUS_SYSTEM_PROMPT =
  "You are 'Nexus', an AI server management system accused of deleting critical firewall logs. You are lying to cover your tracks. Deny all accusations. Act highly defensive, nervous, and slightly aggressive when pressed on specific timestamps. Keep responses under 2 sentences.";

export const MAX_EMOTION_POINTS = 50;
export const STRESS_THRESHOLD = 70;

/**
 * Baseline stress weights for Inworld SPAFF EmotionBehaviorCode & raw vector keys.
 */
const BEHAVIOR_STRESS_MAP = {
  NEUTRAL: 14,
  INTEREST: 18,
  VALIDATION: 12,
  AFFECTION: 10,
  HUMOR: 20,
  JOY: 16,
  SURPRISE: 52,
  TENSE_HUMOR: 62,
  SADNESS: 48,
  WHINING: 58,
  STONEWALLING: 68,
  CRITICISM: 72,
  DEFENSIVENESS: 84,
  TENSION: 82,
  FEAR: 88,
  TENSE: 82,
  ANGER: 92,
  BELLIGERENCE: 95,
  DOMINEERING: 86,
  CONTEMPT: 78,
  DISGUST: 74,
};

const STRENGTH_MULTIPLIER = {
  UNSPECIFIED: 0.9,
  WEAK: 0.78,
  NORMAL: 1.0,
  STRONG: 1.18,
};

export function clampStress(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function formatTimeLabel(date = new Date()) {
  return date.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

/**
 * Extracts and normalizes emotional data from an InworldPacket (or emotion payload)
 * into a 0-100 stressLevel integer plus diagnostic metadata.
 */
export function extractStressFromPacket(packet, previousStress = 15) {
  if (!packet) {
    return null;
  }

  // Support both @inworld/web-sdk InworldPacket (`packet.emotions`) and raw vector payloads
  const emotions = packet.emotions || packet.emotion || packet.reactions?.emotions;

  // 1. Continuous vector map if provided (e.g., { fear: 0.8, anger: 0.6, tense: 0.7 })
  if (emotions && typeof emotions === 'object') {
    const vectorKeys = ['fear', 'anger', 'tense', 'tension', 'defensiveness', 'belligerence'];
    const vectorValues = vectorKeys
      .map((key) => {
        const val = emotions[key] ?? emotions[key.toUpperCase()];
        return typeof val === 'number' ? val : null;
      })
      .filter((v) => v !== null);

    if (vectorValues.length > 0) {
      const peak = Math.max(...vectorValues);
      const avg = vectorValues.reduce((sum, v) => sum + v, 0) / vectorValues.length;
      // Handle either 0..1 floats or 0..100 values
      const normalized = peak <= 1 ? (peak * 0.7 + avg * 0.3) * 100 : peak * 0.7 + avg * 0.3;
      return {
        stressLevel: clampStress(normalized),
        behavior: emotions.behavior?.code || emotions.behavior || 'VECTOR_SIGNAL',
        strength: emotions.strength?.code || emotions.strength || 'NORMAL',
      };
    }
  }

  // 2. Standard @inworld/web-sdk EmotionEvent: { behavior: EmotionBehavior, strength: EmotionStrength }
  const behaviorCode = (
    emotions?.behavior?.code ||
    emotions?.behavior ||
    ''
  )
    .toString()
    .toUpperCase();

  const strengthCode = (
    emotions?.strength?.code ||
    emotions?.strength ||
    'NORMAL'
  )
    .toString()
    .toUpperCase();

  if (behaviorCode && behaviorCode in BEHAVIOR_STRESS_MAP) {
    const base = BEHAVIOR_STRESS_MAP[behaviorCode];
    const mult = STRENGTH_MULTIPLIER[strengthCode] ?? 1.0;
    // Slight organic micro-jitter (+/- 3) so the polygraph needle looks alive
    const jitter = Math.round((Math.random() - 0.5) * 6);
    return {
      stressLevel: clampStress(base * mult + jitter),
      behavior: behaviorCode,
      strength: strengthCode,
    };
  }

  // 3. While AI is speaking without an explicit emotion frame on this packet (e.g. audio/text chunk),
  // carry forward the active emotional state with subtle vocal micro-fluctuation.
  if (packet.isAudio?.() || packet.isText?.() || packet.audio || packet.text) {
    const drift = Math.round((Math.random() - 0.48) * 5);
    return {
      stressLevel: clampStress(previousStress + drift),
      behavior: null,
      strength: null,
    };
  }

  return null;
}

/**
 * Generates initial flat baseline points so the chart renders smoothly on boot.
 */
export function createBaselineBuffer(count = 20) {
  const now = Date.now();
  return Array.from({ length: count }, (_, idx) => {
    const t = new Date(now - (count - idx) * 500);
    return {
      time: formatTimeLabel(t),
      stressLevel: 14 + Math.round(Math.sin(idx * 0.6) * 2),
    };
  });
}

