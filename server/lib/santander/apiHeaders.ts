import type { SantanderConfig } from './config.js';

export function santanderJsonHeaders(config: SantanderConfig, accessToken: string): Record<string, string> {
  return {
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
    'X-Application-Key': config.clientId,
  };
}
