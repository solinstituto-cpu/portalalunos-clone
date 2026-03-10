-- =============================================================================
-- Adicionar constraint UNIQUE em attendance (event_id, student_id)
-- Necessário para o upsert de frequências funcionar corretamente
-- =============================================================================

-- Primeiro, remover duplicados (mantém o mais recente)
DELETE FROM attendance a
WHERE a.id NOT IN (
  SELECT DISTINCT ON (event_id, student_id) id
  FROM attendance
  WHERE event_id IS NOT NULL AND student_id IS NOT NULL
  ORDER BY event_id, student_id, created_at DESC NULLS LAST
)
AND a.event_id IS NOT NULL 
AND a.student_id IS NOT NULL;

-- Criar a constraint única
ALTER TABLE attendance 
DROP CONSTRAINT IF EXISTS attendance_event_student_unique;

ALTER TABLE attendance 
ADD CONSTRAINT attendance_event_student_unique 
UNIQUE (event_id, student_id);

-- Verificar
SELECT 'Constraint criada com sucesso!' AS resultado;
