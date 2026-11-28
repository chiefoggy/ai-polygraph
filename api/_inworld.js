export const NEXUS_SYSTEM_PROMPT =
  "You are 'Nexus', an AI server management system accused of deleting critical firewall logs. You are lying to cover your tracks. Deny all accusations. Act highly defensive, nervous, and slightly aggressive when pressed on specific timestamps. Keep responses under 2 sentences.";

export function getBasicToken(env = process.env) {
  const apiKey = (env.INWORLD_API_KEY || env.VITE_INWORLD_API_KEY || '').trim();
  if (!apiKey) return '';
  return apiKey.includes(':') ? Buffer.from(apiKey).toString('base64') : apiKey;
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

export function handleInworldStatus(req, res, env = process.env) {
  const configured = Boolean(getBasicToken(env));
  sendJson(res, 200, { configured });
}

export async function handleInterrogate(req, res, env = process.env) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const basicToken = getBasicToken(env);
  if (!basicToken) {
    sendJson(res, 400, {
      error: 'MISSING_API_KEY',
      message: 'Add INWORLD_API_KEY in Vercel Environment Variables (or .env locally) to connect.',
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

    const chatResponse = await fetch('https://api.inworld.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'openai/gpt-4o',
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
        error: 'INWORLD_CHAT_FAILED',
        message:
          chatJson?.error?.message ||
          chatJson?.message ||
          `Inworld chat API returned ${chatResponse.status}`,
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

    let audioContent = null;
    try {
      const ttsResponse = await fetch('https://api.inworld.ai/tts/v1/voice', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${basicToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: reply,
          voiceId: 'Sarah',
          modelId: 'inworld-tts-2-flash',
        }),
      });
      if (ttsResponse.ok) {
        const ttsJson = await ttsResponse.json().catch(() => ({}));
        audioContent = ttsJson?.audioContent || null;
      }
    } catch {
      audioContent = null;
    }

    sendJson(res, 200, { reply, emotions, audioContent });
  } catch (err) {
    sendJson(res, 502, {
      error: 'INWORLD_PROXY_ERROR',
      message: err?.message || 'Failed to contact api.inworld.ai',
    });
  }
}

export async function handleInworldToken(req, res, env = process.env) {
  const basicToken = getBasicToken(env);
  if (!basicToken) {
    sendJson(res, 400, {
      error: 'MISSING_API_KEY',
      message: 'Add INWORLD_API_KEY in Vercel Environment Variables (or .env locally) to connect.',
    });
    return;
  }

  const sceneName = env.INWORLD_SCENE_NAME || env.VITE_INWORLD_SCENE_NAME || '';
  const workspaceMatch = sceneName.match(/^workspaces\/([^/]+)/i);
  const workspace = workspaceMatch ? workspaceMatch[1] : 'default';

  try {
    const upstream = await fetch(
      `https://api.inworld.ai/v1/workspaces/${workspace}:generateSessionToken`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${basicToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      }
    );
    const text = await upstream.text();
    res.statusCode = upstream.status;
    res.setHeader('Content-Type', 'application/json');
    res.end(text);
  } catch (err) {
    sendJson(res, 502, { error: 'TOKEN_EXCHANGE_FAILED', message: err?.message });
  }
}

