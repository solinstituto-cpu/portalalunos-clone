// =============================================
// SERVIÇO: TEMPLATES WORD (.docx) COM MERGE
// =============================================

import Docxtemplater from 'docxtemplater';
import PizZip from 'pizzip';
import { supabase } from '../../../lib/supabase';
import type { DocumentType } from '../types';
import { getSchoolSettings } from './documentService';
import { getDocumentCategoryConfig, saveDocumentCategoryConfig } from './documentCategoryService';

const WORD_BUCKET = 'document-word-templates';

export async function ensureWordTemplateBucket(): Promise<void> {
  try {
    await supabase.storage.createBucket(WORD_BUCKET, { public: false });
  } catch {
    // bucket já existe
  }
}

export async function uploadWordTemplate(
  documentType: DocumentType,
  file: File
): Promise<{ ok: boolean; error?: string }> {
  if (!file.name.toLowerCase().endsWith('.docx')) {
    return { ok: false, error: 'Envie um arquivo .docx (Word).' };
  }

  await ensureWordTemplateBucket();
  const path = `${documentType}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;

  const { error: uploadError } = await supabase.storage
    .from(WORD_BUCKET)
    .upload(path, file, { upsert: true, contentType: file.type || 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });

  if (uploadError) {
    console.error('Erro ao enviar template Word:', uploadError);
    return { ok: false, error: uploadError.message };
  }

  const config = await getDocumentCategoryConfig(documentType);
  const updated = {
    ...config,
    template_source: 'word' as const,
    word_template_path: path,
    word_template_name: file.name,
    word_template_updated_at: new Date().toISOString(),
    customized: true,
  };

  const saved = await saveDocumentCategoryConfig(updated);
  if (!saved) return { ok: false, error: 'Arquivo enviado, mas falha ao salvar configuração.' };

  return { ok: true };
}

export async function downloadWordTemplateArrayBuffer(
  documentType: DocumentType
): Promise<ArrayBuffer | null> {
  const config = await getDocumentCategoryConfig(documentType);
  if (!config.word_template_path) return null;

  const { data, error } = await supabase.storage
    .from(WORD_BUCKET)
    .download(config.word_template_path);

  if (error || !data) {
    console.error('Erro ao baixar template Word:', error);
    return null;
  }
  return data.arrayBuffer();
}

export async function removeWordTemplate(documentType: DocumentType): Promise<boolean> {
  const config = await getDocumentCategoryConfig(documentType);
  if (config.word_template_path) {
    await supabase.storage.from(WORD_BUCKET).remove([config.word_template_path]);
  }

  const updated = {
    ...config,
    template_source: 'system' as const,
    word_template_path: undefined,
    word_template_name: undefined,
    word_template_updated_at: undefined,
    customized: true,
  };
  return saveDocumentCategoryConfig(updated);
}

export async function fillWordTemplate(
  documentType: DocumentType,
  mergeVars: Record<string, string>
): Promise<Blob | null> {
  const buffer = await downloadWordTemplateArrayBuffer(documentType);
  if (!buffer) return null;

  try {
    const zip = new PizZip(buffer);
    const doc = new Docxtemplater(zip, {
      paragraphLoop: true,
      linebreaks: true,
      delimiters: { start: '{{', end: '}}' },
    });

    doc.render(mergeVars);
    const out = doc.getZip().generate({
      type: 'blob',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
    return out;
  } catch (err) {
    console.error('Erro ao preencher template Word:', err);
    return null;
  }
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function switchCategoryToSystemTemplate(documentType: DocumentType): Promise<boolean> {
  const config = await getDocumentCategoryConfig(documentType);
  if (config.word_template_path) {
    await supabase.storage.from(WORD_BUCKET).remove([config.word_template_path]).catch(() => {});
  }
  return saveDocumentCategoryConfig({
    ...config,
    template_source: 'system',
    word_template_path: undefined,
    word_template_name: undefined,
    word_template_updated_at: undefined,
    customized: true,
  });
}

export async function getWordTemplateInfo(documentType: DocumentType): Promise<{
  hasTemplate: boolean;
  name?: string;
  updatedAt?: string;
}> {
  const config = await getDocumentCategoryConfig(documentType);
  return {
    hasTemplate: Boolean(config.word_template_path),
    name: config.word_template_name,
    updatedAt: config.word_template_updated_at,
  };
}
