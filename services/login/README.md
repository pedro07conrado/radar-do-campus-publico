# Serviço de login

Use Node.js 22 ou superior. Na raiz do repositório, suba o banco com `docker compose up -d --wait postgres`. O serviço inicializa as próprias tabelas no esquema `auth`.

Em `services/login`, copie `.env.example` para `.env` e defina uma senha de 12 a 128 caracteres para cada conta de demonstração. O arquivo `.env` é ignorado pelo Git.

```sh
npm ci
npm run build
npm run seed
npm start
```

O comando de seed cria `estudante@example.test` (`student`) e `publicador@example.test` (`publisher`). Se uma conta já existir, o seed preserva a senha cadastrada. Use essas contas apenas no ambiente de demonstração.

| Rota | Requisição | Resposta |
| --- | --- | --- |
| `POST /auth/login` | JSON com `email` e `password` | `200` com `token`, `expiresAt` e `user`. Dados inválidos retornam `400` e credenciais incorretas retornam `401`. |
| `GET /auth/session` | `Authorization: Bearer <token>` | `200` com `user` ou `401` se a sessão estiver ausente, inválida ou expirada. |
| `GET /auth/permissions/publish` | `Authorization: Bearer <token>` | `200` para publicador, `403` para estudante e `401` se a sessão for inválida. |

O objeto `user` contém `id`, `email` e `role`. A sessão dura uma hora. O token é opaco, e o PostgreSQL armazena apenas o seu hash. O portal pode validar a sessão ao abrir uma área restrita e usar o perfil para mostrar o formulário apropriado. Na rota que cria avisos, a API deve encaminhar o cabeçalho `Authorization` para `/auth/permissions/publish` e só gravar o aviso se receber `200`. Essa checagem no servidor é obrigatória mesmo quando o portal esconde o formulário do estudante.

`npm test` compila o serviço e exercita as rotas HTTP com PostgreSQL embutido (PGlite), sem precisar do Docker.
