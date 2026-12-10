import { db } from "../db/client";
import { tiposAviso } from "../db/schemas";

export type TipoAviso = {
    id: number;
    name: string;
};

export async function listarTiposAviso(): Promise<TipoAviso[]> {
    return db
        .select({ id: tiposAviso.id, name: tiposAviso.name })
        .from(tiposAviso);
}
