import { createContainer } from './container.js'
import { loadEnv } from './infrastructure/config/env.js'
import { buildApp } from './presentation/http/app.js'

/** Builds the app from the environment. Shared by the long-running server and the Vercel function. */
export async function bootstrap({ trustProxy = false } = {}) {
  const env = loadEnv()
  const { close, ...useCases } = await createContainer(env)
  const app = await buildApp({
    ...useCases,
    origins: env.CLIENT_ORIGIN,
    cookieSecret: env.COOKIE_SECRET,
    secureCookies: env.NODE_ENV === 'production',
    trustProxy,
    logger: true,
  })
  if (!env.MONGODB_URI) app.log.warn('MONGODB_URI is not set: search history is kept in memory only')
  app.addHook('onClose', close)
  return { app, env }
}
