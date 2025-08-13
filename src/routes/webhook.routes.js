import { Router } from 'express';
import { receiveWebhook } from '../controllers/webhook.controller.js';

export default function webhookRoutes(io) {
  const router = Router();
  router.post('/', (req, res, next) => receiveWebhook(req, res, next, io));
  return router;
}