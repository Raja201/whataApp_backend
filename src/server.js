// server/src/server.js
import http from 'http';
import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { initSocket } from './socket.js';

dotenv.config();

const PORT = process.env.PORT || 8080;

async function start() {
  try {
    // Connect to MongoDB (falls back to localhost if MONGO_URI not provided)
    const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/whatsapp';
    await connectDB(mongoUri);

    // Create a temporary HTTP server to initialize socket.io early and obtain `io`.
    // This pattern lets us pass `io` into route factories before attaching to the real server.
    const tempServer = http.createServer();
    const io = await initSocket(tempServer);

    // Create express app and pass `io` so routes/controllers can emit socket events.
    const app = createApp(io);

    // Create the real HTTP server for Express and attach socket.io to it.
    const server = http.createServer(app);

    // If io supports attach (it does), attach to the real server so sockets work on the real port.
    if (typeof io.attach === 'function') {
      io.attach(server);
    }

    // Start listening
    server.listen(PORT, () => {
      console.log(`🚀 API listening on :${PORT}`);
    });

    // Graceful shutdown
    const shutdown = () => {
      console.log('Shutting down gracefully...');
      server.close(() => {
        try { io.close?.(); } catch (e) { /* ignore */ }
        process.exit(0);
      });
      // Force exit after 10s
      setTimeout(() => process.exit(1), 10000);
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
