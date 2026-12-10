import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { accounts, inscricoes } from "../db/schemas";

export type Inscricoes = {
    typeId: number;
    createdAt: Date;
};

export async function listarInscricoes(): Promise<Inscricoes[]> {
    return db
        .select({
            typeId: inscricoes.typeId,
            createdAt: inscricoes.createdAt
        })
        .from(inscricoes);
}

export async function usuarioExiste(userId: string): Promise<boolean> {
    const [usuario] = await db
        .select({ id: accounts.id })
        .from(accounts)
        .where(eq(accounts.id, userId))
        .limit(1);

    return usuario !== undefined;
}

export async function substituirInscricoes(
    userId: string,
    typeIds: number[]
): Promise<void> {
    await db.transaction(async tx => {
        await tx.delete(inscricoes).where(eq(inscricoes.userId, userId));

        if (typeIds.length > 0) {
            await tx.insert(inscricoes).values(
                typeIds.map(typeId => ({ userId, typeId }))
            );
        }
    });
}
