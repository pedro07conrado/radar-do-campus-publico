import { createHash } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { db } from "../db/client";
import { accounts, sessions } from "../db/schemas";

export type UsuarioAutenticado = {
    id: string;
    email: string;
    role: string;
};

function hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
}

export async function buscarUsuarioPorToken(token: string): Promise<UsuarioAutenticado | null> {
    const [usuario] = await db
        .select({
            id: accounts.id,
            email: accounts.email,
            role: accounts.role,
        })
        .from(sessions)
        .innerJoin(accounts, eq(accounts.id, sessions.accountId))
        .where(
            and(
                eq(sessions.tokenHash, hashToken(token)),
                gt(sessions.expiresAt, new Date())
            )
        )
        .limit(1);

    return usuario ?? null;
}
