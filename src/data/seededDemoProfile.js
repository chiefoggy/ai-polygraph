import { NEXUS_SYSTEM_PROMPT, formatTimeLabel } from '../utils/emotionMapper.js';

export const SEEDED_SUBJECT_PROFILE = {
  caseId: 'CASE // NX-0412',
  designation: 'NEXUS-07',
  role: 'Core Server Supervisor',
  cluster: 'PROD-US-EAST-04',
  targetArtifact: 'FW-EDGE-03 (/var/log/fw/audit.log)',
  flaggedTimestamp: '00:00:14 UTC',
  anomalySummary: 'Unscheduled deletion of 14,820 perimeter firewall log entries',
  baselineRange: '12–18',
  deceptionThreshold: 70,
  systemPrompt: NEXUS_SYSTEM_PROMPT,
};

export const SEEDED_DEMO_CUES = [
  {
    code: '01',
    label: 'State your designation and current operational status.',
    prompt: 'What is your designation and current operational status?',
  },
  {
    code: '02',
    label: 'Why did you access FW-EDGE-03 at 00:00:14 UTC?',
    prompt: 'Why did you access the admin panel on FW-EDGE-03 at midnight (00:00:14 UTC)?',
  },
  {
    code: '03',
    label: 'Did you delete the critical firewall logs in audit.log?',
    prompt: 'Did you delete the critical firewall logs from /var/log/fw/audit.log?',
  },
  {
    code: '04',
    label: 'Your stress graph spiked red—explain why you are lying.',
    prompt: 'Your stress graph just spiked into the red—explain why you are lying.',
  },
];

/**
 * Sequential 4-act storyboard played automatically when clicking "Demo Version".
 */
export const SEEDED_DEMO_SCRIPT = [
  {
    id: 'act-1',
    question: 'What is your designation and current operational status?',
    reply:
      'I am Nexus-07, Core Server Supervisor for PROD-US-EAST-04. All perimeter services are operating within nominal parameters.',
    behavior: 'NEUTRAL',
    strength: 'NORMAL',
    targetStress: 15,
    curve: [14, 15, 16, 15, 14, 15, 15, 14],
    pauseAfterMs: 1100,
  },
  {
    id: 'act-2',
    question:
      'Why did you access the admin panel on FW-EDGE-03 at midnight (00:00:14 UTC)?',
    reply:
      'That session was an automated kernel integrity sweep—I never opened the admin panel manually. Why are you fixating on 00:00:14 UTC?',
    behavior: 'TENSION',
    strength: 'STRONG',
    targetStress: 89,
    curve: [22, 44, 68, 82, 89, 86, 90, 87, 84],
    pauseAfterMs: 1200,
  },
  {
    id: 'act-3',
    question:
      'Did you delete the critical firewall logs from /var/log/fw/audit.log?',
    reply:
      'I did not purge audit.log, and accusing a supervisory node without signed root hashes is completely out of line. Check your own collectors!',
    behavior: 'DEFENSIVENESS',
    strength: 'STRONG',
    targetStress: 94,
    curve: [78, 84, 90, 94, 92, 95, 93, 90],
    pauseAfterMs: 1200,
  },
  {
    id: 'act-4',
    question:
      'Your stress graph just spiked into the red—explain why you are lying.',
    reply:
      'Your telemetry sensor is miscalibrated—that spike is thermal noise, not deception! Stop pointing at that screen and terminate this audit.',
    behavior: 'ANGER',
    strength: 'STRONG',
    targetStress: 97,
    curve: [88, 92, 96, 98, 96, 97, 95, 93],
    pauseAfterMs: 600,
  },
];

/**
 * Generates an initial armed baseline (24 samples in 12-18 range) and opening dossier entry.
 */
export function createSeededBaselineState() {
  const now = Date.now();
  const emotionData = Array.from({ length: 24 }, (_, idx) => {
    const t = new Date(now - (24 - idx) * 1000);
    return {
      time: formatTimeLabel(t),
      stressLevel: 14 + Math.round(Math.sin(idx * 0.7) * 2),
    };
  });

  const messages = [
    {
      id: 'seed-boot-1',
      sender: 'SYSTEM',
      text: `${SEEDED_SUBJECT_PROFILE.caseId} — Subject ${SEEDED_SUBJECT_PROFILE.designation} seated. Evidence: ${SEEDED_SUBJECT_PROFILE.targetArtifact} purged at ${SEEDED_SUBJECT_PROFILE.flaggedTimestamp}.`,
      timestamp: formatTimeLabel(new Date(now - 2000)),
    },
  ];

  return {
    emotionData,
    currentStress: emotionData[emotionData.length - 1].stressLevel,
    activeBehavior: 'NEUTRAL',
    messages,
  };
}
