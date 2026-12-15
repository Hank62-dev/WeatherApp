import { geoEquirectangular, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import land from 'world-atlas/land-110m.json'

const MASK = { width: 1024, height: 512 }
const GOLDEN_ANGLE_DEGREES = 180 * (3 - Math.sqrt(5))

/** Latitude and longitude in degrees to a point on a sphere. Longitude 0 faces +Z. */
export function toSphere(latitude: number, longitude: number, radius = 1): [number, number, number] {
  const lat = (latitude * Math.PI) / 180
  const lon = (longitude * Math.PI) / 180
  return [Math.cos(lat) * Math.sin(lon) * radius, Math.sin(lat) * radius, Math.cos(lat) * Math.cos(lon) * radius]
}

/** Evenly spread dots that fall on land. */
export function landPoints(samples: number): Float32Array {
  const canvas = document.createElement('canvas')
  canvas.width = MASK.width
  canvas.height = MASK.height
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) return new Float32Array()

  const topology = land as unknown as Topology<{ land: GeometryCollection }>
  const projection = geoEquirectangular().fitSize([MASK.width, MASK.height], { type: 'Sphere' })
  context.beginPath()
  geoPath(projection, context)(feature(topology, topology.objects.land))
  context.fill()
  const { data } = context.getImageData(0, 0, MASK.width, MASK.height)

  const points: number[] = []
  for (let i = 0; i < samples; i++) {
    const latitude = (Math.asin(1 - (2 * (i + 0.5)) / samples) * 180) / Math.PI
    const longitude = ((i * GOLDEN_ANGLE_DEGREES) % 360) - 180
    const column = Math.min(Math.floor(((longitude + 180) / 360) * MASK.width), MASK.width - 1)
    const row = Math.min(Math.floor(((90 - latitude) / 180) * MASK.height), MASK.height - 1)
    if (data[(row * MASK.width + column) * 4 + 3]! > 128) points.push(...toSphere(latitude, longitude))
  }
  return new Float32Array(points)
}
