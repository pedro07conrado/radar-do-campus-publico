FROM alpine:3.22
RUN apk add --no-cache openldap openldap-back-mdb openldap-clients
COPY slapd.conf /etc/openldap/slapd.conf.template
COPY seed.ldif /seed.ldif
COPY entrypoint.sh /entrypoint.sh
EXPOSE 389
ENTRYPOINT ["/entrypoint.sh"]
