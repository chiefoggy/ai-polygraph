import { handleInterrogate } from './_openai.js';

export default function handler(req, res) {
  return handleInterrogate(req, res, process.env);
}
