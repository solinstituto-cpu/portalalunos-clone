import https from 'node:https';
import { URL } from 'node:url';
import type { SantanderTls } from './tls.js';

export type HttpsRequestOptions = {
  method: string;
  url: string;
  headers?: Record<string, string>;
  body?: string;
  tls?: SantanderTls;
};

function applyTls(reqOpts: https.RequestOptions, tls?: SantanderTls): void {
  if (!tls) return;
  if (tls.pfx) {
    reqOpts.pfx = tls.pfx;
    if (tls.passphrase) reqOpts.passphrase = tls.passphrase;
    return;
  }
  if (tls.certPem && tls.keyPem) {
    reqOpts.cert = tls.certPem;
    reqOpts.key = tls.keyPem;
  }
}

export function santanderHttpsRequest(options: HttpsRequestOptions): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const u = new URL(options.url);
    const reqOpts: https.RequestOptions = {
      hostname: u.hostname,
      port: u.port ? Number(u.port) : 443,
      path: `${u.pathname}${u.search}`,
      method: options.method,
      headers: {
        ...options.headers,
        ...(options.body ? { 'Content-Length': Buffer.byteLength(options.body) } : {}),
      },
      rejectUnauthorized: true,
    };
    applyTls(reqOpts, options.tls);

    const req = https.request(reqOpts, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk) => chunks.push(chunk as Buffer));
      res.on('end', () => {
        resolve({
          status: res.statusCode || 0,
          body: Buffer.concat(chunks).toString('utf8'),
        });
      });
    });
    req.on('error', reject);
    if (options.body) req.write(options.body);
    req.end();
  });
}
