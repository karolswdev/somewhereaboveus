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
  arcade:[main],
  lobby:[main],
  suite:[main],
  wardrobe:[main],
  procession:[main],
  curtain:[main],
  organ:[main],
  cathedral:[main],
  ritual:[main],
  pool:[main],
  gallery:[main],
  valley:[main],
  reservoir:[main],
  citadel:[main],
  bubbles:[main],
  spores:[main],
  desert:[main],
  park:[main],
  gorge:[main],
  pyramids:[main],
  forest:[main],
  temple:[main],
  canal:[main],
  villa:[main],
  cloud:[main],
  emerge:[main],
  spires:[main],
  apex:[main],
}
