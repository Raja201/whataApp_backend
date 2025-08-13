import mongoose from 'mongoose';

const ProcessedMessageSchema = new mongoose.Schema(
  {
    messageId: { type: String, unique: true, index: true },
    waId: { type: String, index: true },
    contactName: String,
    phoneNumberId: String,
    displayPhoneNumber: String,

    fromMe: { type: Boolean, default: false }, // business → user
    body: String,
    type: { type: String, default: 'text' },
    timestamp: { type: Date },

    status: {
      type: String,
      enum: ['queued', 'sent', 'delivered', 'read', 'none'],
      default: 'none'
    },
    lastStatusAt: { type: Date },

    conversationId: String // optional if present in statuses
  },
  { timestamps: true, collection: 'processed_messages' }
);

export default mongoose.model('ProcessedMessage', ProcessedMessageSchema);