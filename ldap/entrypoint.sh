#!/bin/sh
set -e
: "${LDAP_ADMIN_PASSWORD:?Defina LDAP_ADMIN_PASSWORD}"

hash=$(slappasswd -s "$LDAP_ADMIN_PASSWORD")
sed "s|__ROOTPW__|$hash|" /etc/openldap/slapd.conf.template > /etc/openldap/slapd.conf

data=/var/lib/openldap/openldap-data
mkdir -p /run/openldap "$data"
# Popula só na primeira vez: depois os dados ficam no volume.
if [ -z "$(ls -A "$data")" ]; then
    slapadd -f /etc/openldap/slapd.conf -l /seed.ldif
fi

# -d mantém o slapd em primeiro plano (exigido pelo Docker).
exec slapd -d 0 -f /etc/openldap/slapd.conf -h "ldap:///"
