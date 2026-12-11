package br.edu.utfpr.radar;

import br.edu.utfpr.radar.consumer.NotificacaoConsumer;
import br.edu.utfpr.radar.repository.EnvioRepository;
import br.edu.utfpr.radar.service.EmailService;
import com.rabbitmq.client.ConnectionFactory;

/** Lê a configuração do ambiente, monta as dependências e inicia o consumidor. */
public class Main {

    public static void main(String[] args) throws Exception {
        var email = new EmailService(
                env("SMTP_HOST", "localhost"),
                env("SMTP_PORT", "1025"),
                env("MAIL_FROM", "radar@example.test"));
        var envios = new EnvioRepository(
                env("JDBC_URL", "jdbc:postgresql://localhost:5432/postgres?user=postgres&password=postgres"));

        var factory = new ConnectionFactory();
        factory.setUri(env("RABBITMQ_URL", "amqp://guest:guest@localhost:5672"));
        var channel = factory.newConnection().createChannel();

        new NotificacaoConsumer(channel, email, envios).iniciar();
        System.out.println("Consumindo " + NotificacaoConsumer.FILA);
    }

    private static String env(String name, String fallback) {
        String v = System.getenv(name);
        return v == null || v.isBlank() ? fallback : v;
    }
}
