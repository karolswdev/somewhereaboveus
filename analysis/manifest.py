import json
s=json.load(open('specs/world_architecture.json'))
p=json.load(open('analysis/colors.json'))
cuts=json.load(open('analysis/cuts.json'))
data="""Two-storey gallery, orange cornice, recessed shops, stained irises and inverted cones of light|Blue vertical shafts, warm diffuse wall wash|Apricot balcony sentry and trailing robes|da7539 b6c9ff 7487c5
Divided ceremonial disc and carved moon gallery beneath a three-orb vault|Cyan window shafts across rose velvet and gold reflected in black lacquer|Porcelain court and a standing circle of initiates|fc8063 b1beff 160e2b
Fluted concrete parasols, rock tunnel and recessed forest shrine|Ember oculi and a descending crimson fan amid blue pines|Slow procession beside a hovering saucer and midnight gathering|ee6545 8394ff 302b60
Barrel of colored glass, ramp, pendant discs and palms|Mosaic daylight overhead, low orange bounce|Slow advance under passing panels|ed9355 edffb3 7972b2
Scalloped stair, circular basin, globes|Oval overhead milk glass, sharp side spill|Quiescent surface|ec905e 879cd9 665783
Brown chamber with divided arched window and drapes|Raking blue sunlight from left, sconce|Dust in sunlight|f99e5f abacff 746688
Paired racks, tiled lights, mannequin gathering and portrait|Fluorescent overhead, moon at exit|Immobile hanging robes|dd8151 aabeef 896c8c
Color blocking into dark tiled arch march|Small zenith lamps with long diagonal shadows|Yellow, coral and lilac procession|ffd932 ebdeef 696482
Pleated curtains, round cutouts and celestial ceiling|Yellow pink side pools|Silent approach to black arch|ec935d d9e567 786992
Lancets, organ and conical rainbow fountain|Magenta backlight, prismatic caustics|Orange keyboard player|fc80db 82fff7 804ba0
Red colonnade, far orange sun in blue apse|Left clerestory red spill|Light ebbs on stone|dc202b ff672e 8c232e
Amber containment cylinder, central violet ritual fountain in circle of fins|Axial amber and silver-violet beams|Multicolor circle of worshippers|ffa032 dd96ff 5e4769
Open roof, pink supports, yellow coping, orange slide, waterfall|Cold lateral moonlight, sky pool|Four dark robes drift and dip with clinging foam and expanding wakes|f18544 654dba 474775
Silver water walls, tile, apertures, ramps and slides|Skylight spots and shadows below arches|Black and orange watchers|f7a545 839ee8 595581
Arch in stone above green valley, waterfall, blue needles|Sun from upper left, distinct long shadows|Apricot queue, dancers|e99688 708acc 948cba
Silver spillway castle, domed silos and outflows|Side sun, cool deep recesses|Swimmers below falls|e28959 627eb3 696c98
Dusk castle above terraces and cascades|Rear orange sun, violet fill|Streaming water|e9552e 757eb7 804967
Ripple road, organic hills, clear bubbles|Pink reflected side light|Drifting droplets|ff977b 8b6096 665385
Floating red orbs and spiny lavender spores, needle city|Peach reflected mist, overhead oculus|Drifting overhead forms|df5838 be94da a48fa6
Mesas, cacti, dunes, road sign|High contrast midday key and cobalt sky|Drifting approach|ff9a57 6371ed a87a83
Evapopark gate, orange coaster, ribbon path and dark figure|Hard yellow key and blue ambient|Solitary guest|ff7630 405ebb 726082
Black cliffs, violet opening, silver stream|Magenta backlight on creeping fog|Apricot file, violet heads|c072e7 7549bf 9471cb
Pyramid field, finials and conifers|Lateral moon and low lavender luminous clouds|Fog below facets|ff9262 7697db 8378b0
Bridge, lamp procession, saucer shrines, black trees|Rose shafts through blue trees|Circle dance and mist|ff8144 6856ad 61568d
Needle towers, illuminated rods and stairs|Backlit indigo, pink flare|Pulsing magenta light|fd6f3a 7354ac aa50bc
Cube villas, canal, hedges and reflected windows|Amber interiors in twilight|Lateral water ripples|f79844 263982 6369ac
Cantilevered warm villa, chimneys and towers|Moonlit overhead and window light|Slow advance through trees|e49a39 36408d 333479
Cloud-top mesa castle and dome district|Orange disk against twilight|Clouds roll between towers|df6731 767abf b294b8
Stepped obsidian towers with parallel light flutes, lavender falls and a tangerine spiral|Saturated rib light under cobalt sky with backlit pink and lilac banks|Diving spiral, cloud walkers and a slow disc rider|fc6526 92bdfd 716499
Fountain after a long axial gallery of glowing oval vaults|Orange skylights on burnt carpet and cool highlights on porcelain|Antiphonal jet and mask choreography with a brisk procession through shallow water|ff8034 9874f0 473b66
Curved glass chamber, reflection plinth, coral pod and triangular cloud gate|Magenta plasma, warm windows, pearl white vapor|Crowned sage, slowly turning prism and a procession into light|f08ab5 e4cafc 8678ae
Round planter balconies and ten tiled arches above a sunken canal|Coral strip lighting and cobalt skylights|Star-Mantle Guide crosses the terrace and canal. The sage watches and bows.|ee846e 394eb7 090813
Meadow disc with miniature cities, pools and a descending bridge|Emerald rim above sapphire bowl|Eight orbiting planets and a pearlescent guide|f988ba 19267f 030219
Terraced coral maze between cypresses under a coffered dome|Amber recessed galleries|Guide ascends into the dome above the sage|ff824b 697bcd 1b1025"""
assert len(data.splitlines())==len(s["zones"])
for z,line in zip(s['zones'],data.splitlines()):
 arch,lit,mot,col=line.split('|')
 c=p[z['frames'][0]]
 a,w,f=['#'+v for v in col.split()]
 z.update(architecture=arch,lighting=lit+', '+('soft-edged shadows' if z['group']!='exterior' else 'crisp silhouettes with diffuse distance'),motion=mot,palette=dict(skyCeiling=c['ceilingOrSkyBand'],shadow=c['shadow'],primary=c['dominant'][1],accent=a,emissive=c['highlight'],waterOrCoolFill=w,fog=f),camera=dict(eyeMetres=1.67,estimatedVerticalFOV=dict(spires=61,masks=64,apex=49,emerge=61,sanctum=46,terrace=52,disc=46,maze=61).get(z["id"],56 if z["group"]=="exterior" else 63),move='axial glide, gentle parallax'),samples={k:p[k] for k in z['frames']})
assert set(p)==set(k for z in s['zones'] for k in z['frames'])
json.dump(dict(source='inputs/World-Input.webm',spires=dict(source='inputs/spires.webm',samples='spires/NNN is the midpoint of second NNN',probe='../analysis/spires/probe.json',shots='../analysis/spires/cuts.json'),emerge=dict(source='inputs/EMERGE.webm',samples='emerge/NNN is the midpoint of second NNN',probe='../analysis/emerge/probe.json',shots='../analysis/emerge/cuts.json'),second=dict(source='inputs/second.webm',samples='second/NNN is the midpoint of second NNN',probe='../analysis/second/probe.json',shots='../analysis/second/cuts.json'),probe='../analysis/probe.json',method='4 Hz RGB difference peaks, 1.25s suppression, supplemental inspection of dissolves (lettered frames). Swatches from 256px median bands, luminance tails and median-cut quantization. Accent, water/fill, fog and lenses are art direction estimates.',shots=cuts,scenes=s['zones']),open('specs/scene_manifest.json','w'),indent=2)
