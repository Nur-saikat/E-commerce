import { InjectionToken } from '@angular/core';
import { AppEnvironment } from './environment.model';

export const environment: AppEnvironment = {
  production: true,
  apiBaseUrl: 'http://118.179.41.2:9876/api',
  apiKey: 'safwan_Gh7EaeVFf_f7aX6Mcv8vEGt32XrP0omhUUaUlc35C3U',
  assetBaseUrl: 'http://118.179.41.2:9876/'
};

export const APP_ENV = new InjectionToken<AppEnvironment>('APP_ENV', {
  providedIn: 'root',
  factory: () => environment
});
