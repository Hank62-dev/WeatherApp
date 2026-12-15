export class UpstreamUnavailableError extends Error {
  override readonly name = 'UpstreamUnavailableError'
  constructor(service: string, options?: ErrorOptions) {
    super(`${service} is not responding`, options)
  }
}
