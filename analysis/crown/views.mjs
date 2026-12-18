// Named still views for the Crown pass. `main` is each realm's own opening
// frame; the extra views are the ones CROWN.md asks to be proven.
//   pos/look/fov  camera for the still        t       scene time (default 6.5)
//   fresh         rebuild the realm first     settle  simulated 50 ms steps before the still
//   stand         where the visitor waits while the scene settles
//   act           runs once in the page with (e, w) before settling
//   before        runs with (journey) before the realm is built
const main={name:'main'}
export const views={
  mall:[
    main,
    {name:'vitrine',pos:[-12.6,1.62,6.5],look:[-16,1.95,6],fov:60},
    {name:'vitrines-left',pos:[-11.2,1.67,-2.5],look:[-15.5,1.9,-13],fov:70},
    {name:'vitrines-right',pos:[11.2,1.67,-2.5],look:[15.5,1.9,-13],fov:70},
    {name:'vitrines-far',pos:[-11.2,1.67,2.5],look:[-15.5,1.9,13],fov:70},
    {name:'vitrines-far-right',pos:[11.2,1.67,2.5],look:[15.5,1.9,13],fov:70},
    {name:'mezzanine',pos:[-10.6,6.87,15],look:[2,5.4,-8],fov:62},
    {name:'disc',pos:[3.1,1.67,8],look:[0.2,6.6,-2],fov:70,settle:110,fresh:true},
    {name:'disc-seen',pos:[-1.5,1.67,17.5],look:[2.6,5,6],fov:66,fresh:true,settle:110,stand:[3.1,1.67,8]},
    {name:'rightwall',pos:[-2,1.67,10],look:[12,5.2,-2],fov:55,fresh:true},
    {name:'ceiling',pos:[0,1.67,4],look:[0,12,-5],fov:72},
    {name:'held',fresh:true,act:'w.arrival.hold()',settle:4},
    {name:'breath',fresh:true,act:'w.arrival.hold();w.u.tm.value=5.2;w.arrival.begin()',settle:26},
    {name:'remembered',fresh:true,before:"for(const id of ['pyramids','wardrobe','organ','masks','disc','gallery','valley','sanctum','forest','cloud'])journey.visit(id)",pos:[-11.2,1.67,2.5],look:[-15.5,1.9,13],fov:70},
    {name:'near',fresh:true,pos:[-13.1,1.67,-18.4],look:[-16,2,-18],fov:66,settle:60},
    {name:'riders',pos:[0,1.67,-7],look:[6.4,3.4,-22],fov:60,t:44},
  ],
  arcade:[main,{name:'vault',pos:[2.2,1.67,9],look:[-4,6.5,-3],fov:68},{name:'aisle',pos:[-3.6,1.67,6.5],look:[-10.5,2.2,1],fov:66},{name:'pendants',pos:[0,1.67,11.5],look:[0,7.5,19],fov:66},{name:'answer',act:'w.resonance.send()',settle:22},],
  lobby:[main,{name:'oculi',pos:[-3.2,1.67,-5.6],look:[-6.6,4.3,-12.5],fov:66},{name:'stair',pos:[.6,1.67,2.6],look:[4.6,2.6,-4],fov:60},{name:'arches',pos:[-3,1.67,-1.5],look:[10.9,2.8,2.5],fov:66},{name:'answer',act:'w.resonance.send()',settle:26},],
  suite:[main,{name:'drapes',pos:[-1,1.67,-3.4],look:[1.2,3.2,-8.8],fov:58},{name:'seat',pos:[1.2,1.67,-.5],look:[-5.6,1,-2.6],fov:60},{name:'orb',pos:[1.4,1.67,-3.6],look:[4.6,1.5,-7.6],fov:52},{name:'answer',act:'w.resonance.send()',settle:24},],
  wardrobe:[main,{name:'racks',pos:[.6,1.5,6],look:[-3,1.7,1.5],fov:62},{name:'approach',fresh:true,pos:[0,1.6,-1.6],look:[0,1.8,-17.6],fov:58,settle:140,stand:[0,1.6,-12.5]},{name:'portrait',fresh:true,pos:[.4,1.6,-11.8],look:[0,2.3,-17.6],fov:62,settle:140,stand:[0,1.6,-12.5]},{name:'afar',fresh:true,pos:[0,1.6,-1.6],look:[0,1.8,-17.6],fov:58},{name:'answer',act:'w.resonance.send()',settle:22},],
  procession:[
    main,
    {name:'colonnade',pos:[1.2,1.67,9],look:[-7,2.4,-3],fov:68},
    {name:'censer',pos:[2.6,1.67,11],look:[0,5.2,5],fov:58,t:23},
    {name:'apse',pos:[0,1.67,-14],look:[0,2.4,-28],fov:60,t:31},
    {name:'resonance',fresh:true,act:'w.u.tm.value=4.9;w.resonance.send()',settle:30},
  ],
  curtain:[
    main,
    {name:'planet',pos:[-.6,1.67,8.4],look:[-7.4,3,8],fov:62},
    {name:'ceiling',pos:[0,1.67,6],look:[0,8,-4],fov:74},
    {name:'resonance',fresh:true,act:'w.u.tm.value=4.9;w.resonance.send()',settle:26},
  ],
  organ:[
    main,
    {name:'cypress',pos:[3,1.67,4],look:[9.4,2.6,5.6],fov:60},
    {name:'note',fresh:true,act:'w.u.tm.value=5.7;w.organ.note(5);w.organ.note(2)',settle:16},
    {name:'resonance',fresh:true,act:'w.u.tm.value=4.9;w.resonance.send()',settle:34},
  ],
  cathedral:[
    main,
    {name:'column',pos:[1.5,1.67,6],look:[5.6,5.2,0],fov:66},
    {name:'vault',pos:[0,1.67,6],look:[0,15,-6],fov:76},
    {name:'apse',pos:[0,1.67,-8],look:[0,7.2,-24],fov:64},
    {name:'resonance',fresh:true,act:'w.u.tm.value=4.9;w.resonance.send()',settle:30},
  ],
  ritual:[main,{name:'embers',pos:[-1.5,1.67,4.6],look:[-8,5.2,-7],fov:60},{name:'answer',fresh:true,pos:[0,1.9,10.6],look:[0,1.1,0],fov:62,stand:[0,1.67,4.6],act:'w.u.tm.value=4.6;w.resonance.send()',settle:38}],
  pool:[main,{name:'wall',pos:[4.6,1.67,4],look:[15,3.2,-8],fov:64},{name:'ceiling',pos:[-2,1.67,10],look:[3,10,-6],fov:74},{name:'answer',fresh:true,act:'w.u.tm.value=5;w.resonance.send()',settle:30}],
  gallery:[main,{name:'niche',pos:[6.6,1.67,-1.5],look:[9.4,2.9,-8],fov:60},{name:'arches',pos:[-3,1.67,8],look:[13,3.2,-4],fov:66},{name:'answer',fresh:true,act:'w.u.tm.value=5;w.resonance.send()',settle:30}],
  valley:[main,{name:'spires',pos:[-2,3,2],look:[-3,16,-48],fov:44},{name:'arch',pos:[1.6,1.8,9.5],look:[6.4,3.6,3],fov:62},{name:'falls',pos:[-3.5,1.4,2.5],look:[-9.5,1,-10],fov:56},{name:'answer',fresh:true,act:'w.u.tm.value=5;w.resonance.send()',settle:30}],
  reservoir:[main,{name:'dam',pos:[1.5,1.6,5],look:[0,5.2,-7],fov:62},{name:'outfall',pos:[2.5,1.4,8],look:[-7,1.6,1.6],fov:56},{name:'answer',fresh:true,act:'w.u.tm.value=5;w.resonance.send()',settle:30}],
  citadel:[main,{name:'tiers',pos:[2.4,1.7,6],look:[-1,7,-12],fov:62},{name:'towers',pos:[1,1.7,13],look:[9,6.5,-3],fov:60},{name:'answer',fresh:true,act:'w.u.tm.value=5;w.resonance.send()',settle:30}],
  bubbles:[main,{name:'answer',fresh:true,act:'w.u.tm.value=5.1;w.resonance.send()'}],
  spores:[main,{name:'answer',fresh:true,act:'w.u.tm.value=5.1;w.resonance.send()'}],
  desert:[main,{name:'answer',fresh:true,act:'w.u.tm.value=5.1;w.resonance.send()'}],
  park:[main,{name:'marquee',pos:[-1.2,1.67,17.5],look:[.4,5.6,10],fov:62},{name:'pavilion',pos:[3.2,1.67,21],look:[11,3.6,13],fov:58},{name:'plaza',pos:[0,1.67,24],look:[0,.4,14],fov:60},{name:'coaster',pos:[2,1.67,8],look:[-15,5.5,2],fov:62},{name:'answer',fresh:true,pos:[0,1.67,22],look:[0,3.6,10],fov:56,act:'w.u.tm.value=5.1;w.resonance.send()'}],
  gorge:[main,{name:'falls',pos:[-1.6,1.67,1.5],look:[4,2.6,-4],fov:58},{name:'answer',fresh:true,pos:[-1.6,1.67,1.5],look:[4,2.6,-4],fov:58,act:'w.u.tm.value=5.1;w.resonance.send()'}],
  pyramids:[main,{name:'basin',pos:[2.6,-2.6,-6],look:[-3,-1.2,-20],fov:62},{name:'aperture',pos:[-1.6,-2.9,-8.6],look:[-4.3,1.6,-19],fov:52,settle:90},{name:'answer',fresh:true,pos:[2.6,-2.6,-6],look:[-3,-1.2,-20],fov:62,act:'w.u.tm.value=5.1;w.resonance.send()'}],
  forest:[main,{name:'cones',pos:[.6,1.67,13],look:[-1.6,1.1,4],fov:62},{name:'canopy',pos:[0,1.67,-4],look:[0,9,-24],fov:66},{name:'e',act:'w.u.tm.value=4.9;w.resonance.send()',settle:30,pos:[0,1.67,6],look:[0,6,-20],fov:62}],
  temple:[main,{name:'climb',pos:[0,3.4,-8],look:[0,7.5,-20],fov:66},{name:'curtain',pos:[1.2,2.2,-4.5],look:[-3.4,5,-9],fov:64},{name:'e',act:'w.u.tm.value=4.9;w.resonance.send()',settle:30,pos:[0,3.4,-8],look:[0,7.5,-20],fov:66}],
  canal:[main,{name:'window',pos:[1.5,1.5,13],look:[6.5,3,10],fov:58},{name:'glints',pos:[-.5,1.3,6],look:[2,-.4,-4],fov:60},{name:'e',act:'w.u.tm.value=4.9;w.resonance.send()',settle:30,pos:[0,1.5,10],look:[0,1.4,-8],fov:62}],
  villa:[main,{name:'chamber',pos:[5.6,2.6,-5.4],look:[7,2.7,-11],fov:58},{name:'arcade',pos:[1,1.7,2],look:[2.6,3.4,-10],fov:60},{name:'eaves',pos:[-2,1.7,-1],look:[-3.4,7.4,-9],fov:50},{name:'e',act:'w.u.tm.value=4.9;w.resonance.send()',settle:30,pos:[-2,1.7,9],look:[1.4,4,-6],fov:56}],
  cloud:[main,{name:'terraces',pos:[-1.2,1.67,15],look:[5.4,1.2,9],fov:60},{name:'rotunda',pos:[1.5,1.67,8.6],look:[-10,4.4,12],fov:64},{name:'sea',pos:[-8.6,1.67,-6.6],look:[-60,-7,-14],fov:64},{name:'belvedere',pos:[1.4,1.67,-5.4],look:[-30,-.6,-9],fov:62},{name:'sun',pos:[0,1.67,2],look:[-1,9,-30],fov:62},{name:'answer',fresh:true,act:'w.u.tm.value=5.1;w.resonance.send()'}],
  emerge:[main],
  spires:[main],
  apex:[main],
}
views.canal.push({name:'mid',pos:[0,1.6,12],look:[-6,3.9,3],fov:40},{name:'midr',pos:[0,1.6,12],look:[6,3.9,2],fov:40})
views.gorge.push({name:'bow',fresh:true,act:'w.u.tm.value=5.1;w.resonance.send()'})
views.gorge[2].settle=views.gorge[3].settle=30
for(const id of ['bubbles','spores','desert'])views[id][1].settle=30
const walked="for(const id of ['pyramids','wardrobe','organ','masks','disc','gallery','valley','sanctum','forest','cloud','temple','villa','ritual','canal'])journey.visit(id)"
const converge="for(const l of [0,1]){};w.camera.position.set(0,1.67,8);w.resonance.send()"
views.mall.push(
  {name:'convergence',fresh:true,before:walked,stand:[0,1.67,8],act:converge,settle:110,pos:[0,1.67,19.5],look:[0,4.6,2],fov:64},
  {name:'convergence-floor',fresh:true,stand:[0,1.67,8],act:converge,settle:120,pos:[-7.5,7,17],look:[1,0,4],fov:66},
  {name:'constellation',fresh:true,before:walked,act:"w.scene.getObjectByName('Constellation threads').material.uniforms.born.value=.01",t:40,settle:20,pos:[0,1.67,-9],look:[-2,13.5,-12.5],fov:66},
  {name:'witness',fresh:true,before:walked,pos:[0,1.67,-12],look:[0,6.4,-27.7],fov:42},
  {name:'atrium-vitrines',fresh:true,pos:[0,1.67,-3],look:[-15,1.9,-9],fov:66},
  {name:'atrium-vitrines-right',fresh:true,pos:[0,1.67,3],look:[15,1.9,9],fov:66},
)
views.arcade.push({name:'threshold',fresh:true,stand:[0,1.67,21.6],settle:60,pos:[2.3,1.67,19.2],look:[0,1.9,24.5],fov:62})
views.valley.push({name:'threshold',fresh:true,stand:[4.9,1.9,4.9],settle:60,pos:[2.2,2.2,7.6],look:[5.8,2.6,3.2],fov:60})
views.arcade.push({name:'sweep',fresh:true,act:'w.resonance.send()',settle:55,pos:[0,1.67,10.5],look:[0,5.2,-6],fov:70},
  {name:'sweep-stair',fresh:true,act:'w.resonance.send()',settle:95,pos:[1.5,1.67,-2],look:[0,4.6,-16],fov:68})
views.organ.push({name:'filaments',fresh:true,act:'w.organ.note(1);w.organ.note(4);w.organ.note(6)',settle:24,pos:[-2.2,1.6,10.6],look:[-6.6,6.2,6.8],fov:66},
  {name:'filaments-chord',fresh:true,act:'w.resonance.send()',settle:46,pos:[1.5,1.6,12.5],look:[-4,7,4],fov:70})
views.pyramids.push({name:'beams',fresh:true,act:'w.resonance.send()',settle:100},{name:'beams-wide',fresh:true,act:'w.resonance.send()',settle:100,pos:[0,1.2,18],look:[0,9,-20],fov:66})
views.cloud.push({name:'ribbons',fresh:true,pos:[.8,1.67,15],look:[-1.2,.4,3],fov:66},{name:'ribbons-long',fresh:true,pos:[0,1.67,21],look:[0,1.4,-10],fov:62})
