import express, { json, rest } from '@feathersjs/express';
import type { Application as ExpressApp } from '@feathersjs/express';
import { feathers } from '@feathersjs/feathers';
import { HealthService } from './services/health/health';

export function createApp(): ExpressApp {
  const app = express(feathers());
  app.use(json());
  app.configure(rest());
  app.use('/health', new HealthService());
  return app;
}
