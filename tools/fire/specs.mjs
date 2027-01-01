// Each fighter's outfit on the shared realistic body (see cloth.mjs for what each field does). Fire's is the default.
export const SPECS = {
  fire: {},
  // Water: a long-sleeved sea-blue tunic, a pale pearl breastplate, shell-domed shoulders, a flowing blue cape and hair tied in a knot
  water: { shape: { male: 1, muscle: .55, thin: .35, teen_m: .25, raceB: .85 }, height: 1.77, sleeve: 1.95, head: 'helm', crest: true, crestH: .45, fins: true, horns: false, cowl: false, pauldron: 1.05, shell: true, skirt: .6, pleat: 1, skirtTrim: true, tabard: { y: .5, w: .08, mat: 'accent' }, cape: { w: .3, y: .5, fold: .022, edge: true }, bracer: true },
  // Earth: a heavy green tunic to the elbow, big rough stone shoulders and breastplate, a full beard and close-cropped hair
  earth: { shape: { male: 1, muscle: .9, heavy: .45, old_m: .6, raceA: .9 }, height: 1.83, sleeve: 1.12, head: 'hair', hairLift: -.004, beard: true, horns: false, crest: false, cowl: false, pauldron: 1.5, skirt: .66, pleat: .6, sash: false, strap: true, skirtTrim: true, tabard: { y: .58, w: .09, mat: 'sash', trim: true } },
  // Air: a light orange tunic with long sleeves, a white hood drawn up and a long white cape; no breastplate or shoulder steel
  air: { shape: { male: 1, muscle: .35, thin: .5, teen_m: .45, raceC: .9 }, height: 1.76, sleeve: 1.95, head: 'hood', horns: false, crest: false, cowl: false, chest: false, faulds: false, pauldron: .82, skirt: .52, pleat: 1.2, skirtTrim: true, strap: true, cape: { w: .26, y: .55, fold: .032, edge: true }, bracer: true },
  // Lightning: an old storm god: white hair and beard, gold breastplate and big gold shoulders, blue tunic, a white cape
  zeus: { shape: { male: 1, muscle: .75, heavy: .2, old_m: .55, raceC: .6 }, height: 1.84, sleeve: 1.12, head: 'hair', hairLow: .03, hairLift: .004, beard: true, horns: false, crest: false, cowl: false, pauldron: 1.3, skirt: .6, pleat: 1, skirtTrim: true, tabard: { y: .52, w: .085, mat: 'sash', trim: true }, cape: { w: .34, y: .45, fold: .025, edge: true } },
  // Sea: a broad sea king: dark beard, a bronze trident crown, sea-green scale plate, teal cape
  poseidon: { shape: { male: 1, muscle: .9, heavy: .3, old_m: .25, raceA: .3, raceB: .2 }, height: 1.86, sleeve: 1.12, head: 'hair', beard: true, crown: { points: 5, tall: .07 }, horns: false, crest: false, cowl: false, pauldron: 1.2, shell: true, skirt: .58, pleat: .7, skirtTrim: true, strap: true, tabard: { y: .5, w: .08, mat: 'accent' }, cape: { w: .36, y: .4, fold: .025, edge: true } },
  // Metal: a knight in polished steel: a crested steel helm without horns, full plate shoulders and chest, steel sleeves of mail-dark cloth, no cape
  metal: { shape: { male: 1, muscle: .8, thin: .1, raceC: .5, raceB: .2 }, height: 1.82, sleeve: 1.95, head: 'helm', crest: true, horns: false, cowl: true, pauldron: 1.35, skirt: .62, pleat: .5, skirtTrim: true, bracer: true },
};
