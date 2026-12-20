import {zones} from '../world'

// LAST CALL. The whole text of Story Mode lives here.
//
// A recordist was hired for one minute of an empty mall. Every take is
// spoiled by one pair of shoes. Three rules hold from the first card to the
// last, and nothing in this file may break them:
//   1. The tape hears only the walker. The hooded ones make no sound.
//   2. The tape hears the walker early. What a card says, the walker then does.
//   3. The place keeps whatever is quiet. Listening is how she went quiet.

export type Act='still'|'hold'|'rise'|'slow'|'wade'|'knock'|'pop'|'ride'|'notes'|'veil'
export type Reply={one:string[],two:string[],none:string[]}
export type Take={
  n:number,room:string,lines:string[],
  /** What the tape heard next. The card is finished once the walker does it. */
  act?:Act,after?:string[],
  /** A question answered with one knock, two, or none. */
  ask?:Reply,
  /** The tape runs back to an earlier take, and one of its lines means something else now. */
  recall?:{n:number,line:number,then:string[],
    /** A different ending to the recall when the question it returns to went unanswered. */
    silent?:string[]},
  /** A line that depends on what the walker knocked, takes earlier. [question, one, two, none] */
  echo?:[number,string,string,string]
}

const t=(n:number,room:string,lines:string[],extra:Partial<Take>={}):Take=>({n,room,lines,...extra})

