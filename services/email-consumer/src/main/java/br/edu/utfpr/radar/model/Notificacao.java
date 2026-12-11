package br.edu.utfpr.radar.model;

import java.util.UUID;

/**
 * Mensagem da fila notificacoes.avisos, uma por destinatário:
 * {"avisoId": "<uuid>", "usuarioId": "<uuid>", "email": "...", "titulo": "...", "descricao": "..."}
 */
public record Notificacao(UUID avisoId, UUID usuarioId, String email, String titulo, String descricao) {

    public boolean completa() {
        return avisoId != null && usuarioId != null && email != null && titulo != null && descricao != null;
    }
}
