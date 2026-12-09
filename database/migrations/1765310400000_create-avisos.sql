-- Up Migration
CREATE SCHEMA IF NOT EXISTS radar;

CREATE TABLE radar.tipos_aviso (
  id smallint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nome text NOT NULL UNIQUE
);

INSERT INTO radar.tipos_aviso (nome) VALUES ('Comunicado'), ('Evento'), ('Urgente');

-- Quais tipos de aviso cada aluno quer receber.
CREATE TABLE radar.inscricoes (
  usuario_id uuid NOT NULL REFERENCES auth.accounts(id) ON DELETE CASCADE,
  tipo_id smallint NOT NULL REFERENCES radar.tipos_aviso(id) ON DELETE CASCADE,
  criado_em timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (usuario_id, tipo_id)
);

-- Ao publicar, busca os inscritos pelo tipo; a PK só ajuda na busca por usuário.
CREATE INDEX inscricoes_tipo_id_idx ON radar.inscricoes (tipo_id);

CREATE TABLE radar.avisos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo text NOT NULL,
  descricao text NOT NULL,
  tipo_id smallint NOT NULL REFERENCES radar.tipos_aviso(id),
  autor_id uuid NOT NULL REFERENCES auth.accounts(id),
  publicado_em timestamptz NOT NULL DEFAULT now()
);

-- Um envio por aluno por aviso. A PK impede email duplicado quando o
-- RabbitMQ entrega a mesma mensagem duas vezes.
CREATE TABLE radar.envios (
  aviso_id uuid NOT NULL REFERENCES radar.avisos(id) ON DELETE CASCADE,
  usuario_id uuid NOT NULL REFERENCES auth.accounts(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'enviado', 'falhou')),
  tentativas integer NOT NULL DEFAULT 0,
  ultimo_erro text,
  criado_em timestamptz NOT NULL DEFAULT now(),
  enviado_em timestamptz,
  PRIMARY KEY (aviso_id, usuario_id)
);

-- Down Migration
DROP TABLE radar.envios;
DROP TABLE radar.avisos;
DROP TABLE radar.inscricoes;
DROP TABLE radar.tipos_aviso;
