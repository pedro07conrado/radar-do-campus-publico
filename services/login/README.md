# Serviço de login

API de autenticação do Radar do Campus (NestJS + PostgreSQL). Expõe `POST /auth/login`.

## Como rodar

1. Suba o banco na raiz do projeto: `docker compose up -d`
2. Crie o arquivo `.env` nesta pasta:
   ```
   DATABASE_URL=postgres://postgres:postgres@localhost:5432/postgres
   LOGIN_PORT=3001
   ```
3. Aplique as migrations do banco: veja [`database/README.md`](../../database/README.md)
4. Instale e compile: `npm install && npm run build`
5. Inicie o serviço: `npm start`

As contas de demonstração são criadas pelas migrations: veja [`database/README.md`](../../database/README.md#contas-de-demonstração).
