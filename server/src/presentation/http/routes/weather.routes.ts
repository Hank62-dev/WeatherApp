import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import type { GetForecast } from '../../../application/use-cases/get-forecast.js'
import type { SearchPlaces } from '../../../application/use-cases/search-places.js'
import { coordinatesQuery, placesQuery } from './schemas.js'

export interface WeatherRoutesDeps { getForecast: GetForecast; searchPlaces: SearchPlaces }

export const weatherRoutes = ({ getForecast, searchPlaces }: WeatherRoutesDeps): FastifyPluginAsyncZod => async (app) => {
  app.get('/forecast', { schema: { querystring: coordinatesQuery } }, async (request, reply) => {
    reply.header('cache-control', 'public, max-age=300')
    return getForecast.execute(request.query)
  })
  app.get('/places', { schema: { querystring: placesQuery } }, (request) => searchPlaces.execute(request.query.q))
}
