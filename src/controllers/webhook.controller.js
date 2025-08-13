import { processIncomingPayload } from '../utils/payloadProcessor.js';

export async function receiveWebhook(req, res, next, io) {
  try {
    const result = await processIncomingPayload(req.body, io);
    res.json(result);
  } catch (err) {
    next(err);
  }
}