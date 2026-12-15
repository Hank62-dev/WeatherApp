import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import type { SearchHistory } from '../../../application/use-cases/search-history.js'
import { visitorIdOf } from '../plugins/visitor.js'
import { placeBody, placeParams } from './schemas.js'

export interface HistoryRoutesDeps { history: SearchHistory; secureCookies: boolean }

export const historyRoutes = ({ history, secureCookies }: HistoryRoutesDeps): FastifyPluginAsyncZod => async (app) => {
  app.get('/history', async (request, reply) => {
    const entries = await history.list(visitorIdOf(request, reply, secureCookies))
    return entries.map(({ place, searchedAt }) => ({ place, searchedAt: searchedAt.toISOString() }))
  })
  app.post('/history', { schema: { body: placeBody } }, async (request, reply) => {
    await history.record(visitorIdOf(request, reply, secureCookies), request.body)
    return reply.status(204).send()
  })
  app.delete('/history/:placeId', { schema: { params: placeParams } }, async (request, reply) => {
    await history.remove(visitorIdOf(request, reply, secureCookies), request.params.placeId)
    return reply.status(204).send()
  })
  app.delete('/history', async (request, reply) => {
    await history.clear(visitorIdOf(request, reply, secureCookies))
    return reply.status(204).send()
  })
}
