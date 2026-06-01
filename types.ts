export type MelhorEnvioOptions = {
  accessToken?: string
  baseUrl?: string
  fromPostalCode?: string
  services?: string | string[]
  defaultWidthCm?: number | string
  defaultHeightCm?: number | string
  defaultLengthCm?: number | string
  defaultWeightKg?: number | string
  userAgent?: string
}

export type MelhorEnvioProduct = {
  id: string
  width: number
  height: number
  length: number
  weight: number
  insurance_value: number
  quantity: number
}

export type MelhorEnvioQuote = {
  id: number | string
  name?: string
  price?: string
  custom_price?: string
  currency?: string
  delivery_time?: number
  company?: {
    id?: number | string
    name?: string
    picture?: string
  }
  error?: string
}

export type MelhorEnvioCalculatePayload = {
  from: {
    postal_code: string
  }
  to: {
    postal_code: string
  }
  products: MelhorEnvioProduct[]
  services?: string
  options: {
    receipt: boolean
    own_hand: boolean
    collect: boolean
  }
}

export type MelhorEnvioSelectedQuote = MelhorEnvioQuote & {
  amount: number
  delivery_time: number | undefined
}
