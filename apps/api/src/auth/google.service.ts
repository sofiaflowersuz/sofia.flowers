import { createHash, randomBytes } from 'node:crypto';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import { CONFIG, type Config } from '../config.js';
import type { Identity } from './session.service.js';

const claimsSchema = z.object({
  iss: z.enum(['https://accounts.google.com', 'accounts.google.com']),
  aud: z.string(),
  exp: z.number(),
  sub: z.string().min(1),
  email: z.string().min(3),
  email_verified: z.literal(true),
  name: z.string().optional(),
});

@Injectable()
export class GoogleService {
  private readonly logger = new Logger(GoogleService.name);

  constructor(@Inject(CONFIG) private readonly config: Config) {}

  get enabled(): boolean {
    return this.config.google !== null;
  }

  start(): { url: string; state: string; verifier: string } {
    const state = randomBytes(24).toString('base64url');
    const verifier = randomBytes(48).toString('base64url');
    const query = new URLSearchParams({
      client_id: this.config.google!.clientId,
      redirect_uri: this.redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      code_challenge: createHash('sha256').update(verifier).digest('base64url'),
      code_challenge_method: 'S256',
      prompt: 'select_account',
    });
    return { url: `https://accounts.google.com/o/oauth2/v2/auth?${query}`, state, verifier };
  }

  /** Returns null when Google does not confirm the sign-in. */
  async exchange(code: string, verifier: string): Promise<Identity | null> {
    const { clientId, clientSecret } = this.config.google!;
    try {
      const response = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: this.redirectUri,
          grant_type: 'authorization_code',
          code_verifier: verifier,
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) {
        this.logger.warn(`Google token exchange refused: ${response.status}`);
        return null;
      }
      const { id_token } = z.object({ id_token: z.string() }).parse(await response.json());
      // The token came straight from Google over TLS, so its claims are checked but not its signature.
      const payload = Buffer.from(id_token.split('.')[1] ?? '', 'base64url').toString('utf8');
      const claims = claimsSchema.parse(JSON.parse(payload));
      if (claims.aud !== clientId || claims.exp * 1000 < Date.now()) return null;
      return { googleId: claims.sub, email: claims.email, name: claims.name ?? null };
    } catch (error) {
      this.logger.warn(`Google sign-in failed: ${error instanceof Error ? error.name : 'unknown'}`);
      return null;
    }
  }

  private get redirectUri(): string {
    return `${this.config.appUrl}/api/auth/google/callback`;
  }
}
