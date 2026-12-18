import type {World} from '../world'
import {valley,reservoir,citadel} from './exteriorFalls'
import {forest,temple,villa,canal} from './exteriorGrove'
import {gorge,desert,park} from './exteriorPark'
import {bubbles,spores,cloud,pyramids} from './exteriorMist'
import {terrace} from './terrace'
import {disc} from './disc'
import {maze} from './maze'
const regions:Record<string,(w:World)=>void>={valley,reservoir,citadel,forest,temple,villa,canal,gorge,desert,park,bubbles,spores,cloud,pyramids,terrace,disc,maze}
export function exterior(w:World){regions[w.id](w)}
