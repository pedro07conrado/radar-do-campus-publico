const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { before, after, test } = require('node:test');
const { PGlite } = require('@electric-sql/pglite');
const { createLoginApp } = require('../dist/app.js');
const { initializeDatabase } = require('../dist/database.js');
const { hashPassword } = require('../dist/password.js');

const password = 'senha-local-de-teste';
const student = 'estudante@example.test';
const publisher = 'publicador@example.test';
let app;
let baseUrl;
let postgres;

before(async () => {
  postgres = new PGlite();
  const db = {
    query: (text, values) => postgres.query(text, values),
    end: () => postgres.close(),
  };
  await initializeDatabase(db);
  for (const [email, role] of [[student, 'student'], [publisher, 'publisher']]) {
    await db.query(
      'INSERT INTO auth.accounts (id, email, role, password_hash) VALUES ($1, $2, $3, $4)',
      [randomUUID(), email, role, await hashPassword(password)],
    );
  }
  app = await createLoginApp(db);
  await app.listen(0, '127.0.0.1');
  baseUrl = await app.getUrl();
});

after(async () => {
  if (app) await app.close();
  else if (postgres) await postgres.close();
});

function login(email, submittedPassword = password) {
  return fetch(baseUrl + '/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: submittedPassword }),
  });
}

async function loginAs(email) {
  const response = await login(email);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  return response.json();
}

function get(path, token) {
  return fetch(baseUrl + '/auth/' + path, {
    headers: token ? { Authorization: 'Bearer ' + token } : undefined,
  });
}

test('rejeita senhas inválidas e mantém a mesma resposta para conta desconhecida', async () => {
  const wrongPassword = await login(student, 'incorreta');
  const unknownAccount = await login('desconhecido@example.test');
  assert.equal(wrongPassword.status, 401);
  assert.equal(unknownAccount.status, 401);
  assert.deepEqual(await wrongPassword.json(), await unknownAccount.json());
  assert.equal((await login(null)).status, 400);
});

test('valida sessões pelo token e rejeita tokens ausentes ou expirados', async () => {
  const { token, user } = await loginAs('  ESTUDANTE@example.test  ');
  assert.equal(user.role, 'student');
  assert.equal(user.email, student);

  const active = await get('session', token);
  assert.equal(active.status, 200);
  assert.deepEqual(await active.json(), { user });
  assert.equal((await get('session')).status, 401);
  assert.equal((await get('session', 'a'.repeat(43))).status, 401);

  await postgres.query('UPDATE auth.sessions SET expires_at = now() WHERE account_id = $1', [user.id]);
  assert.equal((await get('session', token)).status, 401);
});

test('autoriza apenas publicadores autenticados', async () => {
  const studentSession = await loginAs(student);
  const publisherSession = await loginAs(publisher);
  assert.equal((await get('permissions/publish')).status, 401);
  assert.equal((await get('permissions/publish', studentSession.token)).status, 403);

  const allowed = await get('permissions/publish', publisherSession.token);
  assert.equal(allowed.status, 200);
  assert.deepEqual(await allowed.json(), { user: publisherSession.user });
});
