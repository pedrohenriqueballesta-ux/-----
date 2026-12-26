#!/usr/bin/env bash
set -euo pipefail
umask 077
raiz=$(cd -- "$(dirname -- "$0")/.." && pwd -P)
: "${DBZ_DATA_PATH:?Volume de origem}"
: "${DBZ_BACKUP_ROOT:?Pasta privada de backups}"
: "${DBZ_BACKUP_AGE_RECIPIENT:?Chave pública age de destino}"
[[ "$DBZ_BACKUP_ROOT" = /* && "$DBZ_BACKUP_ROOT" != / ]] || exit 2
[[ "$DBZ_DATA_PATH" = /* && "$DBZ_DATA_PATH" != / ]] || exit 2
mkdir -p -- "$DBZ_BACKUP_ROOT"
base=$(realpath -- "$DBZ_BACKUP_ROOT")
dados=$(realpath -- "$DBZ_DATA_PATH")
[[ "$base" != "$dados" && "$base/" != "$dados/"* && "$dados/" != "$base/"* ]] || exit 2
exec 9>"$base/.backup.lock"
flock -n 9
trabalho=$(mktemp -d -- "$base/.dbz-tmp.XXXXXXXX")
limpar() {
  if [[ "${trabalho%/*}" == "$base" && "${trabalho##*/}" == .dbz-tmp.* ]]; then rm -r -- "$trabalho"; fi
}
trap limpar EXIT
nome="dbz-$(date -u +%Y%m%dT%H%M%SZ).tar.age"
node "$raiz/ferramentas/backup-jogo.mjs" criar "$dados" "$trabalho/snapshot"
tar -C "$trabalho" -cf - snapshot | age -r "$DBZ_BACKUP_AGE_RECIPIENT" -o "$trabalho/$nome"
mv -- "$trabalho/$nome" "$base/$nome"
(cd "$base" && sha256sum -- "$nome" > "$nome.sha256")
if [[ -n "${DBZ_BACKUP_REMOTE:-}" ]]; then
  rclone copyto -- "$base/$nome" "${DBZ_BACKUP_REMOTE%/}/$nome"
  rclone copyto -- "$base/$nome.sha256" "${DBZ_BACKUP_REMOTE%/}/$nome.sha256"
fi
find "$base" -maxdepth 1 -type f \( -name 'dbz-????????T??????Z.tar.age' -o -name 'dbz-????????T??????Z.tar.age.sha256' \) -mtime +14 -delete
