import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';

import webhookRoutes from './routes/webhook.routes.js';
import apiRoutes from './routes/api.routes.js';

export function createApp(io) {
  const app = express();

  app.use(helmet());
  app.use(express.json({ limit: '1mb' }));
  app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',') || '*' }));
  app.use(morgan('dev'));

  // routes
  app.get('/health', (req, res) => res.json({ ok: true }));
  app.use('/webhook', webhookRoutes(io));
  app.use('/api', apiRoutes(io));

  // error handler
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: 'Internal Server Error' });
  });

  return app;
}
