package br.edu.utfpr.radar.model;

import java.util.UUID;

/**
 * Mensagem da fila notificacoes.avisos, uma por destinatário:
 * {"avisoId": "<uuid>", "usuarioId": "<uuid>", "email": "...", "tipo": "...", "titulo": "...", "descricao": "..."}
 *
 * tipo é opcional: mensagens publicadas antes dele existir continuam válidas.
 */
public record Notificacao(UUID avisoId, UUID usuarioId, String email, String tipo, String titulo, String descricao) {

    public boolean completa() {
        return avisoId != null && usuarioId != null && email != null && titulo != null && descricao != null;
    }
}
