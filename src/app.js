import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';

import webhookRoutes from './routes/webhook.routes.js';
import apiRoutes from './routes/api.routes.js';

export function createApp(io) {
  const app = express();

  // Security headers
  app.use(helmet());

  // Parse JSON body
  app.use(express.json({ limit: '1mb' }));

  // Allowed origins (from env or default to Vercel frontend)
  const allowedOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map(o => o.trim())
    : ['https://whataapp-backend.onrender.com'];

  // CORS setup
  app.use(
    cors({
      origin: function (origin, callback) {
        // Allow requests with no origin (e.g., mobile apps, curl)
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      credentials: true
    })
  );

  // Logging
  app.use(morgan('dev'));

  // Routes
  app.get('/health', (req, res) => res.json({ ok: true }));
  app.use('/webhook', webhookRoutes(io));
  app.use('/api', apiRoutes(io));

  // Error handler
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: 'Internal Server Error' });
  });

  return app;
}
