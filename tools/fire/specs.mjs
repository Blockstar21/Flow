// Each fighter's outfit on the shared realistic body (see cloth.mjs for what each field does). Fire's is the default.
export const SPECS = {
  fire: {},
  // Water: a long-sleeved sea-blue tunic, a pale pearl breastplate, shell-domed shoulders, a flowing blue cape and hair tied in a knot
  water: { shape: { male: 1, muscle: .5, thin: .3, raceB: .55, raceC: .2 }, height: 1.78, sleeve: 1.95, head: 'hair', bun: true, horns: false, crest: false, cowl: false, pauldron: 1.0, skirt: .6, cape: { w: .3, y: .5 }, bracer: true },
  // Earth: a heavy green tunic to the elbow, big rough stone shoulders and breastplate, a full beard and close-cropped hair
  earth: { shape: { male: 1, muscle: .85, heavy: .35, old_m: .3, raceA: .6 }, height: 1.83, sleeve: 1.12, head: 'hair', hairLift: -.004, beard: true, horns: false, crest: false, cowl: false, pauldron: 1.5, skirt: .66, sash: false },
  // Air: a light orange tunic with long sleeves, a white hood drawn up and a long white cape; no breastplate or shoulder steel
  air: { shape: { male: 1, muscle: .35, thin: .35, teen_m: .2, raceC: .7 }, height: 1.76, sleeve: 1.95, head: 'hood', horns: false, crest: false, cowl: false, chest: false, faulds: false, pauldron: .82, skirt: .5, cape: { w: .34, y: .3 }, bracer: true },
};
