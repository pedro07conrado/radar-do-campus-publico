# Radar do Campus

Projeto acadêmico de Sistemas Distribuídos da UTFPR: um portal de avisos do campus com notificações assíncronas por e-mail.

- **Publicador:** publica avisos de um tipo (Comunicado, Vaga de estágio, Projeto de extensão).
- **Aluno:** escolhe de quais tipos quer receber e recebe cada aviso novo por e-mail.

![Diagrama da arquitetura do Radar do Campus](./system-design.svg)

## Componentes

| Componente | Tecnologia | Papel |
|------------|------------|-------|
| NGINX | `nginx/` | Única porta pública (`:80`). Serve o front e encaminha `/auth` ao login e `/avisos`, `/inscricoes`, `/tipos-aviso` ao serviço de avisos |
| Front | `frontend/` · React + Vite | Telas de login, inscrições (aluno) e novo aviso (publicador) |
| Serviço de login | `services/login/` · NestJS | Confere a senha no LDAP e cria a sessão |
| Serviço de avisos | `services/avisos/` · Fastify + Drizzle | Tipos de aviso, inscrições e publicação de avisos |
| Consumidor de e-mail | `services/email-consumer/` · Java | Consome a fila, envia o e-mail e grava o status do envio |
| LDAP | `ldap/` · OpenLDAP | Contas: e-mail, senha e perfil |
| PostgreSQL | `database/` · migrations | Sessões, tipos de aviso, inscrições, avisos e envios |
| RabbitMQ | imagem oficial | Fila durável `notificacoes.avisos` |
| Mailpit | imagem oficial | SMTP de teste: recebe os e-mails sem enviar para fora |

## Como rodar

```
docker compose up -d --build
```

| Endereço | O quê |
|----------|-------|
| http://localhost | Portal (NGINX: front + API) |
| http://localhost:8025 | Caixa de e-mail (Mailpit) |
| http://localhost:15672 | Painel do RabbitMQ (`guest` / `guest`) |
| `ldap://localhost:389` | LDAP (`cn=admin,dc=radar,dc=local` / `admin`) |

As migrations rodam sozinhas no serviço `migrate` antes do login e dos avisos subirem.

Contas de demonstração:

| Email | Senha | Perfil |
|-------|-------|--------|
| `estudante@example.test` | `estudante-demo-123` | aluno (`student`) |
| `publicador@example.test` | `publicador-demo-123` | publicador (`publisher`) |

## Protocolos de comunicação

| De | Para | Protocolo | Para quê |
|----|------|-----------|----------|
| Navegador | NGINX | HTTP `:80` | Front e API pelo mesmo endereço |
| NGINX | Serviço de login | HTTP `:3001` | `POST /auth/login`, `GET /auth/session` |
| NGINX | Serviço de avisos | HTTP `:3333` | `GET /tipos-aviso`, `GET`/`PUT /inscricoes`, `POST /avisos` |
| Serviço de login | LDAP | LDAP `:389` | Buscar a conta pelo e-mail e conferir a senha (bind) |
| Serviço de login | PostgreSQL | SQL `:5432` | Gravar e ler sessões (`auth.sessions`) |
| Serviço de avisos | PostgreSQL | SQL `:5432` | Avisos, inscrições e envios (`radar.*`); validar o token pela sessão |
| Serviço de avisos | LDAP | LDAP `:389` | Buscar o e-mail dos inscritos antes de publicar |
| Serviço de avisos | RabbitMQ | AMQP `:5672` | Publicar uma mensagem por inscrito |
| RabbitMQ | Consumidor de e-mail | AMQP `:5672` | Entregar as mensagens, com ACK manual |
| Consumidor de e-mail | Mailpit | SMTP `:1025` | Enviar o e-mail |
| Consumidor de e-mail | PostgreSQL | SQL `:5432` | Gravar o status do envio (`radar.envios`) |

As rotas da API (menos `/auth/login` e `/tipos-aviso`) exigem o header `Authorization: Bearer <token>`. O token é devolvido pelo login e vale 1 hora.

### RabbitMQ: publicação de um aviso

