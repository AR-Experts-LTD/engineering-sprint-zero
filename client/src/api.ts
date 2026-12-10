import { useEffect, useState } from 'react';

export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong. Try again.';
}

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch('/api' + path, {
    method,
    credentials: 'same-origin',
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const payload = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/auth/')) {
      window.dispatchEvent(new Event('session-expired'));
    }
    const message = payload?.message ?? payload?.error?.message ?? payload?.error;
    throw new ApiError(response.status,
      typeof message === 'string' ? message : `Request failed (HTTP ${response.status}). Please try again.`);
  }
  return payload as T;
}

type Result<T> = { path: string; data?: T; error?: string };

export function useResource<T>(path: string) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<Result<T>>({ path });
  useEffect(() => {
    let current = true;
    api<T>(path).then(
      data => { if (current) setResult({ path, data }); },
      error => { if (current) setResult({ path, error: errorMessage(error) }); },
    );
    return () => { current = false; };
  }, [path, revision]);
  return {
    ...(result.path === path ? result : {}),
    reload: () => setRevision(value => value + 1),
  };
}
