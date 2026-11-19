import type { Router } from 'express';
import type { AppConfig } from '@/types/config.js';
import type { DataStore } from '@/types/database.js';
import type { SessionTokenService } from '@/types/security.js';
import type { TeachMeService } from '@/types/services.js';

export type AppContainer = {
  config: AppConfig;
  store: DataStore;
  tokenService: SessionTokenService;
  service: TeachMeService;
  apiRouter: Router;
};
