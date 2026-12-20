import {book} from './book'

// The left channel predates the empty take. The woman is recording
// instructions for the next projectionist, with a child beside her.
export const listeners=['mall','suite','pool','bubbles','villa','apex']
export const addresses=listeners.map(id=>book.findIndex(b=>b.room===id))
export const otherEar=[
  'Sound test. I’m Ada Vale. Would you say your name for the level? Oh. You can write it down if you like.',
  'Hold the pencil nearer the point. You’ve gone right through the paper. Here. Try the back of my ticket.',
  'No, darling. The water won’t come through the screen. See? My hand’s quite dry.',
  'I put a chair by the projector for you. Every time I look round you’ve pulled it a little closer to the picture.',
  'Seventeen frames missing. I’ve looked on the floor, in the gate, everywhere. Have you got them in your pocket?',
  'There you are. Give me your hand. One foot over the little strip of brass. Now the other. Don’t look down.'
]
export const splice='I found the missing frames. Sixteen of an empty chair. On the last one, two small hands holding the edges of the screen apart for me.'
