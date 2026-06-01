const BLOCKED_HOSTS = new Set(['localhost', 'metadata.google.internal']);

function isBlockedIpv4(hostname: string): boolean {
  const parts = hostname.split('.').map((part) => Number.parseInt(part, 10));
  if (parts.length !== 4 || parts.some((part) => Number.isNaN(part) || part < 0 || part > 255)) {
    return false;
  }

  const [first, second] = parts;
  return (
    first === 10
    || first === 127
    || (first === 169 && second === 254)
    || (first === 172 && second >= 16 && second <= 31)
    || (first === 192 && second === 168)
  );
}

export function validateApiBaseUrl(value: string): string {
  const url = new URL(value);

  if (url.protocol !== 'https:') {
    throw new Error('API URL must use https.');
  }

  const hostname = url.hostname.toLowerCase();
  if (BLOCKED_HOSTS.has(hostname) || isBlockedIpv4(hostname)) {
    throw new Error('API URL cannot target localhost or private networks.');
  }

  url.pathname = url.pathname.replace(/\/+$/, '');
  url.search = '';
  url.hash = '';

  return url.toString().replace(/\/$/, '');
}
