// SILVER CORD. Every word and every beat of Story Mode lives here.
// The design is docs/story-bible.md. Nothing in this file states the moral,
// names the place, or explains a room.
//
// Voice: residents write in lower case, under ten words, about ordinary
// things. The slate is a tape counter: the real local time and the room.

export const route=['mall','emerge','sanctum','arcade','lobby','suite','wardrobe','procession','curtain','organ','cathedral','ritual',
  'pool','gallery','valley','reservoir','citadel','bubbles','spores','desert','park','gorge','pyramids','forest','temple','canal','villa',
  'cloud','spires','masks','apex','terrace','disc','maze'] as const
export type RoomId=typeof route[number]

/** Something only a body can do here, or a gift of the place that the cord makes costly. */
export type Verb='rise'|'slow'|'wade'|'ride'|'pop'|'notes'|'veil'|'hold'
/** Two seconds of somewhere ordinary. */
export type Sound='hum'|'hall'|'mower'|'platform'|'lift'|'tick'|'hangers'|'radio'|'car'|'cough'|'rice'|'whistle'|'brushes'|'engine'
  |'sprinkler'|'bell'|'tap'|'screen'|'rope'|'zip'|'steps'|'match'|'tyres'|'kettle'|'cabin'|'indicator'|'phone'|'static'|'spoon'|'room'
/** 0 nothing, 1 yes (one pulse), 2 no (two pulses). */
export type Answer=0|1|2
export interface Ask{id:string,q:string,yes:string,no:string,none:string,
  /** How the answer is said back in the last passage (`saidBack`). */
  held:[yes:string,no:string]}
export interface Beat{
  room:RoomId,act:1|2|3|4|5,
  /** What a pulse gives back for a moment. null: nothing answers here. */
  leak:{sound:Sound,object:boolean}|null,
  /** Does one hood turn to a pulse in this room? Never in Act I: the cord is still too light to be felt. */
  turns:boolean,
  /** Said by the small one. It is the only one who ever says anything, and it looks up to say it. */
  line?:string,
  verb?:Verb,
  /** Said after the verb is done or the pulse is given. */
  after?:string,
  ask?:Ask,
  /** An earlier room returns as a second exposure, and one line is added. */
  recall?:{room:RoomId,then:string},
  /** Something in this room stops while the visitor watches: on their first pulse here, not before. (No room does
   * any more: a room's own water, spray and sound are the base game's and are never taken away. stops.ts is unused.) */
  stops?:boolean,
  /** The answer is taught, not explained: the small one asks something the visitor can check with their own eyes,
   * waits for one pulse, and dips its head. Never said back at the end. */
  teach?:string,
  /** And then no is shown, not explained: it asks something the visitor can see is not so. Two pulses are their no;
   * one, or none, and it answers it itself (two muted taps, its face turned away twice). Never said back, and not
   * one of the answers. */
  teachNo?:string,
  /** Act II's wonder rooms: nobody here grieves. A pulse bends the dream (a gold bloom, a hush) and brings nothing through. */
  wonder?:boolean,
  /** The place offers what the waking world holds back. Do the thing and the counter's hour stops; it jumps on when you leave it. */
  /** `line`: said looking up with them, or once they have sat a moment (pull.ts). */
  pull?:{verb:'look-up'|'sit',line?:string},
  /** A high place off the gold. Look straight down for two seconds and the floor thins onto the visitor's own room, far below. The chair is always empty. */
  overlook?:{stage:1|2|3,line?:string},
  /** Said when the tall one, here only, is given the one ghost it answers to. */
  tall?:string
}

/** A no, said back on the way home: plainly, in the visitor's own terms, never as "you said". One to a question.
 * DRAFTS: the recommended wording of analysis/qa/cord/r23/WALK-HOME-LINES.md, not approved by the owner and not
 * recorded. Until then each is read and not heard. The approved text goes here, and nowhere else; its take goes in
 * public/voice/small/, with the same text (curly apostrophe and all) as its key in manifest.json. */
