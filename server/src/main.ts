import { createContainer } from './container.js'
import { loadEnv } from './infrastructure/config/env.js'
import { buildApp } from './presentation/http/app.js'

const env = loadEnv()
const { close, ...useCases } = await createContainer(env)
const app = await buildApp({
  ...useCases,
  origins: env.CLIENT_ORIGIN,
  cookieSecret: env.COOKIE_SECRET,
  secureCookies: env.NODE_ENV === 'production',
  logger: true,
})
if (!env.MONGODB_URI) app.log.warn('MONGODB_URI is not set: search history is kept in memory only')
app.addHook('onClose', close)

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => void app.close().then(() => process.exit(0)))
}
await app.listen({ port: env.PORT, host: '0.0.0.0' })
