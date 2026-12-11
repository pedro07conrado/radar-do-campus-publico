# Radar do Campus

Projeto acadêmico de Sistemas Distribuídos da UTFPR para um portal de avisos do campus com notificações assíncronas.

![Diagrama da arquitetura do Radar do Campus](./radar-do-campus-arquitetura.png)

## Como rodar

```
docker compose up -d --build
```

| Endereço | O quê |
|----------|-------|
| http://localhost | Portal (Nginx: front + API) |
| http://localhost:8025 | Caixa de e-mail (Mailpit) |
| http://localhost:15672 | Painel do RabbitMQ (guest/guest) |

As migrations rodam sozinhas no serviço `migrate` antes do login e dos avisos subirem.
