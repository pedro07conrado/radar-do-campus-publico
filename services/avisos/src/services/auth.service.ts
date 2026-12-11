import {
    buscarUsuarioPorToken,
    UsuarioAutenticado,
} from "../repositories/auth.repository";
import { UnauthorizedError } from "../errors/unauthorized.error";

function extrairToken(authorization: string | undefined): string | null {
    if (!authorization) {
        return null;
    }

    const [scheme, token] = authorization.split(' ');
    if (scheme !== 'Bearer' || !token) {
        return null;
    }

    return token;
}

export async function usuarioAutenticado(
    authorization: string | undefined
): Promise<UsuarioAutenticado> {
    const token = extrairToken(authorization);
    const usuario = token ? await buscarUsuarioPorToken(token) : null;

    if (!usuario) {
        throw new UnauthorizedError();
    }

    return usuario;
}
