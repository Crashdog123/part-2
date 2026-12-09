// Weapons, defences and combat rules for the walkers. Edit freely.
//
// How combat works (real time):
//  - Ward shield: a pool in front of the armour. While it is up, every hit lands on the
//    shield instead of the hull, however big. Once it collapses it stays down until the
//    unit has gone `delay` seconds without being hit, then recharges at `regen` per second.
//  - Armour zones: a hit that gets through picks a zone (head, body or legs). Each zone has
//    its own armour. Damage to a zone builds towards a critical: head = sensors hit
//    (worse accuracy), body = reactor breach (heat builds and vents slower), legs =
//    actuators hit (slower). The unit's health bar is still the one pool.
//  - Reactor heat: heavy weapons add heat when fired, and the reactor vents a little each
//    second. Above 75% the unit is Straining (slower reloads). At 100% it overloads: it
//    takes damage and its weapons go quiet for a few seconds. Vent reactor dumps all heat
//    but drops the ward shield.
//  - Accuracy bands: each weapon has a short and a long range, with a hit modifier for each.
//    Big targets are easier to hit; smoke makes everything harder.
//
// Weapon fields:
//  range: [short, long]   acc: [modifier at short, modifier at long]  (added to a 70% base)
//  shots: shots per volley   dmg: damage per shot   pen: armour penetration
//  reload: seconds between volleys   heat: reactor heat per volley
//  traits: see TRAITS below   fx: how the shot is drawn (bullet, shell, beam, missile, blade)
window.WEAPON_DATA = {
  TRAITS: {
    storm:  { name: 'Storm',       desc: 'A hail of fire: every hit has a 1 in 4 chance to land a bonus hit.' },
    blast:  { name: 'Blast',       desc: 'Explodes on impact, hitting every enemy within the radius (shown in brackets) for 60% damage.' },
    sear:   { name: 'Searing',     desc: 'Double penetration at short range.' },
    breaker:{ name: 'Wardbreaker', desc: 'Triple damage against ward shields.' },
    precise:{ name: 'Precise',     desc: 'Picks its spot: hits the head far more often.' },
    shred:  { name: 'Shred',       desc: 'Each hit that gets through has a 1 in 4 chance to cause a critical at once.' },
    limited:{ name: 'Limited',     desc: 'Carries only this many volleys per battle (shown in brackets).' },
    melee:  { name: 'Melee',       desc: 'Close-combat weapon. Only strikes at touching distance.' }
  },

  WEAPONS: {
    // ---------- knight-class ----------
    twin_autocannon: { name: 'Twin autocannon', range: [140, 260], acc: [.1, 0], shots: 2, dmg: 16, pen: 40, reload: .9, heat: 0, traits: { storm: 1 }, fx: 'bullet' },
    shock_blade:     { name: 'Shock blade', range: [0, 34], acc: [.2, .2], shots: 1, dmg: 150, pen: 95, reload: 1.6, heat: 0, traits: { melee: 1, shred: 1 }, fx: 'blade' },
    siege_cannon:    { name: 'Siege cannon', range: [160, 320], acc: [0, -.1], shots: 1, dmg: 85, pen: 75, reload: 2.4, heat: 3, traits: { blast: 22 }, fx: 'shell' },
    rotary_cannon:   { name: 'Rotary cannon', range: [120, 260], acc: [.1, -.15], shots: 6, dmg: 8, pen: 35, reload: 1.4, heat: 1, traits: { storm: 1 }, fx: 'bullet' },
    stubbers:        { name: 'Twin carapace stubbers', range: [90, 200], acc: [.05, -.1], shots: 4, dmg: 5, pen: 10, reload: .8, heat: 0, traits: {}, fx: 'bullet' },
    missile_rack:    { name: 'Six-cell missile rack', range: [150, 380], acc: [0, 0], shots: 2, dmg: 40, pen: 50, reload: 3, heat: 2, traits: { blast: 18, breaker: 1, limited: 10 }, fx: 'missile' },
    // ---------- titans ----------
    arc_lance:       { name: 'Arc lance', range: [120, 300], acc: [.15, 0], shots: 1, dmg: 120, pen: 100, reload: 2, heat: 8, traits: { sear: 1 }, fx: 'beam' },
    heavy_arc_lance: { name: 'Heavy arc lance', range: [140, 380], acc: [.15, 0], shots: 1, dmg: 230, pen: 125, reload: 3, heat: 16, traits: { sear: 1 }, fx: 'beam' },
    heavy_rotary:    { name: 'Heavy rotary cannon', range: [140, 300], acc: [.1, -.15], shots: 8, dmg: 12, pen: 45, reload: 1.6, heat: 3, traits: { storm: 1 }, fx: 'bullet' },
    las_turret:      { name: 'Twin carapace las-turret', range: [180, 420], acc: [.1, .05], shots: 2, dmg: 60, pen: 85, reload: 2.2, heat: 9, traits: { precise: 1 }, fx: 'beam' },
    // ---------- Colossus refit options ----------
    fusion_cannon:   { name: 'Fusion cannon', range: [160, 460], acc: [.05, -.05], shots: 1, dmg: 420, pen: 160, reload: 4.5, heat: 30, traits: { blast: 30 }, fx: 'beam' },
    twin_heavy_rotary:{ name: 'Twin heavy rotary', range: [160, 360], acc: [.1, -.1], shots: 12, dmg: 14, pen: 55, reload: 1.8, heat: 5, traits: { storm: 1 }, fx: 'bullet' },
    quake_mortar:    { name: 'Quake mortar', range: [220, 560], acc: [-.05, -.15], shots: 1, dmg: 180, pen: 70, reload: 5, heat: 10, traits: { blast: 55 }, fx: 'shell' },
    breach_fist:     { name: 'Breach fist', range: [0, 60], acc: [.25, .25], shots: 1, dmg: 650, pen: 200, reload: 3.2, heat: 6, traits: { melee: 1, shred: 1 }, fx: 'blade' },
    apex_missiles:   { name: 'Nine-cell apex missile pod', range: [200, 540], acc: [0, 0], shots: 3, dmg: 80, pen: 70, reload: 5, heat: 6, traits: { blast: 30, breaker: 1, limited: 8 }, fx: 'missile' },
    spinal_lance:    { name: 'Carapace spinal lance', range: [200, 600], acc: [.15, .1], shots: 1, dmg: 300, pen: 150, reload: 5.5, heat: 22, traits: { precise: 1, sear: 1 }, fx: 'beam' },
    flak_battery:    { name: 'Flak and point-defence battery', range: [80, 260], acc: [.15, 0], shots: 10, dmg: 9, pen: 25, reload: 1.2, heat: 2, traits: { storm: 1 }, fx: 'bullet' }
  },

  // Defences and loadouts per unit id.
  //  shield: ward shield { max, regen per second, delay before recharging }
  //  zones: armour per zone   reactor: { max heat, vent per second }
  //  slots: fitted weapons. `options` lists what can be refitted (Colossus only).
  UNITS: {
    sd_sentry: {
      shield: { max: 160, regen: 40, delay: 4 }, zones: { head: 18, body: 25, legs: 22 }, reactor: { max: 60, vent: 8 },
      slots: [{ id: 'right', name: 'Right arm', fit: 'twin_autocannon' }, { id: 'left', name: 'Left arm', fit: 'shock_blade' }]
    },
    sd_bulwark: {
      shield: { max: 260, regen: 50, delay: 4 }, zones: { head: 30, body: 40, legs: 34 }, reactor: { max: 70, vent: 8 },
      slots: [{ id: 'right', name: 'Right arm', fit: 'rotary_cannon' }, { id: 'left', name: 'Left arm', fit: 'siege_cannon' }, { id: 'top', name: 'Carapace', fit: 'stubbers' }]
    },
    sd_tempest: {
      shield: { max: 240, regen: 50, delay: 4 }, zones: { head: 28, body: 35, legs: 32 }, reactor: { max: 70, vent: 8 },
      slots: [{ id: 'right', name: 'Right arm', fit: 'rotary_cannon' }, { id: 'left', name: 'Left arm', fit: 'siege_cannon' }, { id: 'top', name: 'Carapace', fit: 'missile_rack' }]
    },
    sd_jackal: {
      shield: { max: 600, regen: 70, delay: 5 }, zones: { head: 40, body: 50, legs: 45 }, reactor: { max: 80, vent: 10 },
      slots: [{ id: 'right', name: 'Right arm', fit: 'heavy_rotary' }, { id: 'left', name: 'Left arm', fit: 'arc_lance' }]
    },
    sd_warden: {
      shield: { max: 1000, regen: 90, delay: 5 }, zones: { head: 55, body: 70, legs: 62 }, reactor: { max: 100, vent: 12 },
      slots: [{ id: 'right', name: 'Right arm', fit: 'heavy_rotary' }, { id: 'left', name: 'Left arm', fit: 'heavy_arc_lance' }, { id: 'top', name: 'Carapace', fit: 'las_turret' }]
    },
    sd_warframe: {
      shield: { max: 1600, regen: 120, delay: 6 }, zones: { head: 65, body: 80, legs: 72 }, reactor: { max: 140, vent: 14 },
      slots: [
        { id: 'left', name: 'Left arm', fit: 'fusion_cannon', options: ['fusion_cannon', 'twin_heavy_rotary', 'quake_mortar', 'breach_fist'] },
        { id: 'right', name: 'Right arm', fit: 'twin_heavy_rotary', options: ['twin_heavy_rotary', 'fusion_cannon', 'quake_mortar', 'breach_fist'] },
        { id: 'top', name: 'Carapace', fit: 'apex_missiles', options: ['apex_missiles', 'spinal_lance', 'flak_battery'] }
      ]
    }
  },

  // Tuning
  RULES: {
    baseHit: .7,             // hit chance before modifiers
    sizeBonus: .004,         // extra hit chance per point of target size
    zoneWeights: { head: 15, body: 60, legs: 25 },
    preciseWeights: { head: 40, body: 45, legs: 15 },
    zoneShare: { head: .2, body: .5, legs: .3 },  // share of max health a zone can soak before a critical
    strain: .75,             // heat fraction where reloads slow down
    overloadDamage: .06,     // share of max health lost when the reactor overloads
    overloadQuiet: 4         // seconds the weapons stay quiet after an overload
  }
};
