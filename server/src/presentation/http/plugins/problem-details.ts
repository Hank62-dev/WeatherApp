import type { FastifyError, FastifyInstance } from 'fastify'
import { hasZodFastifySchemaValidationErrors } from 'fastify-type-provider-zod'
import { UpstreamUnavailableError } from '../../../domain/errors/upstream-unavailable.error.js'

/** RFC 9457 responses for every failure. Internal details are logged, never sent. */
export function registerProblemDetails(app: FastifyInstance) {
  app.setErrorHandler((error: FastifyError, request, reply) => {
    const problem = describe(error)
    if (problem.status >= 500) request.log.error(error)
    return reply.status(problem.status).type('application/problem+json').send({ type: 'about:blank', instance: request.url, ...problem })
  })
  app.setNotFoundHandler((request, reply) =>
    reply.status(404).type('application/problem+json').send({ type: 'about:blank', title: 'Not found', status: 404, instance: request.url }))
}

function describe(error: FastifyError) {
  if (hasZodFastifySchemaValidationErrors(error)) {
    return { title: 'Invalid request', status: 400, errors: error.validation.map((v) => ({ field: v.instancePath, message: v.message })) }
  }
  if (error instanceof UpstreamUnavailableError) return { title: 'Weather service unavailable', status: 502, detail: error.message }
  if (error.statusCode && error.statusCode < 500) return { title: error.message, status: error.statusCode }
  return { title: 'Internal server error', status: 500 }
}
