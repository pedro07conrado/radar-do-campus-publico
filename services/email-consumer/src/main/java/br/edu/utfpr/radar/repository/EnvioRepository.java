package br.edu.utfpr.radar.repository;

import br.edu.utfpr.radar.model.Notificacao;

import java.sql.DriverManager;
import java.sql.SQLException;

/** Grava o resultado do envio em radar.envios. Só escreve: o consumidor não lê nada do banco. */
public class EnvioRepository {
    private final String jdbcUrl;

    public EnvioRepository(String jdbcUrl) {
        this.jdbcUrl = jdbcUrl;
    }

    public void marcarEnviado(Notificacao n, int tentativas) {
        salvar(n, "enviado", tentativas, null);
    }

    public void marcarFalha(Notificacao n, int tentativas, String erro) {
        salvar(n, "falhou", tentativas, erro);
    }

    private void salvar(Notificacao n, String status, int tentativas, String erro) {
        // Conexão por chamada: se o banco cair, a próxima chamada reconecta sozinha.
        try (var db = DriverManager.getConnection(jdbcUrl);
             var ps = db.prepareStatement("""
                     INSERT INTO radar.envios (aviso_id, usuario_id, status, tentativas, ultimo_erro, enviado_em)
                     VALUES (?, ?, ?, ?, ?, CASE WHEN ? = 'enviado' THEN now() END)
                     ON CONFLICT (aviso_id, usuario_id) DO UPDATE
                     SET status = EXCLUDED.status, tentativas = EXCLUDED.tentativas,
                         ultimo_erro = EXCLUDED.ultimo_erro, enviado_em = EXCLUDED.enviado_em""")) {
            ps.setObject(1, n.avisoId());
            ps.setObject(2, n.usuarioId());
            ps.setString(3, status);
            ps.setInt(4, tentativas);
            ps.setString(5, erro);
            ps.setString(6, status);
            ps.executeUpdate();
        } catch (SQLException e) {
            // shortcut: se o banco estiver fora, o status fica só no log; usar uma fila de mensagens mortas se precisar guardar sempre.
            System.err.println("Não salvou status '" + status + "' do aviso " + n.avisoId() + " para " + n.email() + ": " + e.getMessage());
        }
    }
}
