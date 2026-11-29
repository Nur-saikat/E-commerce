import { InjectionToken, isDevMode } from '@angular/core';
import { AppEnvironment } from './environment.model';

export type { AppEnvironment } from './environment.model';

export const environment: AppEnvironment = {
  production: !isDevMode(),
  apiBaseUrl: '/api',
  apiKey: 'safwan_Gh7EaeVFf_f7aX6Mcv8vEGt32XrP0omhUUaUlc35C3U',
  assetBaseUrl: '/uploads/'
};

export const APP_ENV = new InjectionToken<AppEnvironment>('APP_ENV', {
  providedIn: 'root',
  factory: () => environment
});
