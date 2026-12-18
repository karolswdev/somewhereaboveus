// Channel balance, key compensation and toe offset. Calibrated against
// analysis/qa/two/levels.json, preserving local contrast away from the entry shot.
const reference:Record<string,[number,number,number,number,number]>={
  spires:[1.07,1.02,1.16,1.04,-.011],
  masks:[1.05,1.03,1.12,1.02,-.008],
  apex:[1.06,1.01,1.11,1.01,-.008],
  emerge:[1.07,1.02,1.14,1.01,-.011],
  sanctum:[.99,1.05,1.21,.97,-.017],
  mall:[1.02,1.11,1.14,1,0],
  arcade:[1,.99,.96,1.18,-.011],
  lobby:[1,.98,.89,1.15,-.005],
  suite:[1.04,1.1,1.05,.93,.005],
  wardrobe:[1.1,1.08,1.03,1.02,-.008],
  procession:[1,1,.98,1.11,-.012],
  curtain:[1.05,1.08,1.11,1.12,-.009],
  organ:[1.06,1.1,.98,1.065,-.01],
  cathedral:[.96,1.08,1.3,.96,0],
  ritual:[.94,1.21,.96,1.07,-.01],
  pool:[1,1.01,1.05,1,0],
  gallery:[.88,.92,.79,1.08,-.006],
  valley:[1.05,1.14,1.15,.975,-.005],
  reservoir:[.95,.99,.92,1,-.005],
  citadel:[1.01,1.02,.92,1.04,-.01],
  bubbles:[.98,.96,1,.94,.02],
  spores:[1.0,1.18,.99,.86,.018],
  desert:[.92,1.07,1.19,.99,-.005],
  park:[.95,1.12,1.26,1.02,-.01],
  gorge:[.93,1.17,1.02,1.01,-.008],
  pyramids:[1.01,1.15,.96,.93,-.016],
  forest:[1.16,1.19,1.14,.96,-.012],
  temple:[.89,.94,1.15,1.08,-.015],
  canal:[1.02,1.08,1.1,1.025,-.016],
  villa:[1.03,1.08,1.2,.98,-.01],
  terrace:[1.03,1.02,1.08,.99,-.007],
  disc:[1.02,1.04,1.12,1,-.024],
  maze:[1.08,1.02,1.09,1,-.013],
  cloud:[1.04,1.13,1.13,.86,.007]
}

// Shift the key before optical scattering. Never exponentiate the composite.
export const grade=Object.fromEntries(Object.entries(reference).map(([name,[r,g,b,power,toe]])=>
  [name,[r,g,b,Math.exp((1-power)*1.8)*.83,toe*.6]]))
