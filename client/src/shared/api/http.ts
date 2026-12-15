import type { z } from 'zod'

export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message)
  }
}

async function request(path: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(`/api${path}`, init)
  if (!response.ok) throw new ApiError(response.status, `${init?.method ?? 'GET'} ${path} failed with ${response.status}`)
  return response
}

export async function getJson<T>(path: string, schema: z.ZodType<T>, signal?: AbortSignal): Promise<T> {
  return schema.parse(await (await request(path, signal ? { signal } : undefined)).json())
}

export async function send(method: 'POST' | 'DELETE', path: string, body?: unknown): Promise<void> {
  await request(path, {
    method,
    ...(body !== undefined && { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } }),
  })
}
