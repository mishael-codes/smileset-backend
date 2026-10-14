import { Module } from "@medusajs/framework/utils";

import CommerceModuleService from "./service";

export const COMMERCE_MODULE = "commerce";

export default Module(COMMERCE_MODULE, {
  service: CommerceModuleService,
});
