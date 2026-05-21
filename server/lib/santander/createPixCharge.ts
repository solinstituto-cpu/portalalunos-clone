import type { SantanderConfig } from './config.js';
import { createSantanderPixCollection } from './pixCollection.js';
import { createSantanderPixCob, type CreateSantanderPixInput, type CreateSantanderPixResult } from './pixCob.js';

/** Cria cobrança PIX conforme SANTANDER_PIX_API_MODE (collection = Hub de Cobrança, padrão). */
export async function createSantanderPixCharge(
  config: SantanderConfig,
  input: CreateSantanderPixInput
): Promise<CreateSantanderPixResult> {
  if (config.pixApiMode === 'bacen') {
    return createSantanderPixCob(config, input);
  }
  return createSantanderPixCollection(config, input);
}
