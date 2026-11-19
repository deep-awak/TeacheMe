import type { Router } from 'express';
import type { AppConfig } from './config.js';
import type { DataStore } from './database.js';
import type { SessionTokenService } from './security.js';
import type { TeachMeService } from './services.js';

export type AppContainer = {
  config: AppConfig;
  store: DataStore;
  tokenService: SessionTokenService;
  service: TeachMeService;
  apiRouter: Router;
};
