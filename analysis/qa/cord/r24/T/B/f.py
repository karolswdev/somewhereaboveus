import json,sys
for l in json.load(open(sys.argv[1]+'/log.json')):
    if l['name'].startswith('F'):print({k:v for k,v in l.items() if k!='tail'})