// One kept card for each room, in the order the rooms are walked.
export const main:Take[]=[
  t(1,'mall',[
    'Room tone. Skymall, after closing. Sixty seconds of nobody.',
    'Footsteps at eleven seconds. I checked both floors. There is nobody.',
    'They went through the low arch between the escalators. This afternoon that was a wall.'
  ]),
  t(3,'emerge',[
    'The steps again, before I had the stand down.',
    'The room is full of people in robes. I held the microphone a hand from one. Nothing. Not cloth, not breath.',
    'Only the steps are on the tape, and the steps are not theirs.'
  ]),
  t(4,'sanctum',[
    'The steps come in, cross to the microphone, and stop.',
    'Then they lift. I have no better word. The sound goes up into the beams and stays there.'
  ],{act:'rise',after:['There. That is what is on the tape. I recorded it an hour ago.']}),
  t(6,'arcade',[
    'I have stopped pretending this is a fault in the machine.',
    'If you can hear me writing this, knock. Once.'
  ],{ask:{
    one:['One knock, on a take I made before I asked.','So you answer early. All right. We can work with early.'],
    two:['Two knocks. I asked for one.','Either you can’t count or you have a sense of humour. I’m choosing the second.'],
    none:['Nothing. Only the steps, going on.','You’re allowed not to answer. I would still rather know.']
  }}),
  t(8,'lobby',[
    'A round room, a pool, a staircase. The moon is indoors.',
    'I clapped, to find the echo. There is no clap on the tape. I played it back four times.',
    'You are on it, though. Walking round the water to where I am standing.'
  ]),
  t(10,'suite',[
    'I slowed the reels to half speed, to hear what your steps are made of.',
    'Everything dropped an octave. The hum, the hiss. Not you. You slowed down first, as if you had seen me reach for the switch.'
  ],{act:'slow',after:['Yes. Like that. You do it before I do.']}),
  t(12,'wardrobe',[
    'Racks of robes, every colour, nobody minding them.',
    'One is my size. It has been taken down and laid over the end of the rail, the way you put a coat out for a guest.',
    'I left it where it was.'
  ]),
  t(14,'procession',[
    'A small one has followed me from the last room. It took my headphones off the case and put them on.',
    'It is the only one of them that hears. When your steps come it nods, once for each.',
    'I have let it keep them. I know what is on the tape by now.'
  ]),
  t(16,'curtain',[
    'I should have gone home at take five. One question about that.',
    'Is there still a way out behind you? Once for yes. Twice for no.'
  ],{ask:{
    one:['Yes. Good.','Then I am choosing this, and that is different from being lost.'],
    two:['No.','Then we are both only going forward. That is simpler, at least.'],
    none:['You don’t know either.','That is the first thing we have had in common.']
  }}),
  t(18,'organ',[
    'An organ, and nobody at it. On the tape someone plays three notes.',
    'I can’t play. I wrote them down anyway.'
  ],{act:'notes',after:['{notes}. Those three, in that order.','I wrote that line before you touched a key.']}),
  t(20,'cathedral',[
    'My watch stopped at 1:40. The reels are my clock now. A reel is twenty-two minutes and I have changed it nine times.',
    'I can’t hear my own shoes. I thought it was the carpet.',
    'It isn’t the carpet.'
  ],{recall:{n:3,line:1,then:['I held a microphone to one of them, the first hour, and wrote down what I didn’t hear.','I should have held it to myself.']}}),
  t(22,'ritual',[
    'They stand in a ring here with their heads down. I walked into the middle. Not one looked up.',
    'Your steps cross the ring and go up over them. For that, they look up.'
  ],{act:'rise',after:['Every hood, all at once.','They can’t hear you. I think they feel it when something is loud.']}),
  t(24,'pool',[
    'Water. I was hired for an empty mall and I am standing at a swimming pool at three in the morning.',
    'The tape says you walk straight into it.'
  ],{act:'wade',after:['Wet steps.','First time tonight I have laughed. The laugh isn’t on the tape either.']}),
  t(26,'gallery',[
    'There is a curtain of falling water on the right, and a space behind it.',
    'Your steps go through. Behind the water the tape goes soft, like a hand over the microphone.'
  ],{act:'veil',after:['I followed you in. I couldn’t hear the water from inside it.','I am not sure the water is what changed.']}),
  t(28,'valley',[
    'Outside. There is an outside in here, with a sky.',
    'I shouted. Properly, from the chest. The small one didn’t turn.',
    'Can you hear me at all? Not the writing. Me. Once for yes, twice for no.'
  ],{ask:{
    one:['You can.','Then I am not gone, only quiet. I’ll hold on to that.'],
    two:['No. Only the cards.','Then I will write more carefully.'],
    none:['No answer.','I shouldn’t have asked, on a night like this.']
  }}),
  t(30,'reservoir',[
    'Three waterfalls and my needles don’t move. The loudest room yet, and the tape hears a cupboard.',
    'Then everything slows. The water hangs. In the gap there are your steps, clear as a clock.'
  ],{act:'slow',after:['That is the only way I can find you now.','I have to wait for the world to hold its breath.']}),
  t(32,'citadel',[
    'I have started walking where you will walk, to see if I can make a sound in your place.',
    'I stood in the pool to my knees. Nothing. Then the tape: you, in the same water, an hour from now.'
  ],{act:'wade',after:['The same place. Just not the same time.','That is nearly company.']}),
  t(34,'bubbles',[
    'Soap bubbles the size of rooms. I put the microphone inside one. Silence. A real one, eleven seconds. I nearly had my minute.',
    'Then one bursts, on the tape. That was you.'
  ],{act:'pop',after:['I’m not angry.','It was the best sound all night.']}),
  t(36,'spores',[
    'I haven’t eaten since the car park and I am not hungry. I haven’t sat down and I am not tired.',
    'I think the place is keeping me, the way it keeps them. It keeps whatever is quiet.',
    'You go up into the mist here. Of course you do. You are the loud one. It can’t hold you.'
  ],{act:'rise',after:['Go on. I’ll watch the needles.']}),
  t(38,'desert',[
    'Sand. Your steps should be soft here, and they are the loudest thing I own.',
    'Something has changed. The tape used to give me your steps before you took them. Tonight it only has them after.',
    'So I have gone on ahead instead. I don’t make a sound, but it turns out I still leave a mark.'
  ]),
  t(40,'park',[
    'A fairground. The ride is running with nobody on it.',
    'I clipped the microphone to the front car and sent it round empty. It came back with you on it. I can hear you breathe on the drop.'
  ],{act:'ride',after:['That is the first breath of yours I have.','I’ve listened to it more than I should.']}),
  t(42,'gorge',[
    'The small one walks in front of me now. It knows where you will be before the tape does.',
    'A question that isn’t about the job.',
    'Are you alone out there? Once for yes. Twice for no.'
  ],{ask:{
    one:['Alone.','Then that is two of us, an hour apart.'],
    two:['Not alone. Good.','Don’t tell them about this. They wouldn’t hear it anyway.'],
    none:['You don’t have to say.']
  }}),
  t(44,'pyramids',[
    'I know how to get the minute now. It was never the building.',
    'The only sound in this place is you. If you stand still for sixty seconds, the tape is clean.',
    'Try it here. Not the whole minute. Just stop, and see what the room does.'
  ],{act:'hold',after:['Eight seconds of nothing. The needles lay down flat.','I had forgotten what that looks like.']}),
  t(45,'forest',[
    'I should tell you what a clean take costs.',
    'It keeps whatever is quiet. I went quiet by listening. A minute of you standing still is a minute of you being quiet.',
    'I don’t know how much a minute is, to this place.'
  ]),
  t(47,'temple',[
    'I tried to leave. I walked back the way I came. The arches open when they hear someone coming, and they don’t hear me.',
    'They open for you. I have been getting through behind your steps all night, like someone slipping through a door after a stranger.'
  ],{echo:[16,'You told me there was still a way out behind you. There was. For you.','You told me there was no way back. I went and looked anyway.','Neither of us knew if there was a way back. Now one of us does.'],act:'rise',after:['Up again. I’ll wait by the door.'],recall:{n:1,line:2,then:['It was a wall. Then it heard you coming, an hour early, and opened.','You made the door I walked through.']}}),
  t(49,'canal',[
    'Houses, lit, on both banks. I looked in every window. Tables laid. Nobody.',
    'There is a film I was hired for. I can’t remember the director’s name. I can remember every one of your steps.'
  ],{act:'wade',after:['In the water again.','You never go round.']}),
  t(51,'villa',[
    'The robe from the rack is here. The same one, over the back of a chair.',
    'It is cold, and I am tired of being the only one dressed for a job.',
    'Should I put it on? Once for yes. Twice for no.'
  ],{ask:{
    one:['It is warm. It weighs nothing.','The small one took hold of my sleeve.'],
    two:['Then I’ll carry it.','Somebody should stay dressed for the job.'],
    none:['I’ll decide at the end, then.']
  },recall:{n:12,line:1,then:['Nobody in here has a hand free to lay out a coat.','Nobody but me.']}}),
  t(53,'cloud',[
    'A city, and a sun that warms nothing. From here I can see most of the places we have been.',
    'I counted my cards. Fifty-odd takes, every one spoiled by the same pair of shoes.',
    'I have never known anyone this well.'
  ],{echo:[42,'Alone, you said. Not tonight.','Whoever is with you gets the rest of you. I get the feet.','You never said if you were alone. From up here it doesn’t look like it.']}),
  t(55,'spires',[
    'There is a slide off the edge of this terrace that drops forty storeys. I am not going down it.',
    'You do. Eighteen seconds. Not a sound the whole way, and at the bottom you laugh.'
  ],{act:'ride',after:['I took the lift.']}),
  t(56,'masks',[
    'Five masks in a fountain. They sing if something loud asks them to. They are singing on the tape.',
    'Before the end I need to know one thing.',
    'If I ask you for the minute, will you give it? Once for yes. Twice for no.'
  ],{ask:{
    one:['Yes.','Then I’ll set up properly. Last reel.'],
    two:['No. That’s fair.','I’ll ask anyway, when we get there. People change their minds in doorways.'],
    none:['You’ll tell me when we get there.']
  }}),
  t(57,'apex',[
    'Last reel. Twenty-two minutes of tape, and then the job is over whether I have it or not.',
    'I have written the label already. LAST CALL. ROOM TONE. SKYMALL. TAKE 60.',
    'I left the last word blank.'
  ],{echo:[51,'I am writing this with the sleeve pushed back.','The robe is still over my arm. I keep not putting it down.','The robe is over my arm. You never did say.']}),
  t(58,'terrace',[
    'I can’t hear the reels any more, or the small one. I watch the needles and read you off them like print.',
    'If I am gone from my own tape before the end: the machine is at Lost and Found, under the right-hand gallery.',
    'It will be running. It always is.'
  ],{echo:[28,'You said you could hear me. I have talked out loud ever since. It helps.','Only the cards reach you. So here is another card.','I still don’t know if you hear anything but pencil.'],act:'wade',after:['There you are.'],recall:{n:14,line:1,then:['It was never nodding at you.','It was counting.']}}),
  t(59,'disc',[
    'The whole place from above. Thirty-four rooms on a plate. It is a small world, for the time it took.',
    'This is the last spoiled take. Go up once more, so that I have the sound of it.'
  ],{act:'rise',after:['Thank you.','Go through the trees. I’ll be at the desk.']}),
  t(0,'maze',[
    'No take here. I am saving what is left of the reel.',
    'The arch at the far end is the mall. The way out of this was always the way back in.',
    'Stand at the desk. When the reels turn, give me the minute or don’t. I’ll hear which.'
  ],{recall:{n:6,line:1,then:['You answered before I asked. Every time.','I have been talking to you all night and calling it a log.'],silent:['You didn’t knock. I kept writing to you for fifty takes anyway.','I have been talking to you all night and calling it a log.']}})
]

