-- Ajusta horários dos eventos para exibição correta em Brasília (UTC-3).
-- Os eventos foram importados com 09:00 e 12:30 em UTC; para aparecer 09:00–12:30 no Brasil,
-- precisam estar em UTC como 12:00 e 15:30 (ou seja, adicionar 3 horas).
--
-- Execute no SQL Editor do Supabase UMA VEZ, após a importação da agenda.

UPDATE events
SET
  start_time = start_time + interval '3 hours',
  end_time   = end_time   + interval '3 hours'
WHERE start_time::time = '09:00:00'
  AND end_time::time   = '12:30:00';
