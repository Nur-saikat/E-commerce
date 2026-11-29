import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { STORAGE_KEYS } from '../constants';
import { AuthResponse, User } from '../models/api.models';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';
import { CartService } from './cart.service';

const user: User = {
  id: 'user-1',
  firstName: 'Avery',
  lastName: 'Stone',
  fullName: 'Avery Stone',
  email: 'admin@safwan.store',
  role: 'SuperAdmin',
  permissions: ['products.manage'],
  isActive: true,
  emailVerified: true,
  createdAt: '2026-11-29T00:00:00Z'
};

const authResponse: AuthResponse = {
  accessToken: 'new-access-token',
  refreshToken: 'new-refresh-token',
  expiresAt: '2026-11-29T12:00:00Z',
  user
};

function tokenWithExpiry(exp: number): string {
  const payload = btoa(JSON.stringify({ exp }))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `header.${payload}.signature`;
}

describe('AuthService session initialization', () => {
  let api: {
    get: ReturnType<typeof vi.fn>;
    post: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    localStorage.clear();
    api = {
      get: vi.fn(),
      post: vi.fn()
    };

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        { provide: PLATFORM_ID, useValue: 'browser' },
        { provide: ApiService, useValue: api },
        {
          provide: CartService,
          useValue: { mergeGuestCart: vi.fn(), reset: vi.fn() }
        }
      ]
    });
  });

  it('does not call protected endpoints without a stored session', async () => {
    const auth = TestBed.inject(AuthService);

    await expect(firstValueFrom(auth.initializeSession())).resolves.toBeNull();
    expect(api.get).not.toHaveBeenCalled();
    expect(api.post).not.toHaveBeenCalled();
  });

  it('refreshes an expired access token before requesting the current user', async () => {
    localStorage.setItem(STORAGE_KEYS.accessToken, tokenWithExpiry(1));
    localStorage.setItem(STORAGE_KEYS.refreshToken, 'stored-refresh-token');
    api.post.mockReturnValue(of(authResponse));
    const auth = TestBed.inject(AuthService);

    await expect(firstValueFrom(auth.initializeSession())).resolves.toEqual(user);
    expect(api.post).toHaveBeenCalledWith(
      'auth/refresh-token',
      { refreshToken: 'stored-refresh-token' },
      true
    );
    expect(api.get).not.toHaveBeenCalled();
    expect(auth.accessToken()).toBe(authResponse.accessToken);
    expect(localStorage.getItem(STORAGE_KEYS.accessToken)).toBe(authResponse.accessToken);
  });

  it('validates a current access token through the current-user endpoint', async () => {
    localStorage.setItem(STORAGE_KEYS.accessToken, tokenWithExpiry(Math.floor(Date.now() / 1000) + 3600));
    localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
    api.get.mockReturnValue(of(user));
    const auth = TestBed.inject(AuthService);

    await expect(firstValueFrom(auth.initializeSession())).resolves.toEqual(user);
    expect(api.get).toHaveBeenCalledWith('auth/me');
    expect(api.post).not.toHaveBeenCalled();
  });

  it('clears the stored session when refresh fails', async () => {
    localStorage.setItem(STORAGE_KEYS.accessToken, tokenWithExpiry(1));
    localStorage.setItem(STORAGE_KEYS.refreshToken, 'revoked-refresh-token');
    localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
    api.post.mockReturnValue(throwError(() => new Error('Refresh token revoked')));
    const auth = TestBed.inject(AuthService);

    await expect(firstValueFrom(auth.initializeSession())).resolves.toBeNull();
    expect(auth.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(STORAGE_KEYS.accessToken)).toBeNull();
    expect(localStorage.getItem(STORAGE_KEYS.refreshToken)).toBeNull();
    expect(localStorage.getItem(STORAGE_KEYS.user)).toBeNull();
  });
});
