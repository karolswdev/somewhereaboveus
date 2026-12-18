#!/usr/bin/env bash
# Build the public files and use Catalyst's client-certificate authenticated push endpoint.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${KUBECONFIG:?Set KUBECONFIG to the target cluster file}"
test "$(kubectl config current-context)" = lke577204-ctx
npm run build >&2
umask 077
work=$(mktemp -d)
builder="somewhereabove-$$"
cleanup() {
  docker buildx rm "$builder" >/dev/null 2>&1 || true
  rm -rf "$work"
}
trap cleanup EXIT
host=$(docker context inspect --format '{{.Endpoints.docker.Host}}')
plugins="${DOCKER_CONFIG:-$HOME/.docker}/cli-plugins"
if [ -d "$plugins" ]; then ln -s "$plugins" "$work/cli-plugins"; fi
export DOCKER_HOST="$host" DOCKER_CONFIG="$work"
push=registry-push.catalystengine.work
kubectl -n catalyst-infra get secret registry-client-github-actions -o json | python3 -c '
import base64,json,sys,pathlib
d=json.load(sys.stdin)["data"]
for k in ["ca.crt","tls.crt","tls.key"]:
 (pathlib.Path(sys.argv[1])/k).write_bytes(base64.b64decode(d[k]))
' "$work"
kubectl -n catalyst-infra get secret registry-credentials -o json | python3 -c '
import base64,json,sys
d=json.load(sys.stdin)["data"]
auth=base64.b64encode(b":".join(base64.b64decode(d["ci-"+k]) for k in ["username","password"])).decode()
json.dump({"auths":{sys.argv[1]:{"auth":auth}}},sys.stdout)
' "$push" >"$work/config.json"
cat > "$work/buildkit.toml" <<CONFIG
[registry."$push"]
  ca = ["$work/ca.crt"]
  [[registry."$push".keypair]]
    cert = "$work/tls.crt"
    key = "$work/tls.key"
CONFIG
docker buildx create --driver docker-container --name "$builder" --buildkitd-config "$work/buildkit.toml" >&2
docker buildx build --builder "$builder" --platform linux/amd64 --provenance=false --push \
  --metadata-file "$work/meta.json" -f deploy/Dockerfile -t "$push/somewhereabove:$(date -u +%Y%m%d%H%M%S)" . >&2
python3 -c 'import json,sys; print("registry.catalystengine.work/somewhereabove@"+json.load(open(sys.argv[1]))["containerimage.digest"])' "$work/meta.json"
