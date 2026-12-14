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
    melee:  { name: 'Melee',       desc: 'Close-combat weapon. Only strikes at touching distance.' },
    guard:  { name: 'Guard',       desc: 'A shield arm, not a gun. Hits from the front (melee included) do this much less damage once past the ward shield (shown in brackets, as a percentage).' },
    charge: { name: 'Charge',      desc: 'Must stand still for this many seconds to charge before each shot (shown in brackets). Moving drains the charge.' },
    titanbane:{ name: 'Titan-killer', desc: '+50% damage against titans.' },
    aa:       { name: 'Anti-air', desc: 'Also fires on enemy jets and dropships in range, for more than double damage.' },
    reach:  { name: 'Reach',       desc: 'A long melee weapon: strikes first, from further away than other close-combat arms.' }
  },

  WEAPONS: {
    // ---------- knight-class ----------
    twin_autocannon: { name: 'Twin autocannon', range: [140, 260], acc: [.1, 0], shots: 2, dmg: 16, pen: 40, reload: .9, heat: 0, traits: { storm: 1 }, fx: 'bullet' },
    shock_blade:     { name: 'Shock blade', range: [0, 34], acc: [.2, .2], shots: 1, dmg: 150, pen: 95, reload: 1.6, heat: 0, traits: { melee: 1, shred: 1 }, fx: 'blade' },
    siege_cannon:    { name: 'Siege cannon', range: [160, 320], acc: [0, -.1], shots: 1, dmg: 85, pen: 75, reload: 2.4, heat: 3, traits: { blast: 22 }, fx: 'shell' },
    rotary_cannon:   { name: 'Rotary cannon', range: [120, 260], acc: [.1, -.15], shots: 6, dmg: 8, pen: 35, reload: 1.4, heat: 1, traits: { storm: 1 }, fx: 'bullet' },
    stubbers:        { name: 'Twin carapace stubbers', range: [90, 200], acc: [.05, -.1], shots: 4, dmg: 5, pen: 10, reload: .8, heat: 0, traits: {}, fx: 'bullet' },
    missile_rack:    { name: 'Six-cell missile rack', range: [150, 380], acc: [0, 0], shots: 2, dmg: 40, pen: 50, reload: 3, heat: 2, traits: { blast: 18, breaker: 1, limited: 10 }, fx: 'missile' },
    tank_cannon:     { name: 'Tank cannon', range: [150, 340], acc: [.05, -.05], shots: 1, dmg: 85, pen: 80, reload: 3, heat: 0, traits: { blast: 14 }, fx: 'shell' },
    lance_gun:       { name: 'Long lance gun', range: [200, 460], acc: [.15, .1], shots: 1, dmg: 260, pen: 150, reload: 5, heat: 0, traits: { precise: 1 }, fx: 'shell' },
    breaker_cannon:  { name: 'Breaker cannon', range: [160, 400], acc: [.05, -.05], shots: 1, dmg: 190, pen: 135, reload: 4, heat: 0, traits: { blast: 20 }, fx: 'shell' },
    hunter_missiles: { name: 'Hunter missiles', range: [220, 520], acc: [.1, .05], shots: 2, dmg: 120, pen: 120, reload: 6, heat: 0, traits: { breaker: 1, limited: 12 }, fx: 'missile' },
    charge_cannon:   { name: 'Charge cannon', range: [200, 560], acc: [.2, .15], shots: 1, dmg: 1300, pen: 260, reload: 10, heat: 0, traits: { charge: 3, precise: 1, titanbane: 1, breaker: 1 }, fx: 'beam' },
    // the Gnawing Tide: living weapons grown, not built
    rend_claws:      { name: 'Rending claws', range: [0, 22], acc: [.3, .3], shots: 3, dmg: 14, pen: 22, reload: .9, heat: 0, traits: { melee: 1, storm: 1 }, fx: 'blade' },
    acid_spit:       { name: 'Acid spit', range: [70, 230], acc: [.1, -.1], shots: 2, dmg: 17, pen: 32, reload: 1.6, heat: 0, traits: { sear: 1 }, fx: 'bullet' },
    bone_scythes:    { name: 'Bone scythes', range: [0, 34], acc: [.3, .3], shots: 2, dmg: 62, pen: 75, reload: 1.4, heat: 0, traits: { melee: 1, reach: 1 }, fx: 'blade' },
    bile_mortar:     { name: 'Bile mortar', range: [160, 640], acc: [0, -.1], shots: 1, dmg: 70, pen: 30, reload: 5, heat: 0, traits: { blast: 46 }, fx: 'shell' },
    tunnel_maw:      { name: 'Grinding maw', range: [0, 28], acc: [.3, .3], shots: 1, dmg: 150, pen: 95, reload: 2, heat: 0, traits: { melee: 1 }, fx: 'blade' },
    // Monarch Ascendant-Frame
    sunfire_cannon:  { name: 'Sunfire cannon', look: 'fusion_cannon', range: [200, 700], acc: [.05, -.05], shots: 1, dmg: 560, pen: 170, reload: 6.5, heat: 32, traits: { blast: 60, titanbane: 1 }, fx: 'beam' },
    doom_gatling:    { name: 'Doom gatling', look: 'twin_heavy_rotary', range: [160, 520], acc: [.1, -.1], shots: 16, dmg: 20, pen: 60, reload: 2, heat: 7, traits: { storm: 1 }, fx: 'bullet' },
    tower_batteries: { name: 'Bastion-tower batteries', look: 'las_turret', range: [120, 460], acc: [.1, .05], shots: 4, dmg: 55, pen: 80, reload: 2, heat: 8, traits: { precise: 1 }, fx: 'beam' },
    // swarm bio-titans
    maw_mandibles:   { name: 'Crushing mandibles', range: [0, 60], acc: [.3, .3], shots: 2, dmg: 240, pen: 140, reload: 1.8, heat: 0, traits: { melee: 1, reach: 1, titanbane: 1 }, fx: 'blade' },
    acid_torrent:    { name: 'Acid torrent', range: [80, 300], acc: [.2, 0], shots: 5, dmg: 34, pen: 50, reload: 1.8, heat: 0, traits: { blast: 26, sear: 1 }, fx: 'bullet' },
    spore_mortar:    { name: 'Spore mortar', range: [220, 950], acc: [0, -.1], shots: 3, dmg: 90, pen: 45, reload: 6, heat: 0, traits: { blast: 60 }, fx: 'shell' },
    gunship_rotary:  { name: 'Nose rotary cannon', range: [100, 320], acc: [.1, -.1], shots: 8, dmg: 9, pen: 30, reload: 1.3, heat: 0, traits: { storm: 1 }, fx: 'bullet' },
    gunship_rockets: { name: 'Wing rocket pods', range: [120, 380], acc: [0, -.1], shots: 4, dmg: 45, pen: 55, reload: 6, heat: 0, traits: { blast: 22, limited: 10 }, fx: 'missile' },
    flak_quad:       { name: 'Quad flak autocannons', range: [60, 420], acc: [.2, .05], shots: 4, dmg: 14, pen: 30, reload: 1.2, heat: 0, traits: { aa: 1, storm: 1, blast: 10 }, fx: 'bullet' },
    flak_launcher:   { name: 'Sky launchers', range: [80, 340], acc: [.15, .05], shots: 1, dmg: 40, pen: 25, reload: 2.4, heat: 0, traits: { aa: 1, blast: 16 }, fx: 'missile' },
    pyre_flamer:     { name: 'Twin pyre flamers', range: [50, 150], acc: [.3, .1], shots: 4, dmg: 30, pen: 25, reload: 1.4, heat: 0, traits: { blast: 34, storm: 1, sear: 1 }, fx: 'flame' },
    demolisher_gun:  { name: 'Demolition gun', range: [80, 240], acc: [.05, -.1], shots: 1, dmg: 320, pen: 120, reload: 4.5, heat: 0, traits: { blast: 45 }, fx: 'shell' },
    colossus_cannon: { name: 'Colossus cannon', range: [220, 600], acc: [.1, 0], shots: 1, dmg: 600, pen: 190, reload: 6, heat: 0, traits: { blast: 40 }, fx: 'shell' },
    sponson_las:     { name: 'Sponson laser', range: [160, 400], acc: [.1, .05], shots: 1, dmg: 90, pen: 100, reload: 2.4, heat: 0, traits: { precise: 1 }, fx: 'beam' },
    coax_mg:         { name: 'Coaxial machine gun', range: [60, 220], acc: [.1, -.1], shots: 5, dmg: 6, pen: 8, reload: .9, heat: 0, traits: { storm: 1 }, fx: 'bullet' },
    rail_rifle:      { name: 'Rail rifle', range: [200, 380], acc: [.15, .1], shots: 1, dmg: 70, pen: 90, reload: 2.6, heat: 4, traits: { precise: 1 }, fx: 'beam' },
    chain_cleaver:   { name: 'Chain cleaver', range: [0, 36], acc: [.25, .25], shots: 2, dmg: 90, pen: 80, reload: 1.5, heat: 0, traits: { melee: 1, shred: 1 }, fx: 'blade' },
    thermal_lance:   { name: 'Thermal lance', range: [90, 200], acc: [.15, 0], shots: 1, dmg: 110, pen: 85, reload: 2.2, heat: 6, traits: { sear: 1 }, fx: 'beam' },
    flame_projector: { name: 'Flame projector', range: [40, 120], acc: [.3, .1], shots: 3, dmg: 18, pen: 15, reload: 1.2, heat: 2, traits: { blast: 26, storm: 1 }, fx: 'flame' },
    light_las:       { name: 'Light carapace las', range: [150, 320], acc: [.1, .05], shots: 2, dmg: 28, pen: 60, reload: 1.8, heat: 3, traits: { precise: 1 }, fx: 'beam' },
    flak_pod:        { name: 'Flak pod', range: [80, 220], acc: [.15, 0], shots: 6, dmg: 6, pen: 20, reload: 1, heat: 1, traits: { storm: 1 }, fx: 'bullet' },
    // ---------- knight-class: more build options ----------
    piston_spike:    { name: 'Piston spike', range: [0, 34], acc: [.25, .25], shots: 1, dmg: 210, pen: 120, reload: 1.9, heat: 0, traits: { melee: 1 }, fx: 'blade', look: 'piston_spike' },
    grapple_claw:    { name: 'Grapple claw', range: [0, 34], acc: [.3, .3], shots: 2, dmg: 95, pen: 100, reload: 1.6, heat: 0, traits: { melee: 1, shred: 1 }, fx: 'blade', look: 'grapple_claw' },
    reaver_axe:      { name: 'Reaver axe', range: [0, 38], acc: [.2, .2], shots: 1, dmg: 240, pen: 105, reload: 2, heat: 0, traits: { melee: 1, shred: 1 }, fx: 'blade', look: 'reaver_axe' },
    charge_lance:    { name: 'Charge lance', range: [0, 48], acc: [.2, .2], shots: 1, dmg: 190, pen: 140, reload: 2.1, heat: 0, traits: { melee: 1, reach: 1 }, fx: 'blade', look: 'charge_lance' },
    bastion_shield:  { name: 'Bastion shield', range: [0, 0], acc: [0, 0], shots: 0, dmg: 0, pen: 0, reload: 99, heat: 0, traits: { guard: 30 }, fx: 'blade', look: 'bastion_shield' },
    pulse_impeller:  { name: 'Pulse impeller', range: [90, 220], acc: [.2, 0], shots: 4, dmg: 24, pen: 55, reload: 1.5, heat: 4, traits: { storm: 1 }, fx: 'beam', look: 'rail_rifle' },
    scorch_carronade:{ name: 'Scorch carronade', range: [100, 240], acc: [.15, 0], shots: 1, dmg: 95, pen: 70, reload: 2, heat: 5, traits: { sear: 1, blast: 16 }, fx: 'beam', look: 'thermal_lance' },
    thunder_cannon:  { name: 'Thunder cannon', range: [140, 300], acc: [.1, -.05], shots: 3, dmg: 28, pen: 60, reload: 1.8, heat: 1, traits: { blast: 10 }, fx: 'shell', look: 'twin_autocannon' },
    storm_repeater:  { name: 'Storm repeater', range: [90, 220], acc: [.1, -.05], shots: 6, dmg: 6, pen: 18, reload: .9, heat: 0, traits: { storm: 1 }, fx: 'bullet', look: 'stubbers' },
    // ---------- titans ----------
    arc_lance:       { name: 'Arc lance', range: [120, 300], acc: [.15, 0], shots: 1, dmg: 120, pen: 100, reload: 2, heat: 8, traits: { sear: 1 }, fx: 'beam' },
    heavy_arc_lance: { name: 'Heavy arc lance', range: [140, 380], acc: [.15, 0], shots: 1, dmg: 230, pen: 125, reload: 3, heat: 16, traits: { sear: 1 }, fx: 'beam' },
    heavy_rotary:    { name: 'Heavy rotary cannon', range: [140, 300], acc: [.1, -.15], shots: 8, dmg: 12, pen: 45, reload: 1.6, heat: 3, traits: { storm: 1 }, fx: 'bullet' },
    las_turret:      { name: 'Twin carapace las-turret', range: [180, 420], acc: [.1, .05], shots: 2, dmg: 60, pen: 85, reload: 2.2, heat: 9, traits: { precise: 1 }, fx: 'beam' },
    // ---------- heavy titan weapons ----------
    fusion_cannon:   { name: 'Fusion cannon', range: [160, 460], acc: [.05, -.05], shots: 1, dmg: 420, pen: 160, reload: 4.5, heat: 30, traits: { blast: 30 }, fx: 'beam' },
    twin_heavy_rotary:{ name: 'Twin heavy rotary', range: [160, 360], acc: [.1, -.1], shots: 12, dmg: 14, pen: 55, reload: 1.8, heat: 5, traits: { storm: 1 }, fx: 'bullet' },
    quake_mortar:    { name: 'Quake mortar', range: [220, 560], acc: [-.05, -.15], shots: 1, dmg: 180, pen: 70, reload: 5, heat: 10, traits: { blast: 55 }, fx: 'shell' },
    ripper_claw:     { name: 'Ripper claw', range: [0, 50], acc: [.25, .25], shots: 2, dmg: 170, pen: 130, reload: 1.8, heat: 2, traits: { melee: 1, shred: 1 }, fx: 'blade' },
    crusher_claw:    { name: 'Crusher claw', range: [0, 58], acc: [.25, .25], shots: 1, dmg: 440, pen: 180, reload: 2.6, heat: 4, traits: { melee: 1, shred: 1 }, fx: 'blade' },
    breach_fist:     { name: 'Breach fist', range: [0, 60], acc: [.25, .25], shots: 1, dmg: 650, pen: 200, reload: 3.2, heat: 6, traits: { melee: 1, shred: 1 }, fx: 'blade' },
    apex_missiles:   { name: 'Nine-cell apex missile pod', range: [200, 540], acc: [0, 0], shots: 3, dmg: 80, pen: 70, reload: 5, heat: 6, traits: { blast: 30, breaker: 1, limited: 8 }, fx: 'missile' },
    spinal_lance:    { name: 'Carapace spinal lance', range: [200, 600], acc: [.15, .1], shots: 1, dmg: 300, pen: 150, reload: 5.5, heat: 22, traits: { precise: 1, sear: 1 }, fx: 'beam' },
    plasma_scourge:  { name: 'Plasma scourge', range: [140, 360], acc: [.05, -.05], shots: 3, dmg: 120, pen: 110, reload: 3.4, heat: 26, traits: { blast: 18 }, fx: 'beam' },
    inferno_gun:     { name: 'Inferno gun', range: [60, 180], acc: [.3, .1], shots: 4, dmg: 40, pen: 40, reload: 1.6, heat: 6, traits: { blast: 40, storm: 1 }, fx: 'flame' },
    grand_bombard:   { name: 'Grand siege bombard', range: [260, 720], acc: [-.05, -.1], shots: 1, dmg: 520, pen: 170, reload: 7, heat: 28, traits: { blast: 60 }, fx: 'shell' },
    // ---------- titan-class: more build options ----------
    hammer_revolver: { name: 'Hammer revolver', range: [140, 320], acc: [.1, 0], shots: 3, dmg: 75, pen: 115, reload: 2.4, heat: 4, traits: { blast: 8 }, fx: 'shell', look: 'siege_cannon' },
    twin_las_destructor:{ name: 'Twin las-destructor', range: [180, 420], acc: [.15, .05], shots: 2, dmg: 95, pen: 115, reload: 2.4, heat: 10, traits: { precise: 1 }, fx: 'beam', look: 'arc_lance' },
    pile_driver:     { name: 'Pile driver', range: [0, 50], acc: [.25, .25], shots: 1, dmg: 360, pen: 170, reload: 2.4, heat: 3, traits: { melee: 1, shred: 1 }, fx: 'blade', look: 'piston_spike' },
    thunder_gatling: { name: 'Thunder gatling', range: [160, 360], acc: [.1, -.1], shots: 6, dmg: 40, pen: 70, reload: 2.2, heat: 6, traits: { storm: 1, blast: 12 }, fx: 'shell', look: 'twin_heavy_rotary' },
    magma_lance:     { name: 'Magma lance', range: [220, 640], acc: [.15, .05], shots: 1, dmg: 380, pen: 170, reload: 5, heat: 24, traits: { precise: 1 }, fx: 'beam', look: 'heavy_arc_lance' },
    burst_laser:     { name: 'Burst laser', range: [180, 460], acc: [.1, 0], shots: 3, dmg: 105, pen: 120, reload: 3.2, heat: 16, traits: {}, fx: 'beam', look: 'heavy_arc_lance' },
    barrage_launcher:{ name: 'Barrage launcher', range: [220, 560], acc: [-.05, -.1], shots: 5, dmg: 45, pen: 50, reload: 5, heat: 4, traits: { blast: 26, limited: 6 }, fx: 'missile', look: 'apex_missiles' },
    sunfall_annihilator:{ name: 'Sunfall annihilator', range: [180, 520], acc: [.05, -.05], shots: 2, dmg: 380, pen: 165, reload: 5.5, heat: 34, traits: { blast: 34 }, fx: 'beam', look: 'fusion_cannon' },
    cyclone_cannon:  { name: 'Cyclone cannon', range: [180, 420], acc: [.1, -.1], shots: 16, dmg: 18, pen: 65, reload: 2.2, heat: 7, traits: { storm: 1 }, fx: 'bullet', look: 'twin_heavy_rotary' },
    skyfall_rack:    { name: 'Skyfall missile rack', range: [260, 700], acc: [.05, 0], shots: 2, dmg: 300, pen: 150, reload: 8, heat: 8, traits: { breaker: 1, limited: 4 }, fx: 'missile', look: 'apex_missiles' },
    // ---------- relics: ancient weapons found only on forge worlds (never researched or bought) ----------
    ember_lance:     { name: 'Ember lance (relic)', relic: 1, look: 'heavy_arc_lance', range: [160, 520], acc: [.15, .05], shots: 1, dmg: 520, pen: 190, reload: 4, heat: 18, traits: { sear: 1, precise: 1 }, fx: 'beam' },
    halo_projector:  { name: 'Halo arc projector (relic)', relic: 1, look: 'las_turret', range: [100, 380], acc: [.15, .05], shots: 6, dmg: 40, pen: 95, reload: 2, heat: 8, traits: { storm: 1, breaker: 1 }, fx: 'beam' },
    sunspear:        { name: 'Sunspear (relic)', relic: 1, look: 'thermal_lance', range: [120, 360], acc: [.15, .05], shots: 1, dmg: 160, pen: 130, reload: 2.2, heat: 6, traits: { sear: 1 }, fx: 'beam' },
    phase_blade:     { name: 'Phase blade (relic)', relic: 1, look: 'shock_blade', range: [0, 38], acc: [.3, .3], shots: 2, dmg: 170, pen: 160, reload: 1.4, heat: 0, traits: { melee: 1, shred: 1 }, fx: 'blade' },
    // ---------- pauldron (shoulder) mounts ----------
    shoulder_missiles:{ name: 'Shoulder missile pod', range: [150, 420], acc: [0, 0], shots: 2, dmg: 50, pen: 55, reload: 3.5, heat: 2, traits: { blast: 20, limited: 8 }, fx: 'missile' },
    shoulder_autocannon:{ name: 'Shoulder autocannon', range: [130, 280], acc: [.1, 0], shots: 3, dmg: 18, pen: 45, reload: 1.2, heat: 1, traits: { storm: 1 }, fx: 'bullet' },
    shoulder_las:    { name: 'Shoulder las-blaster', range: [160, 360], acc: [.1, .05], shots: 1, dmg: 75, pen: 85, reload: 2.4, heat: 6, traits: { precise: 1 }, fx: 'beam' },
    flak_battery:    { name: 'Flak and point-defence battery', range: [80, 260], acc: [.15, 0], shots: 10, dmg: 9, pen: 25, reload: 1.2, heat: 2, traits: { storm: 1 }, fx: 'bullet' }
  },

  // Defences and loadouts per unit id.
  //  shield: ward shield { max, regen per second, delay before recharging }
  //  zones: armour per zone   reactor: { max heat, vent per second }
  //  slots: `fit` is the standard weapon; `options` are what can be chosen when the walker
  //  is bought (once researched). `needs` is a research node that opens the slot itself.
  //  refit: true means the loadout can be changed later too (otherwise it is fixed at purchase).
  UNITS: {
    sd_sentry: {
      shield: { max: 160, regen: 40, delay: 4 }, zones: { head: 18, body: 25, legs: 22 }, reactor: { max: 60, vent: 8 },
      slots: [
        { id: 'right', name: 'Right arm', fit: 'twin_autocannon', options: ['twin_autocannon', 'rail_rifle', 'thermal_lance', 'flame_projector', 'pulse_impeller', 'scorch_carronade', 'thunder_cannon', 'charge_lance'] },
        { id: 'left', name: 'Left arm', fit: 'shock_blade', options: ['shock_blade', 'twin_autocannon', 'thermal_lance', 'piston_spike', 'grapple_claw', 'reaver_axe', 'bastion_shield', 'chain_cleaver'] }]
    },
    sd_bulwark: {
      shield: { max: 260, regen: 50, delay: 4 }, zones: { head: 30, body: 40, legs: 34 }, reactor: { max: 70, vent: 8 },
      slots: [
        { id: 'right', name: 'Right arm', fit: 'rotary_cannon', options: ['rotary_cannon', 'siege_cannon', 'rail_rifle', 'thermal_lance', 'flame_projector', 'thunder_cannon', 'scorch_carronade', 'charge_lance', 'reaver_axe', 'chain_cleaver'] },
        { id: 'left', name: 'Left arm', fit: 'siege_cannon', options: ['siege_cannon', 'rotary_cannon', 'rail_rifle', 'thermal_lance', 'thunder_cannon', 'bastion_shield', 'grapple_claw', 'chain_cleaver'] },
        { id: 'top', name: 'Carapace', fit: 'stubbers', options: ['stubbers', 'storm_repeater', 'light_las', 'flak_pod', 'missile_rack'] }]
    },
    sd_tempest: {
      shield: { max: 240, regen: 50, delay: 4 }, zones: { head: 28, body: 35, legs: 32 }, reactor: { max: 70, vent: 8 },
      slots: [
        { id: 'right', name: 'Right arm', fit: 'rotary_cannon', options: ['rotary_cannon', 'siege_cannon', 'rail_rifle', 'thermal_lance', 'thunder_cannon', 'pulse_impeller'] },
        { id: 'left', name: 'Left arm', fit: 'siege_cannon', options: ['siege_cannon', 'rotary_cannon', 'rail_rifle', 'thermal_lance', 'thunder_cannon', 'bastion_shield'] },
        { id: 'top', name: 'Carapace', fit: 'missile_rack', options: ['missile_rack', 'light_las', 'storm_repeater'] }]
    },
    sd_jackal: {
      shield: { max: 600, regen: 70, delay: 5 }, zones: { head: 40, body: 50, legs: 45 }, reactor: { max: 80, vent: 10 },
      slots: [
        { id: 'right', name: 'Right arm', fit: 'heavy_rotary', options: ['heavy_rotary', 'arc_lance', 'inferno_gun', 'plasma_scourge', 'hammer_revolver', 'twin_las_destructor', 'pile_driver', 'ripper_claw'] },
        { id: 'left', name: 'Left arm', fit: 'ripper_claw', options: ['ripper_claw', 'arc_lance', 'heavy_rotary', 'inferno_gun', 'plasma_scourge', 'hammer_revolver', 'twin_las_destructor', 'pile_driver'] }]
    },
    sd_warden: {
      shield: { max: 1000, regen: 90, delay: 5 }, zones: { head: 55, body: 70, legs: 62 }, reactor: { max: 100, vent: 12 },
      slots: [
        { id: 'right', name: 'Right arm', fit: 'heavy_rotary', options: ['heavy_rotary', 'heavy_arc_lance', 'plasma_scourge', 'inferno_gun', 'quake_mortar', 'thunder_gatling', 'magma_lance', 'burst_laser', 'crusher_claw'] },
        { id: 'left', name: 'Left arm', fit: 'heavy_arc_lance', options: ['heavy_arc_lance', 'heavy_rotary', 'plasma_scourge', 'inferno_gun', 'quake_mortar', 'thunder_gatling', 'magma_lance', 'burst_laser', 'crusher_claw'] },
        { id: 'top', name: 'Carapace', fit: 'las_turret', options: ['las_turret', 'flak_battery', 'apex_missiles', 'barrage_launcher'] },
        { id: 'lp', name: 'Left pauldron', fit: null, needs: 'pauldron_mounts', options: ['shoulder_autocannon', 'shoulder_missiles', 'shoulder_las'] },
        { id: 'rp', name: 'Right pauldron', fit: null, needs: 'pauldron_mounts', options: ['shoulder_autocannon', 'shoulder_missiles', 'shoulder_las'] }]
    },
    sd_citadel: {
      shield: { max: 1300, regen: 100, delay: 6 }, zones: { head: 60, body: 82, legs: 70 }, reactor: { max: 120, vent: 12 },
      slots: [
        { id: 'left', name: 'Left arm', fit: 'plasma_scourge', options: ['plasma_scourge', 'heavy_rotary', 'heavy_arc_lance', 'quake_mortar', 'inferno_gun', 'thunder_gatling', 'magma_lance', 'burst_laser', 'crusher_claw'] },
        { id: 'right', name: 'Right arm', fit: 'heavy_rotary', options: ['heavy_rotary', 'plasma_scourge', 'heavy_arc_lance', 'quake_mortar', 'inferno_gun', 'thunder_gatling', 'magma_lance', 'burst_laser', 'crusher_claw'] },
        { id: 'top', name: 'Carapace', fit: 'grand_bombard', options: ['grand_bombard', 'apex_missiles', 'barrage_launcher'] },
        { id: 'lp', name: 'Left pauldron', fit: null, needs: 'pauldron_mounts', options: ['shoulder_autocannon', 'shoulder_missiles', 'shoulder_las'] },
        { id: 'rp', name: 'Right pauldron', fit: null, needs: 'pauldron_mounts', options: ['shoulder_autocannon', 'shoulder_missiles', 'shoulder_las'] }]
    },
    sd_hound: {
      shield: { max: 90, regen: 35, delay: 3 }, zones: { head: 14, body: 20, legs: 18 }, reactor: { max: 50, vent: 8 },
      slots: [
        { id: 'right', name: 'Right arm', fit: 'flame_projector', options: ['flame_projector', 'twin_autocannon', 'thermal_lance', 'scorch_carronade'] },
        { id: 'left', name: 'Left arm', fit: 'piston_spike', options: ['piston_spike', 'shock_blade', 'chain_cleaver', 'twin_autocannon'] }]
    },
    sd_monarch: {
      shield: { max: 3200, regen: 160, delay: 7 }, zones: { head: 80, body: 105, legs: 90 }, reactor: { max: 180, vent: 16 },
      slots: [
        { id: 'left', name: 'Left arm', fit: 'sunfire_cannon', options: ['sunfire_cannon', 'fusion_cannon', 'doom_gatling'] },
        { id: 'right', name: 'Right arm', fit: 'doom_gatling', options: ['doom_gatling', 'twin_heavy_rotary', 'sunfire_cannon'] },
        { id: 'top', name: 'Bastion tower', fit: 'tower_batteries', options: ['tower_batteries', 'apex_missiles', 'flak_battery'] },
        { id: 'lp', name: 'Left pauldron', fit: 'shoulder_las', options: ['shoulder_autocannon', 'shoulder_missiles', 'shoulder_las'] },
        { id: 'rp', name: 'Right pauldron', fit: 'shoulder_missiles', options: ['shoulder_autocannon', 'shoulder_missiles', 'shoulder_las'] }]
    },
    sd_warframe: {
      refit: true,
      shield: { max: 1600, regen: 120, delay: 6 }, zones: { head: 65, body: 80, legs: 72 }, reactor: { max: 140, vent: 14 },
      slots: [
        { id: 'left', name: 'Left arm', fit: 'fusion_cannon', options: ['fusion_cannon', 'twin_heavy_rotary', 'quake_mortar', 'plasma_scourge', 'sunfall_annihilator', 'cyclone_cannon', 'thunder_gatling', 'magma_lance', 'breach_fist'] },
        { id: 'right', name: 'Right arm', fit: 'twin_heavy_rotary', options: ['twin_heavy_rotary', 'fusion_cannon', 'quake_mortar', 'plasma_scourge', 'sunfall_annihilator', 'cyclone_cannon', 'thunder_gatling', 'magma_lance', 'breach_fist'] },
        { id: 'top', name: 'Carapace', fit: 'apex_missiles', options: ['apex_missiles', 'spinal_lance', 'flak_battery', 'barrage_launcher', 'skyfall_rack'] },
        { id: 'lp', name: 'Left pauldron', fit: null, needs: 'pauldron_mounts', options: ['shoulder_autocannon', 'shoulder_missiles', 'shoulder_las'] },
        { id: 'rp', name: 'Right pauldron', fit: null, needs: 'pauldron_mounts', options: ['shoulder_autocannon', 'shoulder_missiles', 'shoulder_las'] }]
    }
  },

  // Named build patterns: one-click loadouts per walker, shown in the loadout window.
  // Any slot not named keeps the walker's standard weapon. A pattern is greyed out until
  // every weapon in it is researched (and any doctrine it needs, such as Matched pair).
  PATTERNS: {
    sd_sentry: [
      { name: 'Standard', desc: 'Autocannon and shock blade. Good at everything, great at nothing.', fit: {} },
      { name: 'Duelist', desc: 'Scorch carronade to strip armour, grapple claw to finish.', fit: { right: 'scorch_carronade', left: 'grapple_claw' } },
      { name: 'Hound', desc: 'Pulse impeller and piston spike: runs down light walkers.', fit: { right: 'pulse_impeller', left: 'piston_spike' } },
      { name: 'Wolf', desc: 'Thunder cannon and a reaver axe.', fit: { right: 'thunder_cannon', left: 'reaver_axe' } },
      { name: 'Lancer', desc: 'Charge lance and bastion shield: walks into fire and strikes first.', fit: { right: 'charge_lance', left: 'bastion_shield' } },
      { name: 'Gilded', desc: 'Rail rifle and shock blade for a precise duellist.', fit: { right: 'rail_rifle', left: 'shock_blade' } }],
    sd_bulwark: [
      { name: 'Standard', desc: 'Rotary cannon, siege cannon, carapace stubbers.', fit: {} },
      { name: 'Thunderlock', desc: 'Thunder cannon, grapple claw and a storm repeater.', fit: { right: 'thunder_cannon', left: 'grapple_claw', top: 'storm_repeater' } },
      { name: 'Pavise', desc: 'Bastion shield in front, reaver axe and stubbers.', fit: { right: 'reaver_axe', left: 'bastion_shield' } },
      { name: 'Scorcher', desc: 'Scorch carronade and flame projector for street fighting.', fit: { right: 'scorch_carronade', left: 'thermal_lance', top: 'flak_pod' } },
      { name: 'Gunline', desc: 'Rail rifle, siege cannon, missile rack. Stays back and shoots.', fit: { right: 'rail_rifle', top: 'missile_rack' } }],
    sd_tempest: [
      { name: 'Standard', desc: 'Rotary cannon, siege cannon, missile rack.', fit: {} },
      { name: 'Shieldwall', desc: 'Bastion shield and thunder cannon under the missiles.', fit: { right: 'thunder_cannon', left: 'bastion_shield' } },
      { name: 'Picket', desc: 'Pulse impeller and rail rifle, with a storm repeater on top.', fit: { right: 'pulse_impeller', left: 'rail_rifle', top: 'storm_repeater' } }],
    sd_jackal: [
      { name: 'Standard', desc: 'Heavy rotary and ripper claw.', fit: {} },
      { name: 'Pattern I', desc: 'Plasma scourge and heavy rotary: the classic hunter.', fit: { left: 'plasma_scourge' } },
      { name: 'Pattern II', desc: 'Plasma scourge and inferno gun for close assaults.', fit: { left: 'plasma_scourge', right: 'inferno_gun' } },
      { name: 'Outrider', desc: 'Twin las-destructor and hammer revolver.', fit: { left: 'twin_las_destructor', right: 'hammer_revolver' } },
      { name: 'Twin destructors', desc: 'Twin las-destructors on both arms. Needs Matched pair.', fit: { left: 'twin_las_destructor', right: 'twin_las_destructor' } },
      { name: 'Cortex hound', desc: 'Close-combat frame: ripper claw and pile driver.', fit: { left: 'ripper_claw', right: 'pile_driver' } }],
    sd_warden: [
      { name: 'Standard', desc: 'Heavy arc lance, heavy rotary, carapace las-turret.', fit: {} },
      { name: 'Twin magma', desc: 'Two magma lances and a barrage launcher. Needs Matched pair.', fit: { left: 'magma_lance', right: 'magma_lance', top: 'barrage_launcher' } },
      { name: 'Twin burst', desc: 'Two burst lasers. Needs Matched pair.', fit: { left: 'burst_laser', right: 'burst_laser', top: 'barrage_launcher' } },
      { name: 'Line-breaker', desc: 'Magma lance and thunder gatling with a barrage launcher.', fit: { left: 'magma_lance', right: 'thunder_gatling', top: 'barrage_launcher' } },
      { name: 'Siege mix', desc: 'Magma lance, quake mortar and apex missiles.', fit: { left: 'magma_lance', right: 'quake_mortar', top: 'apex_missiles' } },
      { name: 'Brawler', desc: 'Crusher claw and inferno gun.', fit: { left: 'crusher_claw', right: 'inferno_gun' } }],
    sd_citadel: [
      { name: 'Standard', desc: 'Plasma scourge, heavy rotary, grand bombard.', fit: {} },
      { name: 'Gatling siege', desc: 'Thunder gatling and plasma scourge under the bombard.', fit: { right: 'thunder_gatling' } },
      { name: 'Twin magma', desc: 'Two magma lances under the bombard. Needs Matched pair.', fit: { left: 'magma_lance', right: 'magma_lance' } },
      { name: 'Barrage', desc: 'Burst laser, quake mortar and a barrage launcher.', fit: { left: 'burst_laser', right: 'quake_mortar', top: 'barrage_launcher' } }],
    sd_warframe: [
      { name: 'Standard', desc: 'Fusion cannon, twin heavy rotary, apex missiles.', fit: {} },
      { name: 'Annihilator', desc: 'Sunfall annihilator and cyclone cannon with a skyfall rack.', fit: { left: 'sunfall_annihilator', right: 'cyclone_cannon', top: 'skyfall_rack' } },
      { name: 'Salvation', desc: 'Magma lance and thunder gatling with the spinal lance.', fit: { left: 'magma_lance', right: 'thunder_gatling', top: 'spinal_lance' } },
      { name: 'Wrecker', desc: 'Breach fist and cyclone cannon.', fit: { left: 'breach_fist', right: 'cyclone_cannon', top: 'barrage_launcher' } }]
  },

  // Research tree. Each node unlocks a weapon (`unlocks`) or a doctrine (`doctrine`).
  // A unit's standard weapons are always available; research adds the alternatives.
  // cost is in research points (earned from campaign victories). col/row place the card.
  RESEARCH: {
    points: { start: 3, win: 2, loss: 1, capture: 1 },
    nodes: [
      // knight arms
      { id: 'rail_rifle', unlocks: 'rail_rifle', cost: 2, req: [], col: 0, row: 0 },
      { id: 'thermal_lance', unlocks: 'thermal_lance', cost: 3, req: ['rail_rifle'], col: 1, row: 0 },
      { id: 'chain_cleaver', unlocks: 'chain_cleaver', cost: 1, req: [], col: 0, row: 1 },
      { id: 'flame_projector', unlocks: 'flame_projector', cost: 2, req: ['chain_cleaver'], col: 1, row: 1 },
      { id: 'arm_swap', doctrine: 'Arm interchange', desc: 'Knights may mount any of their arm weapons on either arm (otherwise each arm keeps its own weapon family).', cost: 2, req: ['chain_cleaver', 'rail_rifle'], col: 2, row: 0 },
      // knight carapace
      { id: 'light_las', unlocks: 'light_las', cost: 2, req: [], col: 0, row: 2 },
      { id: 'flak_pod', unlocks: 'flak_pod', cost: 1, req: ['light_las'], col: 1, row: 2 },
      { id: 'missile_rack', unlocks: 'missile_rack', cost: 3, req: ['flak_pod'], col: 2, row: 2 },
      // titan arms
      { id: 'inferno_gun', unlocks: 'inferno_gun', cost: 3, req: [], col: 3, row: 1 },
      { id: 'heavy_arc_lance', unlocks: 'heavy_arc_lance', cost: 3, req: ['thermal_lance'], col: 3, row: 0 },
      { id: 'plasma_scourge', unlocks: 'plasma_scourge', cost: 4, req: ['heavy_arc_lance'], col: 4, row: 0 },
      { id: 'fusion_cannon', unlocks: 'fusion_cannon', cost: 5, req: ['plasma_scourge'], col: 5, row: 0 },
      { id: 'quake_mortar', unlocks: 'quake_mortar', cost: 4, req: ['inferno_gun'], col: 4, row: 1 },
      { id: 'arc_lance', unlocks: 'arc_lance', cost: 2, req: ['thermal_lance'], col: 2, row: 1 },
      { id: 'crusher_claw', unlocks: 'crusher_claw', cost: 3, req: ['chain_cleaver'], col: 1, row: 3 },
      { id: 'breach_fist', unlocks: 'breach_fist', cost: 4, req: ['quake_mortar'], col: 5, row: 1 },
      { id: 'twin_heavy_rotary', unlocks: 'twin_heavy_rotary', cost: 3, req: ['quake_mortar'], col: 5, row: 2 },
      { id: 'matched_pair', doctrine: 'Matched pair', desc: 'Allows the same weapon on both arms.', cost: 3, req: ['arm_swap'], col: 3, row: 3 },
      // titan carapace and pauldrons
      { id: 'flak_battery', unlocks: 'flak_battery', cost: 2, req: ['flak_pod'], col: 2, row: 3 },
      { id: 'apex_missiles', unlocks: 'apex_missiles', cost: 4, req: ['missile_rack'], col: 3, row: 2 },
      { id: 'spinal_lance', unlocks: 'spinal_lance', cost: 6, req: ['fusion_cannon'], col: 6, row: 0 },
      { id: 'pauldron_mounts', doctrine: 'Pauldron hardpoints', desc: 'Opens the shoulder weapon slots on the Warden, the Citadel and the Colossus.', cost: 3, req: ['apex_missiles'], col: 4, row: 3 },
      { id: 'shoulder_autocannon', unlocks: 'shoulder_autocannon', cost: 1, req: ['pauldron_mounts'], col: 5, row: 3 },
      { id: 'shoulder_missiles', unlocks: 'shoulder_missiles', cost: 2, req: ['pauldron_mounts'], col: 5, row: 4 },
      { id: 'shoulder_las', unlocks: 'shoulder_las', cost: 3, req: ['shoulder_autocannon'], col: 6, row: 3 },
      // more build options: knight arms and carapace
      { id: 'pulse_impeller', unlocks: 'pulse_impeller', cost: 1, req: [], col: 0, row: 5 },
      { id: 'thunder_cannon', unlocks: 'thunder_cannon', cost: 2, req: ['pulse_impeller'], col: 1, row: 5 },
      { id: 'scorch_carronade', unlocks: 'scorch_carronade', cost: 2, req: ['thermal_lance'], col: 2, row: 5 },
      { id: 'storm_repeater', unlocks: 'storm_repeater', cost: 1, req: [], col: 0, row: 4 },
      { id: 'piston_spike', unlocks: 'piston_spike', cost: 1, req: ['chain_cleaver'], col: 0, row: 6 },
      { id: 'grapple_claw', unlocks: 'grapple_claw', cost: 2, req: ['piston_spike'], col: 1, row: 6 },
      { id: 'reaver_axe', unlocks: 'reaver_axe', cost: 2, req: ['piston_spike'], col: 2, row: 6 },
      { id: 'bastion_shield', unlocks: 'bastion_shield', cost: 2, req: ['chain_cleaver'], col: 1, row: 4 },
      { id: 'charge_lance', unlocks: 'charge_lance', cost: 3, req: ['bastion_shield'], col: 2, row: 4 },
      // more build options: titan arms and carapace
      { id: 'hammer_revolver', unlocks: 'hammer_revolver', cost: 2, req: [], col: 3, row: 5 },
      { id: 'twin_las_destructor', unlocks: 'twin_las_destructor', cost: 3, req: ['arc_lance'], col: 3, row: 4 },
      { id: 'pile_driver', unlocks: 'pile_driver', cost: 2, req: ['hammer_revolver'], col: 3, row: 6 },
      { id: 'thunder_gatling', unlocks: 'thunder_gatling', cost: 3, req: ['hammer_revolver'], col: 4, row: 5 },
      { id: 'burst_laser', unlocks: 'burst_laser', cost: 3, req: ['twin_las_destructor'], col: 4, row: 4 },
      { id: 'magma_lance', unlocks: 'magma_lance', cost: 5, req: ['burst_laser'], col: 5, row: 5 },
      { id: 'barrage_launcher', unlocks: 'barrage_launcher', cost: 3, req: ['apex_missiles'], col: 4, row: 6 },
      { id: 'cyclone_cannon', unlocks: 'cyclone_cannon', cost: 4, req: ['thunder_gatling'], col: 5, row: 6 },
      { id: 'sunfall_annihilator', unlocks: 'sunfall_annihilator', cost: 6, req: ['magma_lance'], col: 6, row: 5 },
      { id: 'skyfall_rack', unlocks: 'skyfall_rack', cost: 5, req: ['barrage_launcher'], col: 6, row: 6 }
    ]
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