// Cards she never clipped to the stand. Nothing leads to them.
export const loose:Take[]=[
  t(2,'mall',['The machine was already here when I arrived. At Lost and Found, threaded, a ticket on the handle.','I assumed production sent it ahead. Nobody at production remembers sending it.']),
  t(5,'sanctum',['There are cards on the floor in some rooms that are not mine. Same size, same pencil.','Blank, all of them, except for a take number.']),
  t(7,'arcade',['I was hired because I am good at silence. “She can hear a fridge two floors down.”','It isn’t a gift. It is only never being off.']),
  t(9,'lobby',['The quiet ones don’t all stand the same way. One stands the way a boom operator stands.','Weight on the back foot, arms up, holding nothing.']),
  t(11,'suite',['At half speed the hiss has a shape in it. A long way down, someone taps a pencil twice.','That is how I start every take. This one is older than tonight.']),
  t(13,'wardrobe',['I counted the empty hooks. Thirty-three.','I didn’t count the one mine came from.']),
  t(15,'procession',['The small one’s hem has been let down twice. Someone has been letting it out as it grows.','Nothing else in here changes.']),
  t(17,'curtain',['I do know why I didn’t go home at take five.','Nobody has ever been on my tapes before. I have recorded forty empty rooms, and I live in one.']),
  t(19,'organ',['The three notes. I hummed them all the way to the next room.','Without making a sound.']),
  t(21,'cathedral',['One of the quiet ones had a watch on, under the sleeve.','Stopped at 1:40.']),
  t(23,'ritual',['They are not praying, in the ring. I stood among them long enough to know the posture.','They are listening for a cue.']),
  t(25,'pool',['If someone finds these: I wasn’t unhappy. I want that on record.','I was a person who liked her work, and it took her somewhere.']),
  t(27,'gallery',['Behind the water there is a microphone stand, folded, rusted through.','Same make as mine. Mine is two years old.']),
  t(29,'valley',['The small one can whistle. I saw the hood move and the shoulders go. Nothing on the tape.','It looked to see if I had heard. I nodded. I have rarely lied so easily.']),
  t(31,'reservoir',['I have been trying to remember my own footsteps. Left heel heavier, the physio said.','I couldn’t pick them out of a line-up.']),
  t(33,'citadel',['You favour your left heel.']),
  t(35,'bubbles',['Eleven seconds of true silence inside the bubble, and I hated it. I wanted the steps back.','That is when the job ended and something else began.']),
  t(37,'spores',['The ticket on the handle says CLAIM, and a number. Under it, in pencil: leave it running.','I have been obeying a stranger’s handwriting all night.']),
  t(39,'desert',['My footprints in the sand are bare. I don’t remember taking my shoes off.','I think it is kinder to the tape.']),
  t(41,'park',['The attendant’s booth has a robe on the door and a flask, still warm.','Some of them haven’t been quiet long.']),
  t(43,'gorge',['I asked the small one, in writing, how long it has been here. It took the pencil and drew the two reels.','Then it drew them again, smaller, inside the first. And again.']),
  t(46,'forest',['If you give me the minute and it keeps you, I will do for you what someone did for me.','I will leave the machine running, with a ticket on the handle.']),
  t(48,'temple',['The stranger’s handwriting on the ticket. I held it beside my cards under a lamp.','The sevens are crossed the same way. The R leans the same way.']),
  t(50,'canal',['One of the lit houses has a tape recorder on the kitchen table, reels turning.','I didn’t go in. I know what it is recording.']),
  t(52,'villa',['I have started a take log for you. Take one: footsteps at eleven seconds.','I want you to have something in my writing that isn’t about me.']),
  t(54,'cloud',['Take 60 is the only one I haven’t made. Everything else on this reel was on it when I found it.','I have been logging a tape I didn’t record.'])
]

