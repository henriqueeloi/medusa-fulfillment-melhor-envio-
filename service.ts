import { AbstractFulfillmentProviderService } from "@medusajs/framework/utils"
import {
  CalculatedShippingOptionPrice,
  CalculateShippingOptionPriceContext,
  CreateFulfillmentResult,
  CreateShippingOptionDTO,
  FulfillmentDTO,
  FulfillmentItemDTO,
  FulfillmentOption,
  FulfillmentOrderDTO,
  Logger,
  ValidateFulfillmentDataContext,
} from "@medusajs/framework/types"

import { MelhorEnvioClient } from "./client"
import { MelhorEnvioOptions } from "./types"
import { buildCalculatePayload, parseServices, selectQuote, SERVICE_NAMES } from "./utils"

type InjectedDependencies = {
  logger: Logger
}

class MelhorEnvioFulfillmentProviderService extends AbstractFulfillmentProviderService {
  static identifier = "melhor-envio"

  protected readonly logger_: Logger
  protected readonly options_: MelhorEnvioOptions
  protected readonly client_: MelhorEnvioClient

  constructor({ logger }: InjectedDependencies, options: MelhorEnvioOptions) {
    super()

    this.logger_ = logger
    this.options_ = options
    this.client_ = new MelhorEnvioClient(options)
  }

  async getFulfillmentOptions(): Promise<FulfillmentOption[]> {
    return parseServices(this.options_.services).map((service) => ({
      id: service,
      name: SERVICE_NAMES[service] ?? `Melhor Envio - Serviço ${service}`,
      service_id: service,
    }))
  }

  async validateFulfillmentData(
    optionData: Record<string, unknown>,
    data: Record<string, unknown>,
    context: ValidateFulfillmentDataContext
  ): Promise<Record<string, unknown>> {
    const serviceId = String(optionData.service_id ?? optionData.id ?? "")
    this.logger_.debug(`[melhor-envio] validateFulfillmentData — service_id=${serviceId}`)

    try {
      const payload = buildCalculatePayload(context, this.options_)
      const quote = selectQuote(await this.client_.calculate(payload), serviceId)

      this.logger_.debug(
        `[melhor-envio] cotação selecionada — service=${quote.id} amount=${quote.amount} prazo=${quote.delivery_time ?? "n/d"} dias`
      )

      return {
        ...data,
        melhor_envio: {
          quote,
          service_id: String(quote.id),
          delivery_time: quote.delivery_time,
          calculated_at: new Date().toISOString(),
        },
      }
    } catch (err) {
      this.logger_.error(`[melhor-envio] erro em validateFulfillmentData: ${(err as Error).message}`)
      throw err
    }
  }

  async calculatePrice(
    optionData: Record<string, unknown>,
    data: Record<string, unknown>,
    context: CalculateShippingOptionPriceContext
  ): Promise<CalculatedShippingOptionPrice> {
    const serviceId = String(optionData.service_id ?? optionData.id ?? "")
    this.logger_.debug(`[melhor-envio] calculatePrice — service_id=${serviceId}`)

    try {
      const payload = buildCalculatePayload(context, this.options_)
      const quote = selectQuote(await this.client_.calculate(payload), serviceId)

      this.logger_.debug(`[melhor-envio] preço calculado — R$ ${quote.amount / 100}`)

      return {
        calculated_amount: quote.amount,
        is_calculated_price_tax_inclusive: false,
      }
    } catch (err) {
      this.logger_.error(`[melhor-envio] erro em calculatePrice: ${(err as Error).message}`)
      throw err
    }
  }

  async canCalculate(_data: CreateShippingOptionDTO): Promise<boolean> {
    const configured = this.client_.isConfigured() && Boolean(this.options_.fromPostalCode)

    if (!configured) {
      this.logger_.warn(
        "[melhor-envio] canCalculate=false — verifique MELHOR_ENVIO_ACCESS_TOKEN e MELHOR_ENVIO_FROM_POSTAL_CODE"
      )
    }

    return configured
  }

  async validateOption(data: Record<string, unknown>): Promise<boolean> {
    const serviceId = String(data.service_id ?? data.id ?? "")

    return parseServices(this.options_.services).includes(serviceId)
  }

  async createFulfillment(
    data: Record<string, unknown>,
    _items: Partial<Omit<FulfillmentItemDTO, "fulfillment">>[],
    _order: Partial<FulfillmentOrderDTO> | undefined,
    fulfillment: Partial<Omit<FulfillmentDTO, "provider_id" | "data" | "items">>
  ): Promise<CreateFulfillmentResult> {
    this.logger_.debug(`[melhor-envio] createFulfillment — fulfillment_id=${fulfillment.id ?? "n/d"}`)

    return {
      data: {
        melhor_envio: data.melhor_envio ?? null,
        fulfillment_id: fulfillment.id ?? null,
      },
      labels: [],
    }
  }

  async cancelFulfillment(data: Record<string, unknown>): Promise<Record<string, unknown>> {
    return data
  }

  async createReturnFulfillment(
    fulfillment: Record<string, unknown>
  ): Promise<CreateFulfillmentResult> {
    return {
      data: fulfillment,
      labels: [],
    }
  }

  async getFulfillmentDocuments(): Promise<never[]> {
    return []
  }

  async getReturnDocuments(): Promise<never[]> {
    return []
  }

  async getShipmentDocuments(): Promise<never[]> {
    return []
  }

  async retrieveDocuments(): Promise<void> {
    return
  }
}

export default MelhorEnvioFulfillmentProviderService
