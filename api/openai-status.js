import { handleOpenAiStatus } from './_openai.js';

export default function handler(req, res) {
  return handleOpenAiStatus(req, res, process.env);
}