// Take 60 is played, not read. These are the only words around it.
export const minute={
  slate:['Room tone. Skymall, after closing.','Whenever you are ready, stop.'],
  // What the walker promised at the fountain, said back to them. [one, two, none]
  promise:['You said yes.','You said no. I am asking anyway.','You said you would tell me here.'],
  kept:['','You changed your mind in a doorway.',''],
  broken:['You said yes. I think I am glad you lied.','',''],
  clean:['Clean. Sixty seconds. Nobody.','I can hear my shoes.','It’s yours now. Leave it running.'],
  spoiled:['Footsteps at {s} seconds.','Take sixty. Spoiled, like all the others.','Good. I would have missed them.'],
  // The head of the reel, for a walker who has found every card.
  leader:['Leader tape. Before take one, where nothing should be.','A pencil, tapped twice. Then one clean minute. No steps. No hiss. Nobody.','Someone had already recorded it. The job was finished before I was hired, before you came in.','The rest of us were only ever asked to come and listen.']
}

// After take 60 the walker can tell which of the hooded ones used to listen.
// One in each room. Stand beside it and keep still. Each was holding a tape.
export const quiet:Record<string,string>={
  mall:'Night cleaner. Switched the polisher off to hear what the floor sounded like without it.',
  emerge:'Usher. Counted the house every evening. One evening the count came out one short, and it was him.',
  sanctum:'Surveyor. Came to measure the beams and stayed to hear them settle.',
  arcade:'Glazier. Could tell the colour of a pane by tapping it.',
  lobby:'Boom operator. Still holding the pole. Arms don’t tire here.',
  suite:'Night nurse on her break. Sat down in the sun for one minute.',
  wardrobe:'Dresser. Forty years of other people’s quick changes. Knows every robe by its rustle, and none of them rustle.',
  procession:'Verger. Walked this aisle ahead of every procession. Waiting for the next one to form up behind.',
  curtain:'Prompter. Sat under the stage with the script open. The line never came.',
  organ:'Tuner. Came for one flat pipe and listened to it until it was right.',
  cathedral:'Bell ringer. Watch stopped at 1:40. He was only ever waiting for the hour.',
  ritual:'Chorister. Held a rest in the music, the longest in the piece. Still counting it.',
  pool:'Lifeguard. Listening for the one splash that sounds wrong.',
  gallery:'Plumber. Followed a drip to here.',
  valley:'Shepherd. Lost the bells of the flock on this slope and stopped to find them.',
  reservoir:'Lock keeper. Could hear the level rise an inch.',
  citadel:'Sentry. Told to report anything he heard.',
  bubbles:'A child’s mother. Heard a bubble burst and came to look.',
  spores:'Beekeeper. Came for the hum.',
  desert:'Radio operator. Sat a whole night on an empty frequency once and never said why.',
  park:'Ride attendant. The flask is still warm. Listens for the bolt that works loose.',
  gorge:'Climber. Shouted across for the echo and it didn’t come back.',
  pyramids:'Night watchman. Four nights a week for thirty years, with the radio off.',
  forest:'Lamplighter. Stood under the last lamp to hear it catch.',
  temple:'Novice. Took a vow of silence for a week.',
  canal:'Ferryman. Waiting to be hailed from the other bank.',
  villa:'Housesitter. Told to listen for the phone.',
  cloud:'Air traffic controller. One night nothing called in.',
  spires:'Lift operator. Listens to the cable. Never once took the slide.',
  masks:'Singing teacher. Waiting for the fifth mask to come in on pitch.',
  apex:'Astronomer. Had the dish pointed at nothing, and was pleased with the result.',
  terrace:'Gardener. Says you can hear the tiles cool after sundown.',
  disc:'Cartographer. Drew thirty-four rooms on a plate and couldn’t find the edge.',
  maze:'Recordist. An older model of the machine. Two taps of a pencil before every take.'
}

/** A card as this walker reads it: with whatever their knocks changed. */
export function linesOf(take:Take,answers:Record<string,number>){
  if(!take.echo)return take.lines
  const [q,one,two,none]=take.echo,a=answers[q]
  return [...take.lines,a===1?one:a===2?two:none]
}
export const slot=(a:number|undefined)=>a===1?0:a===2?1:2

export const route=main.map(m=>m.room)
export const total=59
export const title=(id:string)=>zones.find(z=>z.id===id)!.title.split(' & ')[0]
export const byNumber=new Map<number,Take>([...main,...loose].filter(x=>x.n>0).map(x=>[x.n,x]))
if(import.meta.env.DEV){
  console.assert(route.join()===zones.map(z=>z.id).join(),'The route must follow the Atlas')
  console.assert(byNumber.size===total,'Takes 1 to 59, each once')
}
