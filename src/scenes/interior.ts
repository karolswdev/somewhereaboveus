import type { World } from '../world'
import { mall, arcade } from './interiorMall'
import { lobby, suite, wardrobe } from './interiorPrivate'
import { procession, curtain, organ, cathedral } from './interiorCeremony'

const halls: Record<string, (w:World)=>void> = {
  mall, arcade, lobby, suite, wardrobe, procession, curtain, organ, cathedral
}

export function interior(w:World){
  halls[w.id](w)
}
