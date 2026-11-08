/**
 * FILE: app.ts - builds the Express application (no network yet).
 * LAYER: entry. server.ts calls createApp() and starts listening; the tests call it too
 * (supertest talks to the app without opening a port).
 * ORDER MATTERS: middleware runs top to bottom, so security first, then body parsing, then routes,
 * then the error handlers last.
 */
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { config } from './config.js';
import * as payments from './controllers/payments.controller.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import routes from './routes/index.js';

export function createApp() {
  const app = express();

  // On Render the app sits behind a proxy; this lets rate limiting see the real client IP.
  if (config.isProd) app.set('trust proxy', 1);

  app.use(helmet()); // adds security headers (e.g. blocks clickjacking, sniffing of content types)

  // CORS: the browser only lets the frontend call this API if its address is in the allowed list.
  app.use(cors({ origin: config.corsOrigins }));
  if (!config.isTest) app.use(morgan(config.isProd ? 'combined' : 'dev'));

  // The Stripe webhook must receive the raw body (to verify the signature),
  // so it is mounted BEFORE express.json().
  app.post('/api/payments/webhook', express.raw({ type: 'application/json' }), payments.webhook);

  app.use(express.json({ limit: '2mb' })); // chapters can be long
  app.use('/api', routes); // every endpoint lives under /api

  // Must stay LAST: notFoundHandler catches URLs nobody answered, errorHandler formats every error.
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
