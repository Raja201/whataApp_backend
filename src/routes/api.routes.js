import { Router } from 'express';
import { listConversations, getMessages, sendMessage } from '../controllers/messages.controller.js';

export default function apiRoutes(io) {
  const router = Router();
  router.get('/conversations', listConversations);
  router.get('/conversations/:waId/messages', getMessages);
  router.post('/messages', (req, res, next) => sendMessage(req, res, next, io));
  return router;
}