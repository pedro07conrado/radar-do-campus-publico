import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schemas"

const connUrl = process.env.DATABASE_URL;
if (!connUrl)
    throw new Error('Defina DATABASE_URL para o serviço de avisos.');

export const pool = new Pool({ connectionString: connUrl });
export const db = drizzle(pool, { schema });

