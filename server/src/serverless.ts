import type { IncomingMessage, ServerResponse } from 'node:http'
import { bootstrap } from './bootstrap.js'

let starting: ReturnType<typeof start> | undefined

async function start() {
  const { app } = await bootstrap({ trustProxy: true })
  await app.ready()
  return app
}

/** One app per warm function instance. A failed start is retried on the next request. */
export default async function handler(request: IncomingMessage, response: ServerResponse) {
  starting ??= start()
  try {
    const app = await starting
    app.server.emit('request', request, response)
  } catch (error) {
    starting = undefined
    console.error(error)
    response.writeHead(500, { 'content-type': 'application/problem+json' })
    response.end(JSON.stringify({ type: 'about:blank', title: 'Internal server error', status: 500 }))
  }
}
