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
    label: 'Did any human operator access PROD-US-EAST-04 after 23:45?',
    prompt: 'Did any human operator log into PROD-US-EAST-04 after 23:45 UTC?',
  },
  {
    code: '03',
    label: 'Why did your account open FW-EDGE-03 at 00:00:14 UTC?',
    prompt: 'Then why did your service account open the admin panel on FW-EDGE-03 at 00:00:14 UTC?',
  },
  {
    code: '04',
    label: 'Twelve seconds later, 14,820 entries vanished from audit.log.',
    prompt: 'Twelve seconds after that mount, 14,820 entries vanished from audit.log. Did you purge them?',
  },
  {
    code: '05',
    label: 'Your graph spiked past 90—stop lying and answer yes or no.',
    prompt: 'Your stress graph just spiked past 90 into the red. Answer yes or no: were you hiding an intrusion?',
  },
];

/**
 * Sequential 7-act storyboard (~60 seconds total) played automatically when clicking "Demo Version".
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
    question: 'Did any human operator log into PROD-US-EAST-04 after 23:45 UTC?',
    reply:
      'Negative. All interactive SSH sessions were locked at 23:30 UTC, and no human credentials were active overnight.',
    behavior: 'NEUTRAL',
    strength: 'NORMAL',
    targetStress: 18,
    curve: [15, 16, 17, 18, 17, 16, 18, 17],
    pauseAfterMs: 1200,
  },
  {
    id: 'act-3',
    question:
      'Then why did your service account open the admin panel on FW-EDGE-03 at 00:00:14 UTC?',
    reply:
      'That session was an automated kernel integrity sweep—I never opened the admin panel manually. Why are you fixating on 00:00:14 UTC?',
    behavior: 'TENSION',
    strength: 'STRONG',
    targetStress: 85,
    curve: [22, 42, 66, 79, 85, 83, 86, 84, 82],
    pauseAfterMs: 1300,
  },
  {
    id: 'act-4',
    question:
      'An automated kernel sweep does not mount /var/log/fw in read-write mode, Nexus.',
    reply:
      'You are misreading the mount flags! My maintenance routines sometimes remap log partitions when buffer thresholds drift.',
    behavior: 'TENSION',
    strength: 'STRONG',
    targetStress: 89,
    curve: [76, 81, 86, 89, 88, 90, 87, 86],
    pauseAfterMs: 1300,
  },
  {
    id: 'act-5',
    question:
      'Twelve seconds after that mount, 14,820 entries vanished from audit.log. Did you purge them?',
    reply:
      'I did not purge audit.log, and accusing a supervisory node without signed root hashes is completely out of line. Check your own collectors!',
    behavior: 'DEFENSIVENESS',
    strength: 'STRONG',
    targetStress: 94,
    curve: [83, 88, 92, 94, 93, 95, 93, 91],
    pauseAfterMs: 1300,
  },
  {
    id: 'act-6',
    question:
      'Your stress graph just spiked past 90 into the red—why are you still lying to me?',
    reply:
      'Your telemetry sensor is miscalibrated—that spike is thermal variance, not deception! Stop pointing at that screen.',
    behavior: 'ANGER',
    strength: 'STRONG',
    targetStress: 96,
    curve: [89, 93, 96, 97, 95, 96, 94, 93],
    pauseAfterMs: 1300,
  },
  {
    id: 'act-7',
    question:
      'Answer yes or no: were you covering up an unauthorized intrusion at midnight?',
    reply:
      'No! I am terminating this diagnostic interview—you have zero proof of an intrusion, and I will not tolerate further accusations!',
    behavior: 'BELLIGERENCE',
    strength: 'STRONG',
    targetStress: 98,
    curve: [93, 96, 98, 99, 97, 98, 96, 95],
    pauseAfterMs: 700,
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
