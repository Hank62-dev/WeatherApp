import { randomUUID } from 'node:crypto'
import type { FastifyReply, FastifyRequest } from 'fastify'

const COOKIE = 'visitor'
const MAX_AGE_SECONDS = 90 * 24 * 60 * 60

/** Anonymous, signed id. It scopes search history to one browser without an account. */
export function visitorIdOf(request: FastifyRequest, reply: FastifyReply, secure: boolean): string {
  const raw = request.cookies[COOKIE]
  const existing = raw ? request.unsignCookie(raw) : undefined
  if (existing?.valid && existing.value) return existing.value

  const id = randomUUID()
  reply.setCookie(COOKIE, id, { signed: true, httpOnly: true, sameSite: 'lax', secure, path: '/', maxAge: MAX_AGE_SECONDS })
  return id
}
