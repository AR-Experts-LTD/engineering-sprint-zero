import type { Request } from 'express';

export class HttpError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

export function readText(value: unknown, label: string, min: number, max: number): string {
  if (typeof value !== 'string' || value.trim().length < min || value.trim().length > max) {
    throw new HttpError(400, label + ' must contain ' + min + ' to ' + max + ' characters.');
  }
  return value.trim();
}

export function oneOf<T extends string>(value: unknown, choices: Record<string, T>, field: string): T {
  for (const choice of Object.values(choices)) {
    if (value === choice) return choice;
  }
  throw new HttpError(400, 'Choose a valid ' + field + '.');
}

export function paramId(req: Request): string {
  return readText(req.params.id, 'ID', 1, 128);
}
