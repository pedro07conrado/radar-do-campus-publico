package br.edu.utfpr.radar.consumer;

import br.edu.utfpr.radar.model.Notificacao;
import br.edu.utfpr.radar.repository.EnvioRepository;
import br.edu.utfpr.radar.service.EmailService;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.rabbitmq.client.AMQP;
import com.rabbitmq.client.Channel;
import com.rabbitmq.client.Delivery;
import jakarta.mail.MessagingException;

import java.io.IOException;
import java.util.Map;

/**
 * Consome a fila notificacoes.avisos e envia um e-mail por mensagem.
 * Na 1ª falha a mensagem volta pro fim da fila; na 2ª fica registrada como 'falhou'.
 */
public class NotificacaoConsumer {
    public static final String FILA = "notificacoes.avisos";
    static final String HEADER_TENTATIVAS = "x-tentativas";
    static final int MAX_TENTATIVAS = 2;

    private static final ObjectMapper JSON = new ObjectMapper()
            .configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);

    private final Channel channel;
    private final EmailService email;
    private final EnvioRepository envios;

    public NotificacaoConsumer(Channel channel, EmailService email, EnvioRepository envios) {
        this.channel = channel;
        this.email = email;
        this.envios = envios;
    }

    public void iniciar() throws IOException {
        channel.queueDeclare(FILA, true, false, false, null);
        channel.basicQos(1); // uma mensagem por vez por réplica
        channel.basicConsume(FILA, false, (tag, delivery) -> processar(delivery), tag -> { });
    }

    private void processar(Delivery delivery) throws IOException {
        long deliveryTag = delivery.getEnvelope().getDeliveryTag();
        byte[] body = delivery.getBody();

        Notificacao n;
        try {
            n = JSON.readValue(body, Notificacao.class);
            if (!n.completa()) throw new IllegalArgumentException("campos faltando");
        } catch (Exception e) {
            System.err.println("Mensagem inválida descartada (" + e.getMessage() + "): " + new String(body));
            channel.basicReject(deliveryTag, false);
            return;
        }

        int tentativas = tentativas(delivery.getProperties()) + 1;
        try {
            email.enviar(n);
            envios.marcarEnviado(n, tentativas);
        } catch (MessagingException e) {
            if (tentativas < MAX_TENTATIVAS) {
                reenfileirar(body, tentativas);
                System.err.println("Falha ao enviar para " + n.email() + ", voltou pro fim da fila: " + e.getMessage());
            } else {
                System.err.println("Falha definitiva ao enviar aviso " + n.avisoId() + " para " + n.email() + ": " + e.getMessage());
                envios.marcarFalha(n, tentativas, e.getMessage());
            }
        }
        channel.basicAck(deliveryTag, false);
    }

    // basicNack com requeue devolve pro início da fila; republicar manda pro fim.
    private void reenfileirar(byte[] body, int tentativas) throws IOException {
        var props = new AMQP.BasicProperties.Builder()
                .deliveryMode(2) // persistente
                .contentType("application/json")
                .headers(Map.of(HEADER_TENTATIVAS, tentativas))
                .build();
        channel.basicPublish("", FILA, props, body);
    }

    static int tentativas(AMQP.BasicProperties props) {
        var headers = props.getHeaders();
        return headers != null && headers.get(HEADER_TENTATIVAS) instanceof Number t ? t.intValue() : 0;
    }
}
