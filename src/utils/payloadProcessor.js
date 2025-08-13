import ProcessedMessage from '../models/ProcessedMessage.js';

function unixToDate(sec) {
  // Payload timestamps are seconds; convert to JS Date
  if (!sec) return undefined;
  const n = Number(sec);
  return Number.isFinite(n) ? new Date(n * 1000) : undefined;
}

export async function processIncomingPayload(payload, io) {
  // WhatsApp-style webhook: entry[0].changes[0].value contains messages or statuses
  const entry = payload?.metaData?.entry?.[0];
  const change = entry?.changes?.[0];
  const value = change?.value;
  if (!value) return { ok: true, reason: 'no_value' };

  const phoneNumberId = value?.metadata?.phone_number_id;
  const displayPhoneNumber = value?.metadata?.display_phone_number;

  // Messages (insert)
  if (Array.isArray(value.messages)) {
    const contact = value?.contacts?.[0];
    const waId = contact?.wa_id;
    const contactName = contact?.profile?.name || waId;

    for (const m of value.messages) {
      const doc = {
        messageId: m.id,
        waId,
        contactName,
        phoneNumberId,
        displayPhoneNumber,
        fromMe: String(m.from) === String(displayPhoneNumber) || String(m.from) === String(phoneNumberId) || String(m.from)?.startsWith('91') === false,
        body: m.text?.body || '',
        type: m.type || 'text',
        timestamp: unixToDate(m.timestamp),
        status: 'none'
      };

      // Heuristic: if message `from` equals business number, mark fromMe true
      doc.fromMe = String(m.from) !== String(waId);

      const saved = await ProcessedMessage.findOneAndUpdate(
        { messageId: m.id },
        { $setOnInsert: doc },
        { upsert: true, new: true }
      );

      io?.emit('message:new', saved);
    }
    return { ok: true, kind: 'messages' };
  }

  // Statuses (update)
  if (Array.isArray(value.statuses)) {
    for (const s of value.statuses) {
      const update = {
        status: s.status || 'none',
        lastStatusAt: unixToDate(s.timestamp),
        conversationId: s.conversation?.id
      };

      const updated = await ProcessedMessage.findOneAndUpdate(
        { $or: [{ messageId: s.id }, { messageId: s.meta_msg_id }] },
        { $set: update },
        { new: true }
      );

      if (updated) io?.emit('message:update', updated);
    }
    return { ok: true, kind: 'statuses' };
  }

  return { ok: true, reason: 'unknown_kind' };
}