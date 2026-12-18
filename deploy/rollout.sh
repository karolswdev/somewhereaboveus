#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
: "${KUBECONFIG:?Set KUBECONFIG to the target cluster file}"
test "$(kubectl config current-context)" = lke577204-ctx
image="${1:-$(cat image.txt)}"
[[ "$image" =~ ^registry\.catalystengine\.work/somewhereabove@sha256:[0-9a-f]{64}$ ]]
kubectl apply -f namespace.yaml
kubectl -n catalyst-infra get secret registry-credentials -o json | python3 -c '
import base64,json,sys
d=json.load(sys.stdin)["data"]
auth=base64.b64encode(b":".join(base64.b64decode(d["pull-"+k]) for k in ["username","password"])).decode()
config=json.dumps({"auths":{"registry.catalystengine.work":{"auth":auth}}})
json.dump({"apiVersion":"v1","kind":"Secret","type":"kubernetes.io/dockerconfigjson",
 "metadata":{"name":"registry-pull","namespace":"somewhereabove"},
 "data":{".dockerconfigjson":base64.b64encode(config.encode()).decode()}},sys.stdout)
' | kubectl apply --server-side --field-manager=somewhereabove -f -
sed "s|IMAGE_REF|$image|" site.yaml | kubectl apply -f -
kubectl -n somewhereabove rollout status deployment/site --timeout=150s
printf '%s\n' "$image" > image.txt
