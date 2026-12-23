#!/usr/bin/env bash
# Genera ./traccar.xml a partir de traccar.xml.ejemplo y .env
set -euo pipefail
cd "$(dirname "$0")"
[ -f .env ] || { echo "Falta .env (copia .env.ejemplo)"; exit 1; }
set -a; . ./.env; set +a
for v in SUPABASE_PROJECT_REF GPS_WEBHOOK_TOKEN TRACCAR_REGISTER_UNKNOWN; do
  [ -n "${!v:-}" ] || { echo "Variable vacía: $v"; exit 1; }
done
command -v envsubst >/dev/null || { echo "Instala gettext (envsubst): sudo apt install gettext-base"; exit 1; }
envsubst '${SUPABASE_PROJECT_REF} ${GPS_WEBHOOK_TOKEN} ${TRACCAR_REGISTER_UNKNOWN}' < traccar.xml.ejemplo > traccar.xml
chmod 600 traccar.xml
echo "traccar.xml generado."
