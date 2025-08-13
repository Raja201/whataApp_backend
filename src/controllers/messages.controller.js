import ProcessedMessage from '../models/ProcessedMessage.js';
import { StatusCodes } from 'http-status-codes';

export async function listConversations(req, res, next) {
  try {
    const pipeline = [
      { $sort: { timestamp: -1 } },
      {
        $group: {
          _id: '$waId',
          waId: { $first: '$waId' },
          contactName: { $first: '$contactName' },
          lastMessage: { $first: '$body' },
          lastAt: { $first: '$timestamp' },
          lastStatus: { $first: '$status' }
        }
      },
      { $sort: { lastAt: -1 } }
    ];

    const items = await ProcessedMessage.aggregate(pipeline);
    res.json({ items });
  } catch (err) { next(err); }
}

export async function getMessages(req, res, next) {
  try {
    const { waId } = req.params;
    const { cursor, limit = 50 } = req.query;

    const query = { waId };
    if (cursor) query.timestamp = { $lt: new Date(cursor) };

    const items = await ProcessedMessage
      .find(query)
      .sort({ timestamp: -1 })
      .limit(Number(limit));

    // return ascending for UI
    res.json({ items: items.reverse(), nextCursor: items[0]?.timestamp || null });
  } catch (err) { next(err); }
}

export async function sendMessage(req, res, next, io) {
  try {
    const { waId, contactName, body } = req.body;
    if (!waId || !body) return res.status(StatusCodes.BAD_REQUEST).json({ error: 'waId and body required' });

    const doc = await ProcessedMessage.create({
      messageId: `local-${Date.now()}`,
      waId,
      contactName: contactName || waId,
      fromMe: true,
      body,
      type: 'text',
      timestamp: new Date(),
      status: 'sent'
    });

    io?.emit('message:new', doc);
    res.status(StatusCodes.CREATED).json(doc);
  } catch (err) { next(err); }
}