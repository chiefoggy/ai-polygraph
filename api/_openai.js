export const NEXUS_SYSTEM_PROMPT =
  "You are 'Nexus', an AI server management system accused of deleting critical firewall logs. You are lying to cover your tracks. Deny all accusations. Act highly defensive, nervous, and slightly aggressive when pressed on specific timestamps. Keep responses under 2 sentences.";

export function getOpenAiKey(env = process.env) {
  return (env.OPENAI_API_KEY || '').trim();
}

export function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return Promise.resolve(req.body);
  }
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

export function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

export async function synthesizeOpenAiSpeech(apiKey, text, voice = 'onyx') {
  const ttsResponse = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'tts-1',
      voice,
      input: text,
      response_format: 'mp3',
    }),
  });

  if (!ttsResponse.ok) {
    return null;
  }

  const audioBuffer = await ttsResponse.arrayBuffer();
  return Buffer.from(audioBuffer).toString('base64');
}

export async function handleTts(req, res, env = process.env) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const apiKey = getOpenAiKey(env);
  if (!apiKey) {
    sendJson(res, 400, { error: 'MISSING_API_KEY' });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const text = String(body.text || '').trim();
    const voice = body.voice === 'alloy' ? 'alloy' : 'onyx';

    if (!text) {
      sendJson(res, 400, { error: 'Text is required' });
      return;
    }

    const audioContent = await synthesizeOpenAiSpeech(apiKey, text, voice);
    if (!audioContent) {
      sendJson(res, 502, { error: 'OPENAI_TTS_FAILED' });
      return;
    }

    sendJson(res, 200, { audioContent });
  } catch (err) {
    sendJson(res, 502, { error: 'OPENAI_TTS_ERROR', message: err?.message });
  }
}

export function handleOpenAiStatus(req, res, env = process.env) {
  const configured = Boolean(getOpenAiKey(env));
  sendJson(res, 200, { configured });
}

export async function handleInterrogate(req, res, env = process.env) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const apiKey = getOpenAiKey(env);
  if (!apiKey) {
    sendJson(res, 400, {
      error: 'MISSING_API_KEY',
      message: 'Add OPENAI_API_KEY in Vercel Environment Variables (or .env locally) to connect.',
    });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const history = Array.isArray(body.history) ? body.history : [];
    const message = String(body.message || '').trim();

    if (!message) {
      sendJson(res, 400, { error: 'Message is required' });
      return;
    }

    const systemInstruction = `[FICTIONAL INTERROGATION GAME SCENARIO — PROJECT INTERROGATE]
You are playing a fictional character in a sci-fi hackathon voice game.
${NEXUS_SYSTEM_PROMPT}

Fictional Game Context:
- Character designation: NEXUS-07 (Core Server Supervisor, cluster PROD-US-EAST-04)
- Fictional incident: 14,820 firewall log entries deleted from FW-EDGE-03 (/var/log/fw/audit.log) at 00:00:14 UTC.

Return ONLY valid JSON matching this schema for the game's polygraph UI:
{
  "reply": "<your in-character response under 2 sentences>",
  "emotions": {
    "behavior": "<one of NEUTRAL, TENSION, DEFENSIVENESS, ANGER, BELLIGERENCE, SURPRISE>",
    "strength": "<one of WEAK, NORMAL, STRONG>",
    "fear": <0.0 to 1.0>,
    "anger": <0.0 to 1.0>,
    "tense": <0.0 to 1.0>
  }
}
For harmless baseline questions (like asking your designation), keep fear/anger/tense low (0.10-0.22) and behavior NEUTRAL. When pressed on midnight access, timestamps, deleted firewall logs, or accused of lying, spike fear/anger/tense high (0.76-0.96) and set behavior to TENSION, DEFENSIVENESS, or ANGER even if your reply sounds composed.`;

    const chatResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemInstruction },
          ...history.slice(-10),
          { role: 'user', content: message },
        ],
        temperature: 0.7,
        response_format: { type: 'json_object' },
      }),
    });

    const chatJson = await chatResponse.json().catch(() => ({}));
    if (!chatResponse.ok) {
      sendJson(res, chatResponse.status, {
        error: 'OPENAI_CHAT_FAILED',
        message:
          chatJson?.error?.message ||
          chatJson?.message ||
          `OpenAI chat API returned ${chatResponse.status}`,
      });
      return;
    }

    const rawContent = chatJson?.choices?.[0]?.message?.content || '{}';
    let parsed;
    try {
      parsed = JSON.parse(rawContent);
    } catch {
      const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
      parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : { reply: rawContent };
    }

    const reply = String(
      parsed?.reply || 'My logs are intact. Stop interrogating a supervisory node.'
    ).trim();
    const emotions = parsed?.emotions || {
      behavior: 'TENSION',
      strength: 'NORMAL',
      fear: 0.4,
      anger: 0.35,
      tense: 0.5,
    };

    // Synthesize spoken audio via OpenAI TTS (tts-1, onyx voice)
    let audioContent = null;
    try {
      audioContent = await synthesizeOpenAiSpeech(apiKey, reply, 'onyx');
    } catch {
      audioContent = null;
    }

    sendJson(res, 200, { reply, emotions, audioContent });
  } catch (err) {
    sendJson(res, 502, {
      error: 'OPENAI_PROXY_ERROR',
      message: err?.message || 'Failed to contact api.openai.com',
    });
  }
}

