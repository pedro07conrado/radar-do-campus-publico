# Banco de dados

Migrations de todos os serviços do Radar do Campus, em um só lugar. O versionamento usa o [node-pg-migrate](https://salsita.github.io/node-pg-migrate/) com arquivos SQL na pasta `migrations/`.

| Schema | Dono | Tabelas |
|--------|------|---------|
| `auth` | Serviço de login | `accounts`, `sessions` |
| `radar` | Serviço de avisos | `tipos_aviso`, `inscricoes`, `avisos`, `envios` |

## Como rodar

1. Suba o banco na raiz do projeto: `docker compose up -d`
2. Crie o arquivo `.env` nesta pasta:
   ```
   DATABASE_URL=postgres://postgres:postgres@localhost:5432/postgres
   ```
3. Instale: `npm install`
4. Aplique as migrations: `npm run migrate -- up`

Rode as migrations antes de iniciar qualquer serviço: os serviços não criam tabelas sozinhos.

## Contas de demonstração

A migration `seed-contas-demo` cria:

| Email | Senha | Perfil |
|-------|-------|--------|
| `estudante@example.test` | `estudante-demo-123` | `student` |
| `publicador@example.test` | `publicador-demo-123` | `publisher` |

As senhas estão no repositório: não use esse banco em produção sem remover essas contas.

## Comandos

```
npm run migrate -- up            # aplica as migrations pendentes
npm run migrate -- down          # desfaz a última migration
npm run migrate -- create nome   # cria migrations/<timestamp>_nome.sql
```

## Como o `npm run migrate` funciona

O script, definido no `package.json`, roda:

```
node --env-file-if-exists=.env node_modules/node-pg-migrate/bin/node-pg-migrate.js -m migrations -j sql
```

| Parte | O que faz |
|-------|-----------|
| `--env-file-if-exists=.env` | Carrega o `.env`, de onde vem a `DATABASE_URL` |
| `-m migrations` | Lê as migrations da pasta `migrations/` |
| `-j sql` | Cria as novas migrations (`create`) em SQL |

Tudo depois do `--` é repassado ao node-pg-migrate (`up`, `down`, `create nome`).

No `up`, ele:

1. Pega um lock no banco (`pg_advisory_lock`). Se outra execução já estiver rodando, esta falha na hora em vez de aplicar a mesma migration duas vezes.
2. Compara os arquivos de `migrations/` com os registrados em `public.pgmigrations`.
3. Roda as pendentes em ordem de timestamp, todas em uma única transação: se qualquer uma falhar, nenhuma fica aplicada.
4. Registra cada migration aplicada em `public.pgmigrations`.

O `down` faz o caminho inverso: roda a seção `-- Down Migration` da última migration aplicada e apaga o registro dela. Para desfazer mais de uma, use `npm run migrate -- down 2`.

## Observações

- Cada arquivo tem duas seções:
  ```sql
  -- Up Migration
  ALTER TABLE auth.accounts ADD COLUMN nome text;

  -- Down Migration
  ALTER TABLE auth.accounts DROP COLUMN nome;
  ```
- Nunca edite uma migration que já foi aplicada; crie uma nova.
- A ordem importa: as tabelas de `radar` apontam para `auth.accounts`, então a migration de `auth` vem antes (timestamp menor).
- Cuidado: `down` apaga as tabelas da migration desfeita, com todos os dados.
