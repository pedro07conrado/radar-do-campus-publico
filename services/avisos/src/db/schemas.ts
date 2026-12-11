import { sql } from "drizzle-orm";
import {
    text,
    timestamp,
    index,
    primaryKey,
    smallint,
    check,
    uuid,
    pgSchema,
    integer
} from "drizzle-orm/pg-core";

export const auth = pgSchema('auth');
export const radar = pgSchema('radar');

//============= AUTH =============
export const accounts = auth.table('accounts', {
    id: uuid('id').primaryKey(),
    email: text('email').notNull().unique(),
    role: text('role').notNull(),
    passwordHash: text('password_hash').notNull()
}, (t) => [check('accounts_role_check', sql`${t.role} in ('student', 'publisher')`)]);

export const sessions = auth.table('sessions', {
    tokenHash: text('token_hash').primaryKey(),
    accountId: uuid('account_id').notNull().references(() => accounts.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull()
});

//============= RADAR =============
export const tiposAviso = radar.table('tipos_aviso', {
    id: smallint().primaryKey().generatedAlwaysAsIdentity(),
    name: text('nome').notNull().unique()
});

export const inscricoes = radar.table('inscricoes', {
    userId: uuid('usuario_id').notNull().references(() => accounts.id, { onDelete: 'cascade' }),
    typeId: smallint('tipo_id').notNull(),
    createdAt: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow()
}, (t) => [
    primaryKey({ columns: [t.userId, t.typeId] }),
    index('inscricoes_tipo_id_idx').on(t.typeId)
]);

export const avisos = radar.table('avisos', {
    id: uuid('id').primaryKey().defaultRandom(),
    title: text('titulo').notNull(),
    description: text('descricao').notNull(),
    typeId: smallint('tipo_id').notNull().references(() => tiposAviso.id),
    authorId: uuid('autor_id').notNull().references(() => accounts.id),
    publishedAt: timestamp('publicado_em', { withTimezone: true }).notNull().defaultNow()
});

export const envios = radar.table('envios', {
    avisoId: uuid('aviso_id').notNull().references(() => avisos.id, { onDelete: 'cascade' }),
    userId: uuid('usuario_id').notNull().references(() => accounts.id, { onDelete: 'cascade' }),
    status: text('status').notNull().default('pendente'),
    attempts: integer('tentativas').notNull().default(0),
    lastError: text('ultimo_erro'),
    createdAt: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
    sentAt: timestamp('enviado_em', { withTimezone: true })
}, (t) => [
    primaryKey({ columns: [t.avisoId, t.userId] }),
    check('envios_status_check', sql`${t.status} in ('pendente','enviado','falhou')`),
]);