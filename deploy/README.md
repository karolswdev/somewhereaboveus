# Hosting somewhereabove.us

The Cloudflare DNS record for the apex points to the shared Envoy Gateway at `172.234.209.38`. The two site pods run in the `somewhereabove` namespace on the same Kubernetes node. They support rolling updates. A node outage would interrupt both replicas.

The image contains the Vite production output and an unprivileged nginx server. The build context excludes source footage, analysis, local configuration and credentials. Only the files with Vite content hashes use long-lived immutable caching. The HTML, GLBs and Atlas images revalidate on subsequent visits.

## Update the site

From the repository root, with Node.js 22.12+, Chrome, Docker Buildx, Python 3, curl, kubectl and access to the Catalyst registry in the target cluster, run

```sh
export KUBECONFIG="$HOME/Downloads/dev-kubeconfig.yaml"
npm ci
npm run deploy
```

[The deployment script](deploy.sh) runs the publish, rollout and verification steps in order. Pushing to GitHub does not deploy the site. Use `npm run verify:live` to check a matching build without deploying.

The publish script builds for Linux amd64, pushes with the registry's client certificate, then removes the temporary builder and credential files. The rollout script checks the cluster context and uses the pull host with an immutable digest. It updates [image.txt](image.txt) after Kubernetes reports the deployment ready. To restore that exact image, run `./deploy/rollout.sh` without arguments. To return to an earlier release, pass its full registry reference including the digest.

The verifier compares all local production files to the server and exercises the title screen, Movement VI, chute and multiple realms in Chrome. Run it against the matching build in `dist/`. If the system DNS resolver still holds a negative response after registration, `node deploy/verify.mjs --public-dns` queries a public resolver and uses the returned address for this test only. Both modes verify the TLS certificate.

## Gateway setup

For initial setup after the first rollout, run `python3 deploy/gateway.py`. It appends hostname-specific HTTP and HTTPS listeners with a resource version check. It leaves all other listeners in place. The existing gateway annotation lets cert-manager handle issuance and renewals using the production Let's Encrypt issuer.

During initial provisioning only, `kubectl apply -f deploy/route.yaml` serves the site over HTTP while the certificate is pending. `node deploy/verify.mjs --direct` tests this route through the gateway IP before public DNS is ready. Once the certificate is ready, use the HTTPS routes for normal operation.

```sh
kubectl -n catalyst-api-gateway wait --for=condition=Ready certificate/somewhereabove-tls --timeout=15m &&
  curl --fail --resolve somewhereabove.us:443:172.234.209.38 -I https://somewhereabove.us/ &&
  kubectl apply -f deploy/https.yaml
```

The HTTP redirect preserves the path and query string. The narrower HTTP-01 challenge path remains available to cert-manager. Standard site updates do not need gateway changes.

## Checks

```sh
kubectl -n somewhereabove get deployment,pods,service,httproutes
kubectl -n catalyst-api-gateway get certificate somewhereabove-tls
dig +short somewhereabove.us A
curl -I 'http://somewhereabove.us/?scene=spires'
curl -I https://somewhereabove.us/
```
