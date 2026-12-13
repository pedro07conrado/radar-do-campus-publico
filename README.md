# Radar do Campus


Projeto acadêmico de Sistemas Distribuídos da UTFPR: um portal de avisos do campus com notificações assíncronas por e-mail.

- **Publicador:** publica avisos de um tipo: Comunicado, Vaga de estágio ou Projeto de extensão.
- **Aluno:** escolhe de quais tipos quer receber e recebe cada aviso novo por e-mail.



**Sumário:** [Vídeo de apresentação](#vídeo-de-apresentação) · [Arquitetura](#arquitetura) · [Tecnologias](#tecnologias) · [Interface dos serviços](#interface-dos-serviços) · [Fluxos principais](#fluxos-principais) · [Aspectos de sistemas distribuídos](#aspectos-de-sistemas-distribuídos) · [Como executar](#como-executar)

## Vídeo de apresentação

[Assista no YouTube](https://youtu.be/5J0o-FgaakM?si=lL49Ho432f2UfnN0)

## Arquitetura

![Diagrama da arquitetura do Radar do Campus](./system-design.svg)

O NGINX é a única porta de entrada: serve o front e encaminha a API para dois serviços HTTP, o de **login** e o de **avisos**. As contas ficam no **LDAP**. Sessões, avisos, inscrições e envios ficam no **PostgreSQL**. O e-mail sai por um caminho assíncrono: o serviço de avisos publica no **RabbitMQ**, e um **consumidor** separado, com 2 réplicas, entrega por SMTP e grava o resultado.

| Componente | Pasta | Papel |
|------------|-------|-------|
| NGINX | `nginx/` | Única porta pública (`:80`). Serve o front e encaminha `/auth` ao login e `/avisos`, `/inscricoes`, `/tipos-aviso` ao serviço de avisos |
| Front | `frontend/` | Telas de login, de inscrições (aluno) e de novo aviso (publicador) |
| Serviço de login | `services/login/` | Confere a senha no LDAP e cria a sessão |
| Serviço de avisos | `services/avisos/` | Tipos de aviso, inscrições e publicação de avisos |
| Consumidor de e-mail | `services/email-consumer/` | Consome a fila, envia o e-mail e grava o status do envio |
| LDAP | `ldap/` | Contas: e-mail, senha e perfil |
| PostgreSQL | `database/` | Sessões, tipos de aviso, inscrições, avisos e envios (migrations) |
| RabbitMQ | (imagem oficial) | Fila durável `notificacoes.avisos` |
| Mailpit | (imagem oficial) | SMTP de teste: recebe os e-mails sem mandar para fora |

### Comunicação entre os componentes

| De | Para | Protocolo | Para quê |
|----|------|-----------|----------|
| Navegador | NGINX | HTTP `:80` | Front e API pelo mesmo endereço |
| NGINX | Serviço de login | HTTP `:3001` | Rotas `/auth/*` |
| NGINX | Serviço de avisos | HTTP `:3333` | Rotas `/tipos-aviso`, `/inscricoes`, `/avisos` |
| Serviço de login | LDAP | LDAP `:389` | Buscar a conta pelo e-mail e conferir a senha (bind) |
| Serviço de login | PostgreSQL | SQL `:5432` | Gravar e ler sessões (`auth.sessions`) |
| Serviço de avisos | PostgreSQL | SQL `:5432` | Avisos, inscrições e envios (`radar.*`); validar o token pela sessão |
| Serviço de avisos | LDAP | LDAP `:389` | Buscar o e-mail dos inscritos antes de publicar |
| Serviço de avisos | RabbitMQ | AMQP `:5672` | Publicar uma mensagem por inscrito, com confirmação do broker |
| RabbitMQ | Consumidor de e-mail | AMQP `:5672` | Entregar as mensagens, com ACK manual |
| Consumidor de e-mail | Mailpit | SMTP `:1025` | Enviar o e-mail |
| Consumidor de e-mail | PostgreSQL | SQL `:5432` | Gravar o status do envio (`radar.envios`) |

Dentro do Docker Compose, cada serviço encontra o outro pelo nome do container (`login`, `avisos`, `rabbitmq`, `ldap`, `postgres`), pelo DNS interno do Docker.

## Tecnologias

| Parte | Tecnologias |
|-------|-------------|
| Front | React 19, TypeScript, Vite |
| Proxy reverso | NGINX |
| Serviço de login | Node.js 24, NestJS, `ldapts` (cliente LDAP), `pg` |
| Serviço de avisos | Node.js 24, Fastify, Zod (validação e Swagger), Drizzle ORM, `amqplib`, `ldapts` |
| Consumidor de e-mail | Java 21, Maven, RabbitMQ Java Client, Jakarta Mail (Angus), Jackson, JDBC (PostgreSQL) |
| Dados | PostgreSQL 17 com migrations em SQL (node-pg-migrate), OpenLDAP 2.6 (Alpine) |
| Mensageria | RabbitMQ 4 |
| E-mail de teste | Mailpit |
| Execução | Docker e Docker Compose |

## Interface dos serviços

### API HTTP

Todas as rotas passam pelo NGINX em `http://localhost`. As marcadas com 🔒 exigem o header `Authorization: Bearer <token>`. O token vem do login e vale 1 hora. Erros respondem `{"message": "..."}`.

| Método e rota | Serviço | Corpo | Resposta |
|---------------|---------|-------|----------|
| `POST /auth/login` | login | `{"email", "password"}` | `200` sessão (abaixo) · `400` campos inválidos · `401` credenciais inválidas |
| `GET /auth/session` 🔒 | login | | `200 {"user": {"id", "email", "role"}}` · `401` |
| `GET /auth/permissions/publish` 🔒 | login | | `200` se for publicador · `401` · `403` |
| `GET /tipos-aviso` | avisos | | `200 [{"id", "name"}]` |
| `GET /inscricoes` 🔒 | avisos | | `200 [{"typeId", "createdAt"}]` · `401` · `404` sem inscrições |
| `PUT /inscricoes` 🔒 | avisos | `{"typeIds": [1, 2]}` (substitui todas) | `204` · `401` · `404` tipo inexistente |
| `POST /avisos` 🔒 | avisos | `{"typeId", "title", "description"}` | `201` aviso criado · `401` · `403` não é publicador · `404` tipo inexistente |

Exemplo de login:

```
curl -X POST http://localhost/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"publicador@example.test","password":"publicador-demo-123"}'
```

```json
{
  "token": "nrV9iVTexIAb2rlSl68saCo5Lg5UTZ9qoOzwf_5bBNY",
  "expiresAt": "2026-12-11T18:12:52.727Z",
  "user": { "id": "00000000-0000-4000-8000-000000000002", "email": "publicador@example.test", "role": "publisher" }
}
```

Exemplo de publicação:

```
curl -X POST http://localhost/avisos -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"typeId":2,"title":"Inscrições abertas para estágio em TI","description":"A empresa X recebe currículos até sexta."}'
```

```json
{
  "id": "6d1f6a52-3c0e-4a8f-9d55-0f2a7c1b9e10",
  "typeId": 2,
  "title": "Inscrições abertas para estágio em TI",
  "description": "A empresa X recebe currículos até sexta.",
  "authorId": "00000000-0000-4000-8000-000000000002",
  "publishedAt": "2026-12-11T17:40:00.000Z"
}
```

### Mensagem da fila (RabbitMQ)

Fila durável `notificacoes.avisos`, **uma mensagem por destinatário**: JSON, `content-type: application/json`, persistente.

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

Uma mensagem republicada depois de uma falha leva o header `x-tentativas` com o número de tentativas já feitas.

### Diretório de contas (LDAP)

Uma entrada `inetOrgPerson` por usuário, todas em `ou=usuarios`:

```
dc=radar,dc=local                     (raiz: Radar do Campus)
├── cn=admin                          (administrador; os serviços fazem bind como ele para buscar)
└── ou=usuarios                       (todas as contas)
    ├── uid=00000000-…-000000000001   (estudante@example.test)
    └── uid=00000000-…-000000000002   (publicador@example.test)
```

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

| Atributo | Significado |
|----------|-------------|
| `uid` | Id do usuário (uuid). `sessions`, `inscricoes`, `avisos` e `envios` guardam esse valor |
| `mail` | E-mail de login e de destino dos avisos |
| `employeeType` | Perfil: `student` (aluno) ou `publisher` (publicador) |
| `userPassword` | Hash da senha (`{SSHA}`) |

Quem não está autenticado não lê nada, e `userPassword` só serve para bind. Mais detalhes em [`ldap/README.md`](./ldap/README.md).

## Fluxos principais

### 1. Login

```mermaid
sequenceDiagram
    actor U as Usuário
    participant N as NGINX
    participant L as Serviço de login
    participant D as LDAP
    participant P as PostgreSQL
    U->>N: POST /auth/login {email, password}
    N->>L: encaminha
    L->>D: bind como admin + busca (mail=email)
    D-->>L: dn, uid, employeeType
    L->>D: bind com o dn do usuário e a senha
    D-->>L: ok (ou credenciais inválidas → 401)
    L->>P: INSERT auth.sessions (hash do token, id, email, perfil)
    L-->>U: 200 {token, user}
```

O token volta para o navegador; o banco guarda só o hash SHA-256 dele. Nas requisições seguintes, os serviços validam o token pela tabela de sessões, sem consultar o LDAP.

### 2. Aluno se inscreve em tipos de aviso

```mermaid
sequenceDiagram
    actor A as Aluno
    participant N as NGINX
    participant V as Serviço de avisos
    participant P as PostgreSQL
    A->>N: GET /tipos-aviso e GET /inscricoes
    N->>V: encaminha
    V->>P: lê tipos e inscrições do usuário da sessão
    V-->>A: lista para marcar
    A->>N: PUT /inscricoes {typeIds}
    N->>V: encaminha
    V->>P: transação: apaga e recria as inscrições do usuário
    V-->>A: 204
```

### 3. Publicação de um aviso e envio dos e-mails

```mermaid
sequenceDiagram
    actor Pub as Publicador
    participant V as Serviço de avisos
    participant P as PostgreSQL
    participant D as LDAP
    participant R as RabbitMQ
    participant C as Consumidor (2 réplicas)
    participant M as Mailpit (SMTP)
    Pub->>V: POST /avisos (via NGINX)
    V->>P: transação: INSERT aviso + 1 envio 'pendente' por inscrito
    V->>D: busca o e-mail de cada inscrito
    V->>R: publica 1 mensagem por inscrito
    R-->>V: confirmação (publisher confirm)
    V-->>Pub: 201 aviso criado
    Note over Pub,V: a resposta não espera nenhum e-mail
    R->>C: entrega (uma por vez por réplica)
    C->>M: envia o e-mail
    C->>P: UPDATE envio: 'enviado', tentativas, enviado_em
    C->>R: ACK
```

Quando o envio falha:

| Situação | O que acontece |
|----------|----------------|
| 1ª falha de SMTP | A mensagem é republicada **no fim da fila** com `x-tentativas: 1`, e a original recebe ACK |
| 2ª falha | Gera log, grava `status = 'falhou'` com o erro em `ultimo_erro` e dá ACK |
| JSON inválido ou faltando campo | A mensagem é descartada com log (`basicReject` sem requeue) |
| Consumidor fora do ar | As mensagens ficam na fila (durável e persistente) e são entregues quando ele volta |

## Aspectos de sistemas distribuídos

- **Comunicação assíncrona:** o produtor (serviço de avisos) e o consumidor (e-mail) só se conhecem pela fila. O POST responde sem esperar o SMTP.
- **Escalabilidade horizontal:** o consumidor roda com 2 réplicas (`deploy.replicas: 2`) na mesma fila. O RabbitMQ distribui as mensagens, e `basicQos(1)` limita cada réplica a uma por vez.
- **Tolerância a falhas:**
  - a fila é durável, as mensagens são persistentes e o publicador espera a confirmação do broker;
  - o ACK é manual, então a mensagem só sai da fila depois de processada;
  - na falha de SMTP, a mensagem é retentada no fim da fila, e na segunda falha o status `falhou` fica registrado;
  - os serviços se recuperam sozinhos (`restart: unless-stopped`);
  - o NGINX volta a resolver o nome de um container recriado.
- **Consistência:** o aviso e os envios `pendente` são gravados numa única transação, e as mensagens só são publicadas depois do commit. A entrega é *at-least-once*: se o consumidor cair entre o SMTP e o ACK, o e-mail pode sair duas vezes.
- **Serviços sem estado:** login e avisos não guardam sessão em memória; o token é validado no banco, então dá para subir mais instâncias atrás do NGINX.
- **Dados distribuídos por responsabilidade:** contas no LDAP (diretório), dados transacionais no PostgreSQL. As tabelas guardam o `uid` do LDAP, sem chave estrangeira entre os dois.
- **Descoberta de serviços:** pelo DNS interno do Docker Compose, por nome.

**Limitações conhecidas:**
- se o RabbitMQ estiver fora no momento do POST, o aviso é salvo mas as mensagens não são reenviadas sozinhas; o padrão outbox resolveria;
- não há HTTPS.

## Como executar

**Requisitos:** Docker com o plugin Docker Compose e as portas 80, 389, 1025, 5432, 5672, 8025 e 15672 livres.

```
docker compose up -d --build
docker compose ps        # tudo Up / healthy; migrate aparece como Exited (0)
```

Na primeira subida, o serviço `migrate` aplica as migrations do PostgreSQL e o LDAP carrega as contas de demonstração. Login e avisos só sobem depois disso.

| Endereço | O quê |
|----------|-------|
| http://localhost | Portal (NGINX: front + API) |
| http://localhost:8025 | Caixa de e-mail (Mailpit) |
| http://localhost:15672 | Painel do RabbitMQ (`guest` / `guest`) |
| `ldap://localhost:389` | LDAP (`cn=admin,dc=radar,dc=local` / `admin`) |

Contas de demonstração:

| Email | Senha | Perfil |
|-------|-------|--------|
| `estudante@example.test` | `estudante-demo-123` | aluno |
| `publicador@example.test` | `publicador-demo-123` | publicador |

**Teste rápido:**
1. Entre como aluno, marque um tipo de aviso e salve.
2. Entre como publicador e publique um aviso desse tipo.
3. Abra o Mailpit: o e-mail chega com o tipo no assunto.

**Comandos úteis:**

```
docker compose logs -f email-consumer      # acompanhar o consumo da fila
docker compose stop email-consumer         # mensagens acumulam na fila (painel do RabbitMQ)
docker compose start email-consumer        # a fila esvazia e os e-mails chegam
docker compose stop mailpit                # força falha de SMTP: retentativa e status 'falhou'
docker compose exec postgres psql -U postgres -c "SELECT status, tentativas, ultimo_erro FROM radar.envios ORDER BY criado_em DESC LIMIT 5"
docker compose down -v                     # derruba tudo e apaga os dados (Postgres e LDAP)
```

Para rodar um serviço fora do Docker, veja o README de cada pasta: [`database/`](./database/README.md), [`services/login/`](./services/login/README.md), [`ldap/`](./ldap/README.md).

## Estrutura do repositório

```
database/                 migrations do PostgreSQL (node-pg-migrate)
ldap/                     imagem do OpenLDAP e contas de demonstração (seed.ldif)
nginx/                    configuração do proxy reverso
frontend/                 portal React
services/login/           serviço de login
services/avisos/          serviço de avisos
services/email-consumer/  consumidor de e-mail (Java)
system-design.svg         diagrama da arquitetura
```
