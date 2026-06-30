// =============================================
// SERVIÇO: CATEGORIAS DE DOCUMENTOS
// =============================================

import { supabase } from '../../../lib/supabase';
import type { DocumentCategoryConfig, DocumentType, SchoolSettings } from '../types';
import {
  buildDefaultCategoryConfigs,
  getConfigurableDocumentTypes,
  getDefaultCategoryConfig,
} from '../config/documentCategoryDefaults';
import { getSchoolSettings } from './documentService';

function parseCategoryTemplates(raw: unknown): Record<string, DocumentCategoryConfig> | null {
  if (!raw) return null;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as Record<string, DocumentCategoryConfig>;
    } catch {
      return null;
    }
  }
  if (typeof raw === 'object') return raw as Record<string, DocumentCategoryConfig>;
  return null;
}

export function resolveDocumentCategoryConfigs(
  school: SchoolSettings | null
): Record<string, DocumentCategoryConfig> {
  const defaults = buildDefaultCategoryConfigs();
  const saved = parseCategoryTemplates(school?.document_category_templates);
  if (!saved) return defaults;

  const merged: Record<string, DocumentCategoryConfig> = { ...defaults };
  for (const type of getConfigurableDocumentTypes()) {
    if (saved[type]) {
      merged[type] = {
        ...defaults[type],
        ...saved[type],
        document_type: type,
        manual_fields: saved[type].manual_fields?.length
          ? saved[type].manual_fields
          : defaults[type].manual_fields,
        body_sections: saved[type].body_sections?.length
          ? saved[type].body_sections
          : defaults[type].body_sections,
      };
    }
  }
  return merged;
}

export async function getDocumentCategoryConfigs(): Promise<Record<string, DocumentCategoryConfig>> {
  const school = await getSchoolSettings();
  return resolveDocumentCategoryConfigs(school);
}

export async function getDocumentCategoryConfig(
  documentType: DocumentType
): Promise<DocumentCategoryConfig> {
  const all = await getDocumentCategoryConfigs();
  return all[documentType] ?? getDefaultCategoryConfig(documentType);
}

export async function saveDocumentCategoryConfig(
  config: DocumentCategoryConfig
): Promise<boolean> {
  const school = await getSchoolSettings();
  if (!school?.id) return false;

  const current = resolveDocumentCategoryConfigs(school);
  const updated: DocumentCategoryConfig = {
    ...config,
    customized: true,
    updated_at: new Date().toISOString(),
  };
  current[config.document_type] = updated;

  const { error } = await supabase
    .from('school_settings')
    .update({ document_category_templates: JSON.stringify(current) })
    .eq('id', school.id);

  if (error) {
    console.error('Erro ao salvar categoria de documento:', error);
    return false;
  }
  return true;
}

export async function saveAllDocumentCategoryConfigs(
  configs: Record<string, DocumentCategoryConfig>
): Promise<boolean> {
  const school = await getSchoolSettings();
  if (!school?.id) return false;

  const { error } = await supabase
    .from('school_settings')
    .update({ document_category_templates: JSON.stringify(configs) })
    .eq('id', school.id);

  if (error) {
    console.error('Erro ao salvar categorias de documento:', error);
    return false;
  }
  return true;
}

export async function resetDocumentCategoryConfig(documentType: DocumentType): Promise<boolean> {
  const school = await getSchoolSettings();
  if (!school?.id) return false;

  const current = resolveDocumentCategoryConfigs(school);
  current[documentType] = getDefaultCategoryConfig(documentType);

  return saveAllDocumentCategoryConfigs(current);
}
