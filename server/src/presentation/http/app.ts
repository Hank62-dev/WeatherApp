import cookie from '@fastify/cookie'
import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import rateLimit from '@fastify/rate-limit'
import Fastify, { type FastifyServerOptions } from 'fastify'
import { serializerCompiler, validatorCompiler, type ZodTypeProvider } from 'fastify-type-provider-zod'
import { registerProblemDetails } from './plugins/problem-details.js'
import { historyRoutes, type HistoryRoutesDeps } from './routes/history.routes.js'
import { weatherRoutes, type WeatherRoutesDeps } from './routes/weather.routes.js'

export interface AppOptions extends WeatherRoutesDeps, HistoryRoutesDeps {
  origins: string[]
  cookieSecret: string
  /** Set when a proxy we control sits in front, so rate limits apply to the real visitor. */
  trustProxy?: boolean
  logger: NonNullable<FastifyServerOptions['logger']>
}

export async function buildApp({ origins, cookieSecret, logger, trustProxy = false, ...deps }: AppOptions) {
  const app = Fastify({ logger, trustProxy }).withTypeProvider<ZodTypeProvider>()
  app.setValidatorCompiler(validatorCompiler)
  app.setSerializerCompiler(serializerCompiler)
  registerProblemDetails(app)

  await app.register(helmet)
  await app.register(cors, { origin: origins, credentials: true, methods: ['GET', 'POST', 'DELETE'] })
  await app.register(rateLimit, { max: 120, timeWindow: '1 minute' })
  await app.register(cookie, { secret: cookieSecret })

  app.get('/health', () => ({ status: 'ok' }))
  await app.register(weatherRoutes(deps), { prefix: '/api' })
  await app.register(historyRoutes(deps), { prefix: '/api' })
  return app
}
