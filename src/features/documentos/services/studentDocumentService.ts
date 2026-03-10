// =============================================
// SERVICE: Documentos do Aluno (Contratos, Declarações)
// =============================================

import { supabase } from '../../../lib/supabase';

const BUCKET_NAME = 'student-contracts';

export interface StudentDocument {
  id: string;
  student_id: string;
  document_type: 'contrato' | 'declaracao_matricula' | string;
  file_path: string;
  file_name?: string;
  description?: string;
  created_at: string;
  created_by?: string;
  contract_modality?: string;
  contract_course_name?: string;
  contract_turma_name?: string;
}

// Buscar documentos do aluno
export async function getStudentDocuments(studentId: string): Promise<StudentDocument[]> {
  const { data, error } = await supabase
    .from('student_documents')
    .select('*')
    .eq('student_id', studentId)
    .order('created_at', { ascending: false });
  
  if (error) {
    console.error('Erro ao buscar documentos do aluno:', error);
    return [];
  }
  return (data || []) as unknown as StudentDocument[];
}

// Buscar último contrato do aluno
export async function getStudentLatestContract(studentId: string): Promise<StudentDocument | null> {
  const { data, error } = await supabase
    .from('student_documents')
    .select('*')
    .eq('student_id', studentId)
    .eq('document_type', 'contrato')
    .order('created_at', { ascending: false })
    .limit(1)
    .single();
  
  if (error) {
    if (error.code === 'PGRST116') return null; // Não encontrado
    console.error('Erro ao buscar contrato:', error);
    return null;
  }
  return data as unknown as StudentDocument;
}

// Upload do PDF do contrato e registro na tabela
export async function uploadStudentContract(
  studentId: string,
  pdfBlob: Blob,
  metadata: {
    fileName: string;
    modality?: string;
    courseName?: string;
    turmaName?: string;
    createdBy?: string;
  }
): Promise<{ success: boolean; error?: string; documentId?: string }> {
  try {
    // Gerar nome único para o arquivo
    const timestamp = Date.now();
    const safeName = metadata.fileName.replace(/[^a-zA-Z0-9.-]/g, '_');
    const filePath = `${studentId}/${timestamp}_${safeName}`;

    // Upload para o Storage
    const { error: uploadError } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, pdfBlob, {
        contentType: 'application/pdf',
        upsert: false
      });

    if (uploadError) {
      console.error('Erro no upload:', uploadError);
      return { success: false, error: uploadError.message };
    }

    // Registrar na tabela
    const { data, error: insertError } = await supabase
      .from('student_documents')
      .insert({
        student_id: studentId,
        document_type: 'contrato',
        file_path: filePath,
        file_name: metadata.fileName,
        description: `Contrato - ${metadata.courseName || 'Curso'} - ${metadata.turmaName || 'Turma'}`,
        created_by: metadata.createdBy,
        contract_modality: metadata.modality,
        contract_course_name: metadata.courseName,
        contract_turma_name: metadata.turmaName
      })
      .select()
      .single();

    if (insertError) {
      console.error('Erro ao registrar documento:', insertError);
      // Tentar remover arquivo que foi uploaded
      await supabase.storage.from(BUCKET_NAME).remove([filePath]);
      return { success: false, error: insertError.message };
    }

    return { success: true, documentId: (data as { id?: string })?.id };
  } catch (err) {
    console.error('Erro ao disponibilizar contrato:', err);
    return { success: false, error: 'Erro inesperado' };
  }
}

// Gerar URL de download do documento
export async function getDocumentDownloadUrl(filePath: string): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .createSignedUrl(filePath, 3600); // URL válida por 1 hora

  if (error) {
    console.error('Erro ao gerar URL:', error);
    return null;
  }
  return data?.signedUrl || null;
}

// Download direto do documento
export async function downloadDocument(filePath: string): Promise<Blob | null> {
  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .download(filePath);

  if (error) {
    console.error('Erro ao baixar documento:', error);
    return null;
  }
  return data;
}

// Deletar documento (admin)
export async function deleteStudentDocument(documentId: string): Promise<boolean> {
  // Primeiro buscar o documento para pegar o file_path
  const { data: doc, error: fetchError } = await supabase
    .from('student_documents')
    .select('file_path')
    .eq('id', documentId)
    .single();

  if (fetchError || !doc) {
    console.error('Erro ao buscar documento para deletar:', fetchError);
    return false;
  }

  // Remover do Storage
  const { error: storageError } = await supabase.storage
    .from(BUCKET_NAME)
    .remove([(doc as { file_path: string }).file_path]);

  if (storageError) {
    console.error('Erro ao remover do storage:', storageError);
    // Continuar mesmo assim para remover o registro
  }

  // Remover o registro
  const { error: deleteError } = await supabase
    .from('student_documents')
    .delete()
    .eq('id', documentId);

  if (deleteError) {
    console.error('Erro ao deletar registro:', deleteError);
    return false;
  }

  return true;
}
