// What a pulse gives back, as a thing: one plain object for every beat the
// script marks `leak.object`. The builders are split across files only to
// keep each short; the later ones share the kit in kit.ts.
import type * as T from 'three'
import type {World} from '../../world'
import {beatOf,type RoomId} from '../script'
import {one} from './one'
import {two} from './two'
import {three} from './three'
import {four} from './four'
import {five} from './five'
import {six} from './six'
import {seven} from './seven'
import {photograph,fetchAhead} from './real'

const builders:Partial<Record<RoomId,(w:World)=>T.Group>>={...one,...two,...three,...four,...five,...six,...seven}

/** The room's ordinary object, built for this visit and not yet in the scene.
 * Undefined where the script gives the room no object. Add it under `w.scene`
 * (or hand it to `Strip.reveal`) so the room's own dispose frees it.
 * It stands at once as built from primitives; its photograph (real.ts) is
 * fetched for this room alone and takes their place when it comes:
 * `userData.ready` resolves true then, and whatever was told about its
 * meshes (Strip.reveal) must be told again. */
export function leakObject(room:RoomId,w:World):T.Group|undefined{
  const group=beatOf[room].leak?.object?builders[room]?.(w):undefined
  if(group)group.userData.ready=photograph(room,w,group)
  return group
}

/** The next room's photograph is asked for before the room is: only where that room has an object. */
export function ahead(room:RoomId|undefined){
  if(room&&beatOf[room]?.leak?.object&&builders[room])fetchAhead(room)
}
