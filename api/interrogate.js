import { handleInterrogate } from './_inworld.js';

export default function handler(req, res) {
  return handleInterrogate(req, res, process.env);
}

