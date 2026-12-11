-- Up Migration
-- Renomeia em vez de apagar: mantém os ids, então avisos e inscrições existentes continuam válidos.
UPDATE radar.tipos_aviso SET nome = 'Vaga de estágio' WHERE nome = 'Evento';
UPDATE radar.tipos_aviso SET nome = 'Projeto de extensão' WHERE nome = 'Urgente';

-- Down Migration
UPDATE radar.tipos_aviso SET nome = 'Evento' WHERE nome = 'Vaga de estágio';
UPDATE radar.tipos_aviso SET nome = 'Urgente' WHERE nome = 'Projeto de extensão';
