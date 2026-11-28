import { handleInworldStatus } from './_inworld.js';

export default function handler(req, res) {
  return handleInworldStatus(req, res, process.env);
}

