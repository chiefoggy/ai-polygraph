import { handleTts } from './_openai.js';

export default function handler(req, res) {
  return handleTts(req, res, process.env);
}
