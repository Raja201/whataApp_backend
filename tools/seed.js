// server/tools/seed.js
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { connectDB } from '../src/config/db.js';
import ProcessedMessage from '../src/models/ProcessedMessage.js';
import { processIncomingPayload } from '../src/utils/payloadProcessor.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function run() {
  try {
    await connectDB(process.env.MONGO_URI);
  } catch (err) {
    console.error('Failed to connect to MongoDB:', err);
    process.exit(1);
  }

  const dir = path.join(__dirname, '..', 'sample_payloads');
  if (!fs.existsSync(dir)) {
    console.error('sample_payloads folder not found at', dir);
    process.exit(1);
  }

  const files = fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort();
  console.log('Seeding from', dir, files);

  // minimal io shim (no-op)
  const io = { emit: () => {} };

  for (const f of files) {
    const filePath = path.join(dir, f);
    const text = fs.readFileSync(filePath, 'utf8');
    try {
      const json = JSON.parse(text);
      await processIncomingPayload(json, io);
      console.log('Processed', f);
    } catch (err) {
      console.error('Error processing', f, err);
    }
  }

  console.log('✅ Seed complete');
  process.exit(0);
}

run().catch(e => { console.error(e); process.exit(1); });
