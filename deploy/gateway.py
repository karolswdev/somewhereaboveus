"""Append only the two site listeners to the shared Envoy Gateway."""
import json
import subprocess as sp

gateway = ['kubectl', '-n', 'catalyst-api-gateway']
name = 'catalyst-gateway'
host = 'somewhereabove.us'
if sp.check_output(['kubectl','config','current-context'],text=True).strip() != 'lke577204-ctx':
    raise SystemExit('Unexpected Kubernetes context')
current = json.loads(sp.check_output(gateway + ['get','gateway',name,'-o','json']))
if current['metadata']['annotations'].get('cert-manager.io/cluster-issuer') != 'letsencrypt-prod':
    raise SystemExit('Unexpected Gateway certificate issuer')
listeners = current['spec']['listeners']
patch = [dict(op='test',path='/metadata/resourceVersion',value=current['metadata']['resourceVersion'])]
for protocol, port in [('HTTP',80),('HTTPS',443)]:
    listener = dict(name='somewhereabove-'+protocol.lower(), hostname=host, protocol=protocol, port=port,
                    allowedRoutes={'namespaces': {'from':'Selector','selector':{
                        'matchExpressions':[{'key':'kubernetes.io/metadata.name','operator':'In',
                            'values':['somewhereabove','catalyst-api-gateway']}]}}})
    if port == 443:
        listener['tls'] = {'mode':'Terminate','certificateRefs':[
            {'kind':'Secret','group':'','name':'somewhereabove-tls'}]}
    matches = [l for l in listeners if l['name']==listener['name'] or
               (l.get('hostname')==host and l['port']==port)]
    if not matches:
        patch.append(dict(op='add',path='/spec/listeners/-',value=listener))
    elif matches != [listener]:
        raise SystemExit('Existing listener differs, leaving gateway untouched')
if len(patch)>1:
    sp.run(gateway + ['patch','gateway',name,'--type=json','-p',json.dumps(patch)],check=True)