export const plainNo:Record<string,string>={
  window:'there’s no window near you.',
  cold:'it’s not cold where you are.',
  sky:'you didn’t look at the sky today.',
  laugh:'you didn’t laugh out loud this week.',
  off:'you’re not putting anything off.',
  next:'there’s nobody in the next room.',
  hear:'nobody’s expecting to hear from you.',
  face:'there’s no face you’d miss.',
  eaten:'you haven’t eaten.'
}
/** Seconds a question stands before it is taken as left alone. In the Sea of Pyramids holding still is what is being
 * taught, so there it is short; a little longer for someone who has never given a pulse, who is only then shown how. */
export const stands=(id:string,pulsed:boolean)=>id==='next'?pulsed?18:25:75
const ask=(id:string,q:string,yes:string,no:string,none:string,held:string):Ask=>({id,q,yes,no,none,held:[held,plainNo[id]]})
const b=(room:RoomId,act:Beat['act'],leak:Beat['leak'],turns:boolean,extra:Partial<Beat>={}):Beat=>({room,act,leak,turns,...extra})
const L=(sound:Sound,object=false)=>({sound,object})

export const beats:Beat[]=[
  // I · Lightness. No words. Prints lead inward. The cord is found by turning round.
  b('mall',1,L('hum',true),false),
  b('emerge',1,L('hall',true),false),
  b('sanctum',1,L('mower',true),false,{verb:'rise',overlook:{stage:1}}),
  b('arcade',1,L('platform',true),false),
  b('lobby',1,L('lift',true),false),
  b('suite',1,L('tick',true),false,{verb:'slow'}),
  b('wardrobe',1,L('hangers',true),false),
  // II · The Leak. The small one is the first to face the visitor.
  b('procession',2,L('radio',true),true,{line:'you still have yours.',after:'again.',teach:'can you see the gold.',teachNo:'is it raining here.'}),
  b('curtain',2,L('car',true),true,{ask:ask('window','is there a window near you.','look out of it for me.','we have these. they don’t open.','look round.',
    'there is a window near you.')}),
  b('organ',2,L('cough',true),true,{verb:'notes',after:'close enough. i forgot the rest.'}),
  b('cathedral',2,L('rice',true),true,{recall:{room:'mall',then:'somebody mopped that floor every night.'}}),
  b('ritual',2,null,false,{verb:'rise'}),
  b('pool',2,L('whistle',true),true,{verb:'wade',ask:ask('cold','is it cold, where you are.','we only have the word.','warm. we have warm.','i forget which is worse.',
    'it is cold where you are.')}),
  b('gallery',2,L('brushes',true),true,{verb:'veil'}),
  // III · The Country.
  b('valley',3,L('engine',true),true,{overlook:{stage:2,line:'it looks smaller from here.'},ask:ask('sky','did you look at the sky today.','ours doesn’t move.','it was there the whole time.','it’s all right.',
    'you looked at the sky today.')}),
  b('reservoir',3,L('sprinkler'),true,{verb:'slow'}),
  // Vesper Falls keeps running. A bicycle and its bell come through on the first pulse here, and nothing rings back.
  b('citadel',3,L('bell',true),true,{after:'someone used to ring back.'}),
  b('bubbles',3,null,false,{verb:'pop',wonder:true}),
  b('spores',3,null,false,{verb:'rise',wonder:true,after:'you don’t weigh anything here.'}),
  b('desert',3,null,false),
  b('park',3,L('engine'),true,{verb:'ride',ask:ask('laugh','did you laugh out loud this week.','i forgot how loud that is.','we kept this one right. it doesn’t help.','you’d remember.',
    'you laughed out loud this week.')}),
  b('gorge',3,L('rope',true),true,{ask:ask('off','are you putting something off.','it’s still there.','i came up here to put something off.','it’s still there.',
    'you are putting something off.')}),
  b('pyramids',3,L('zip',true),true,{verb:'hold',ask:ask('next','is anyone in the next room.','listen. you can hear them.','it’s quiet there too, then.','listen.',
    'someone is in the next room.')}),
  b('forest',3,L('steps',true),true),
  b('temple',3,L('match',true),true,{verb:'rise',recall:{room:'ritual',then:'it doesn’t take them.'}}),
  // IV · The City. Built by those who remember least.
  b('canal',4,L('tyres',true),true,{verb:'wade'}),
  b('villa',4,L('kettle',true),true,{ask:ask('hear','does someone expect to hear from you.','they’re still expecting.','i used to wait for the phone.','somebody does.',
    'someone expects to hear from you.'),recall:{room:'wardrobe',then:'it is all one robe. you grow into it.'}}),
  b('cloud',4,L('cabin',true),false,{pull:{verb:'look-up',line:'nobody’s waiting up here.'}}),
  b('spires',4,L('indicator',true),true,{verb:'ride',overlook:{stage:3}}),
  b('masks',4,L('phone',true),true,{ask:ask('face','is there a face you would miss.','look at it while you can see it.','i can’t remember mine.','we can’t see ours.',
    'there is a face you would miss.')}),
  b('apex',4,L('static'),false,{tall:'it left the lamp on.'}),
  b('terrace',4,L('spoon',true),true,{verb:'wade',pull:{verb:'sit',line:'it can stay this hour.'},ask:ask('eaten','have you eaten.','we still set the table anyway.','there’s a table laid here. nobody sits.','you should.',
    'you have eaten.'),recall:{room:'procession',then:'it wasn’t asking for the light. it wanted the kitchen.'}}),
  // The room below, and the passage.
  b('disc',5,L('room',true),true,{verb:'rise',line:'who’s down there.'}),
  b('maze',5,null,false)
]
export const beatOf=Object.fromEntries(beats.map(x=>[x.room,x])) as Record<RoomId,Beat>
export const asks=beats.flatMap(x=>x.ask?[x.ask]:[])
/** Which yeses are worth the most on the way home, first to last: people, then the day they have had, then the place
 * they are in. (Everything before the window and the cold is of Acts III and IV.) */
