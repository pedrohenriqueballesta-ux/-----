#!/usr/bin/env bash
set -euo pipefail
umask 077
ambiente=$1
acao=$2
referencia=${3:-}
case "$ambiente" in staging|production) ;; *) exit 2 ;; esac
case "$acao" in publicar|rollback) ;; *) exit 2 ;; esac
raiz=$(cd -- "$(dirname -- "$0")" && pwd -P)
env="/etc/dbzevolution/$ambiente.env"
registro="/var/lib/dbzevolution-release/$ambiente"
mkdir -p -- "$registro"
exec 9>"$registro/deploy.lock"
flock -n 9
export DBZ_AMBIENTE="$ambiente"
valida() { [[ "$1" =~ ^ghcr\.io/[a-z0-9._/-]+@sha256:[0-9a-f]{64}$ ]]; }
compose(){
  docker compose --env-file "$env" --project-name "dbz-$ambiente" --file "$raiz/compose.yml" "$@"
}
atual=$(cat "$registro/atual" 2>/dev/null || :)
if [[ "$acao" == rollback ]]; then referencia=$(cat "$registro/anterior"); fi
valida "$referencia"
export DBZ_IMAGE="$referencia"
compose config --quiet
compose pull jogo portal
testar() {
  compose exec -T portal node -e "Promise.all(['/healthz','/api/status'].map(p=>fetch('http://127.0.0.1:3100'+p).then(r=>{if(!r.ok)throw Error(p);return r.json()}))).then(([,s])=>{if(!s.ok)process.exitCode=1}).catch(()=>{process.exitCode=1})"
}
subir() {
  compose up -d --wait --wait-timeout 90 jogo portal proxy &&
    compose exec -T proxy nginx -t &&
    compose exec -T proxy nginx -s reload &&
    testar
}
if ! subir; then
  if valida "$atual"; then
    DBZ_IMAGE="$atual"
    subir
  fi
  exit 1
fi
if valida "$atual"; then printf '%s\n' "$atual" > "$registro/anterior"; fi
printf '%s\n' "$referencia" > "$registro/atual"
