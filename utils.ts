import { CartPropsForFulfillment } from "@medusajs/framework/types"

import {
  MelhorEnvioCalculatePayload,
  MelhorEnvioOptions,
  MelhorEnvioProduct,
  MelhorEnvioQuote,
  MelhorEnvioSelectedQuote,
} from "./types"

const DEFAULT_SERVICES = ["1", "2"]

export const SERVICE_NAMES: Record<string, string> = {
  "1":   "Correios - PAC",
  "2":   "Correios - SEDEX",
  "3":   "Jadlog - .Package",
  "4":   "Jadlog - .com",
  "7":   "Via Brasil - Rodoviário",
  "8":   "Azul Cargo - Express",
  "9":   "Latam Cargo",
  "17":  "Buslog",
  "20":  "TNT",
  "99":  "Correios - SEDEX 12",
  "100": "Correios - SEDEX 10",
  "104": "Correios - Mini Envios",
}

export function normalizePostalCode(postalCode?: string | null) {
  return postalCode?.replace(/\D/g, "") ?? ""
}

export function parseServices(services?: string | string[]) {
  if (Array.isArray(services)) {
    const parsed = services
      .map(String)
      .map((service) => service.trim())
      .filter(Boolean)

    return parsed.length ? parsed : DEFAULT_SERVICES
  }

  const parsed = services
    ?.split(",")
    .map((service) => service.trim())
    .filter(Boolean)

  return parsed?.length ? parsed : DEFAULT_SERVICES
}

export function getDefaultPackage(options: MelhorEnvioOptions) {
  return {
    width: toPositiveNumber(options.defaultWidthCm, 11),
    height: toPositiveNumber(options.defaultHeightCm, 4),
    length: toPositiveNumber(options.defaultLengthCm, 16),
    weight: toPositiveNumber(options.defaultWeightKg, 0.3),
  }
}

export function buildCalculatePayload(
  context: CartPropsForFulfillment,
  options: MelhorEnvioOptions
): MelhorEnvioCalculatePayload {
  const fromPostalCode = normalizePostalCode(options.fromPostalCode)
  const toPostalCode = normalizePostalCode(context.shipping_address?.postal_code)
  const services = parseServices(options.services).join(",")

  if (!fromPostalCode) {
    throw new Error("MELHOR_ENVIO_FROM_POSTAL_CODE is required.")
  }

  if (!toPostalCode) {
    throw new Error("A shipping address postal code is required.")
  }

  return {
    from: {
      postal_code: fromPostalCode,
    },
    to: {
      postal_code: toPostalCode,
    },
    products: buildProducts(context, options),
    services,
    options: {
      receipt: false,
      own_hand: false,
      collect: false,
    },
  }
}

export function selectQuote(
  quotes: MelhorEnvioQuote[],
  serviceId?: string
): MelhorEnvioSelectedQuote {
  const validQuotes = quotes
    .map((quote) => ({
      ...quote,
      amount: quoteToAmount(quote),
      delivery_time: typeof quote.delivery_time === "number" ? quote.delivery_time : undefined,
    }))
    .filter((quote) => !quote.error && Number.isFinite(quote.amount))

  const quote = serviceId
    ? validQuotes.find((item) => String(item.id) === String(serviceId))
    : validQuotes.sort((a, b) => a.amount - b.amount)[0]

  if (!quote) {
    throw new Error("Melhor Envio did not return a valid freight quote.")
  }

  return quote
}

function buildProducts(
  context: CartPropsForFulfillment,
  options: MelhorEnvioOptions
): MelhorEnvioProduct[] {
  const defaults = getDefaultPackage(options)

  return context.items
    .filter((item) => item.requires_shipping)
    .map((item) => {
      const quantity = toPositiveNumber(item.quantity, 1)
      const variant = item.variant

      return {
        id: item.variant_id ?? item.id,
        width: toPositiveNumber(variant?.width, defaults.width),
        height: toPositiveNumber(variant?.height, defaults.height),
        length: toPositiveNumber(variant?.length, defaults.length),
        weight: toWeightKg(variant?.weight, defaults.weight),
        insurance_value: toPositiveNumber(item.unit_price, 0) * quantity,
        quantity,
      }
    })
}

function quoteToAmount(quote: MelhorEnvioQuote) {
  return toPositiveNumber(quote.custom_price ?? quote.price, Number.NaN)
}

function toWeightKg(weight?: unknown, fallback = 0.3) {
  const numeric = toPositiveNumber(weight, fallback)

  return numeric > 30 ? numeric / 1000 : numeric
}

function toPositiveNumber(value: unknown, fallback: number) {
  if (typeof value === "number") {
    return value > 0 ? value : fallback
  }

  if (typeof value === "string") {
    const parsed = Number(value.replace(",", "."))
    return parsed > 0 ? parsed : fallback
  }

  if (value && typeof value === "object" && "value" in value) {
    const parsed = Number((value as { value: unknown }).value)
    return parsed > 0 ? parsed : fallback
  }

  return fallback
}