1. `POST /avisos` grava, numa transação, o aviso e um envio `pendente` por inscrito do tipo (`radar.envios`).
2. Depois do commit, o serviço de avisos busca no LDAP o e-mail de cada inscrito e publica **uma mensagem por destinatário** na fila `notificacoes.avisos`.
3. A resposta 201 só sai depois que o RabbitMQ confirma que gravou as mensagens (*publisher confirms*).
4. O consumidor (2 réplicas, uma mensagem por vez cada) envia o e-mail, grava o status e dá ACK.

Payload (JSON, `content-type: application/json`, mensagem persistente):

```json
{
  "avisoId": "6d1f6a52-3c0e-4a8f-9d55-0f2a7c1b9e10",
  "usuarioId": "00000000-0000-4000-8000-000000000001",
  "email": "estudante@example.test",
  "tipo": "Vaga de estágio",
  "titulo": "Inscrições abertas para estágio em TI",
  "descricao": "A empresa X recebe currículos até sexta."
}
```

| Campo | Uso |
|-------|-----|
| `avisoId`, `usuarioId` | Chave do envio em `radar.envios`, onde o status é gravado |
| `email` | Destinatário. Vem do LDAP, então o consumidor não consulta nada para enviar |
| `tipo` | Aparece no assunto: `[Radar do Campus · Vaga de estágio] Inscrições abertas...` |
| `titulo`, `descricao` | Assunto e corpo do e-mail |

Quando o envio falha:

| Situação | O que acontece |
|----------|----------------|
| 1ª falha de SMTP | A mensagem é republicada **no fim da fila** com o header `x-tentativas: 1`, e a original recebe ACK |
| 2ª falha | Gera log, grava `status = 'falhou'` com o erro em `ultimo_erro` e dá ACK |
| Sucesso | Grava `status = 'enviado'`, `enviado_em` e `tentativas`, e dá ACK |
| JSON inválido ou faltando campo | A mensagem é descartada com log (`basicReject` sem requeue) |

### LDAP: estrutura das contas

As contas ficam numa árvore com uma entrada `inetOrgPerson` por usuário:

```
dc=radar,dc=local                     (raiz: Radar do Campus)
├── cn=admin                          (administrador; os serviços fazem bind como ele para buscar)
└── ou=usuarios                       (todas as contas)
    ├── uid=00000000-…-000000000001   (estudante@example.test)
    └── uid=00000000-…-000000000002   (publicador@example.test)
```

Exemplo de entrada:

```
dn: uid=00000000-0000-4000-8000-000000000002,ou=usuarios,dc=radar,dc=local
objectClass: inetOrgPerson
uid: 00000000-0000-4000-8000-000000000002
cn: Publicador
sn: Demo
mail: publicador@example.test
employeeType: publisher
userPassword: {SSHA}...
```

| Atributo | Significado | Antes ficava em |
|----------|-------------|-----------------|
| `uid` | Id do usuário (uuid). `sessions`, `inscricoes`, `avisos` e `envios` guardam esse valor | `auth.accounts.id` |
| `mail` | E-mail de login e de destino dos avisos | `auth.accounts.email` |
| `employeeType` | Perfil: `student` ou `publisher` | `auth.accounts.role` |
| `userPassword` | Hash da senha (`{SSHA}`) | `auth.accounts.password_hash` |

**Como o login usa o LDAP:**
1. Faz bind como `cn=admin` e busca `(mail=<e-mail>)` em `ou=usuarios`.
2. Confere a senha com um bind usando o DN do próprio usuário. Senha vazia é recusada antes, porque no LDAP isso viraria um bind anônimo.
3. Grava a sessão no PostgreSQL com id, e-mail e perfil. As requisições seguintes não consultam o LDAP.

**Controle de acesso:** quem não está autenticado não lê nada, e `userPassword` só serve para bind. Mais detalhes em [`ldap/README.md`](./ldap/README.md).

## Estrutura do repositório

```
database/          migrations do PostgreSQL (node-pg-migrate)
ldap/              imagem do OpenLDAP e contas de demonstração (seed.ldif)
nginx/             configuração do proxy reverso
frontend/          portal React
services/login/    serviço de login
services/avisos/   serviço de avisos
services/email-consumer/  consumidor de e-mail
system-design.svg  diagrama da arquitetura
```
