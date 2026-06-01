import {
  MelhorEnvioCalculatePayload,
  MelhorEnvioOptions,
  MelhorEnvioQuote,
} from "./types"

export class MelhorEnvioClient {
  private readonly accessToken?: string
  private readonly baseUrl: string
  private readonly userAgent: string

  constructor(options: MelhorEnvioOptions) {
    this.accessToken = options.accessToken
    this.baseUrl = (options.baseUrl ?? "https://www.melhorenvio.com.br").replace(
      /\/$/,
      ""
    )
    this.userAgent = options.userAgent ?? "4stripe-medusa/1.0"
  }

  isConfigured() {
    return Boolean(this.accessToken)
  }

  async calculate(
    payload: MelhorEnvioCalculatePayload
  ): Promise<MelhorEnvioQuote[]> {
    if (!this.accessToken) {
      throw new Error("MELHOR_ENVIO_ACCESS_TOKEN is required.")
    }

    const response = await fetch(`${this.baseUrl}/api/v2/me/shipment/calculate`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        Accept: "application/json",
        "Content-Type": "application/json",
        "User-Agent": this.userAgent,
      },
      body: JSON.stringify(payload),
    })

    const result = await response.json().catch(() => null)

    if (!response.ok) {
      throw new Error(
        `Melhor Envio calculate failed with status ${response.status}: ${JSON.stringify(result)}`
      )
    }

    if (!Array.isArray(result)) {
      throw new Error("Melhor Envio calculate returned an unexpected response.")
    }

    return result
  }
}
