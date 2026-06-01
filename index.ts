import { ModuleProvider, Modules } from "@medusajs/framework/utils"

import MelhorEnvioFulfillmentProviderService from "./service"

export default ModuleProvider(Modules.FULFILLMENT, {
  services: [MelhorEnvioFulfillmentProviderService],
})
