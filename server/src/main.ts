import { bootstrap } from './bootstrap.js'

const { app, env } = await bootstrap()

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => void app.close().then(() => process.exit(0)))
}
await app.listen({ port: env.PORT, host: '0.0.0.0' })
