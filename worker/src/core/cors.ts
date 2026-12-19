function normalizeOrigin(value: string | undefined): string | null {
  if (!value) {
    return null;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.origin;
  } catch {
    return null;
  }
}

function isLocalhostOrigin(origin: string): boolean {
  try {
    const parsed = new URL(origin);
    return (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    );
  } catch {
    return false;
  }
}

function isLocalRequestUrl(requestUrl: string): boolean {
  try {
    const parsed = new URL(requestUrl);
    return parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  } catch {
    return false;
  }
}

export function resolveAllowedOrigin(
  request: Request,
  configuredOrigin: string | undefined,
): string | null {
  const originHeader = request.headers.get('Origin');
  if (!originHeader) {
    return null;
  }

  const normalizedRequestOrigin = normalizeOrigin(originHeader);
  if (!normalizedRequestOrigin) {
    return null;
  }

  const normalizedConfigured = normalizeOrigin(configuredOrigin);
  if (normalizedConfigured && normalizedRequestOrigin === normalizedConfigured) {
    return normalizedRequestOrigin;
  }

  if (isLocalRequestUrl(request.url) && isLocalhostOrigin(normalizedRequestOrigin)) {
    return normalizedRequestOrigin;
  }

  return null;
}

export function buildCorsHeaders(allowedOrigin: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    Vary: 'Origin',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
  };

  if (allowedOrigin) {
    headers['Access-Control-Allow-Origin'] = allowedOrigin;
  }

  return headers;
}
