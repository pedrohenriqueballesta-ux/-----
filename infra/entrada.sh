#!/bin/sh
set -eu
if [ -r /run/secrets/proxy ]; then
  DBI_PROXY_SECRET=$(cat /run/secrets/proxy)
  export DBI_PROXY_SECRET
fi
if [ -r /run/secrets/mp_token ]; then
  DBI_MP_TEST_TOKEN=$(cat /run/secrets/mp_token)
  export DBI_MP_TEST_TOKEN
fi
if [ -r /run/secrets/mp_webhook ]; then
  DBI_MP_WEBHOOK_SECRET=$(cat /run/secrets/mp_webhook)
  export DBI_MP_WEBHOOK_SECRET
fi
exec "$@"