const weighs=['face','hear','next','eaten','laugh','sky','off','window','cold']
/** And which no is said, where there are several: the first of these. Lightest first, because it is said alone, to
 * somebody who has just chosen to go home. (The order recommended with the drafts above; the owner's to confirm.) */
const spares=['sky','eaten','window','cold','next','off','laugh','face','hear']
/** What is said back on the way home, in the order it was asked: two yeses at the most and one no at the most. A
 * question left alone is never said back, and neither is a line with no words. */
export function saidBack(answers:Record<string,Answer>):{id:string,room:RoomId,text:string}[]{
  const kept=[...weighs.filter(id=>answers[id]===1).slice(0,2),...spares.filter(id=>answers[id]===2).slice(0,1)]
  return beats.flatMap(({ask:q,room})=>{
    const text=q&&kept.includes(q.id)?q.held[answers[q.id]-1]:''
    return q&&text?[{id:q.id,room,text}]:[]
  })
}

export const word={
  /** After the visitor types one name at the World Disc. */
  kept:'keep it.',
  /** After they leave it empty. */
  empty:'you’d know it if you saw it.'
}
export const passage={
  /** {span} is how long the visitor has really been away, e.g. "1 h 37 min". */
  gone:'you have been gone {span}.',
  wake:'get up.',
  /** At the gold arch the small one stops and can come no further. It says the name the visitor gave, or this. */
  threshold:'wait.',
  /** If the visitor goes on through: the small one reaches for the cord they let go of. It goes dark in its hands anyway. */
  hold:'let me hold it once.'
}
/** The title line under the name, by what the ticket has done. */
export const titles={
  fresh:'a night away',
  returned:'you came back',
  stayed:''
}
export const mode={name:'Silver Cord',fresh:'Silver Cord · a night away',label:'Story Mode',again:'Continue'}
