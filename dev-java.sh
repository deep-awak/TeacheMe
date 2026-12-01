#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$ROOT_DIR/apps/backend-java"
COMPOSE_FILE="$BACKEND_DIR/compose.yaml"
ENV_FILE="${TEACHME_ENV_FILE:-$BACKEND_DIR/.env}"

if ! command -v docker >/dev/null 2>&1 || ! docker compose version >/dev/null 2>&1; then
  printf '%s\n' 'Docker Compose v2 est requis pour lancer le backend Java.' >&2
  exit 1
fi
if ! command -v npm >/dev/null 2>&1; then
  printf '%s\n' 'npm est requis pour lancer le frontend.' >&2
  exit 1
fi
if ! command -v setsid >/dev/null 2>&1; then
  printf '%s\n' 'setsid est requis pour arrêter proprement le frontend.' >&2
  exit 1
fi
if [[ ! -f "$ENV_FILE" ]]; then
  ENV_FILE="$BACKEND_DIR/.env.example"
  printf '%s\n' 'Aucun .env local trouvé : utilisation des valeurs de développement de apps/backend-java/.env.'
  printf '%s\n' 'Configurez Google OAuth dans apps/backend-java/.env pour activer la connexion Google.'
fi

compose=(docker compose --env-file "$ENV_FILE" --project-directory "$BACKEND_DIR" -f "$COMPOSE_FILE")
frontend_pid=""
cleanup() {
  local exit_code=$?
  trap - EXIT INT TERM
  if [[ -n "$frontend_pid" ]] && kill -0 "$frontend_pid" 2>/dev/null; then
    kill -TERM -- "-$frontend_pid" 2>/dev/null || true
    wait "$frontend_pid" 2>/dev/null || true
  fi
  printf '\n%s\n' 'Arrêt des services backend TeachMe…'
  if ! "${compose[@]}" down; then
    exit_code=1
  fi
  exit "$exit_code"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

if ! "${compose[@]}" up --build --wait --wait-timeout 180 --detach; then
  printf '%s\n' 'Échec du démarrage du backend ; derniers journaux Compose :' >&2
  "${compose[@]}" logs --no-color --tail=100 >&2 || true
  exit 1
fi
printf '%s\n' 'Backend prêt sur http://localhost:8080 ; frontend : http://localhost:5173'
setsid npm --prefix "$ROOT_DIR" run dev:frontend &
frontend_pid=$!
wait "$frontend_pid"