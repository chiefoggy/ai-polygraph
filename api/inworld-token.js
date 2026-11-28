import { handleInworldToken } from './_inworld.js';

export default function handler(req, res) {
  return handleInworldToken(req, res, process.env);
}

