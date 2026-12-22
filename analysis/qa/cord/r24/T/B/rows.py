# the sweep's rows with a loose end: rows.py <tips folder> <room>
import json,sys
d=json.load(open(sys.argv[1]+'/tips.json'))
for row in d['sweep '+sys.argv[2]]:
    if any(row['views']):print(row['tip'],row['deg'],row['side'],[q and [(k['from'],k['to'],k['gapPx']) for k in q] for q in row['views']])
