package br.edu.utfpr.radar.service;

import br.edu.utfpr.radar.model.Notificacao;
import jakarta.mail.Message;
import jakarta.mail.MessagingException;
import jakarta.mail.Session;
import jakarta.mail.Transport;
import jakarta.mail.internet.MimeMessage;

import java.util.Properties;

public class EmailService {
    private final Session session;
    private final String remetente;

    public EmailService(String smtpHost, String smtpPort, String remetente) {
        Properties smtp = new Properties();
        smtp.put("mail.smtp.host", smtpHost);
        smtp.put("mail.smtp.port", smtpPort);
        this.session = Session.getInstance(smtp);
        this.remetente = remetente;
    }

    public void enviar(Notificacao n) throws MessagingException {
        var msg = new MimeMessage(session);
        msg.setFrom(remetente);
        msg.setRecipients(Message.RecipientType.TO, n.email());
        msg.setSubject("[Radar do Campus] " + n.titulo(), "UTF-8");
        msg.setText(n.descricao(), "UTF-8");
        Transport.send(msg);
    }
}
