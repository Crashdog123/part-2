// =====================================================================
//  GAME DATA  (edit this file to add your own units)
//  ---------------------------------------------------------------------
//  Every unit below is a PLACEHOLDER. Replace or add entries in `units`
//  and the UI picks them up automatically: requisition list, unit panel,
//  portraits, stats and ability grid.
//
//  Unit fields
//    id        unique key, no spaces
//    name      display name
//    theater   'ground' or 'space'
//    cls       silhouette used on the map and portrait:
//              ground: infantry | vehicle | walker | artillery
//              space:  fighter  | corvette | frigate | cruiser | carrier
//    role      short role line shown in the unit panel
//    cost      { credits, alloys, fuel }   (any can be 0)
//    cmd       command points the unit uses (unit cap)
//    build     seconds to arrive after you deploy it
//    stats     hp, armor, pen (armor piercing), damage, reload (s),
//              range (px), sight (px), speed (px/s), size (map radius),
//              men (infantry / fighter wings only: models in the group)
//    weapons   display text only
//    abilities ids from `abilities` below (max 8 per unit)
//
//  Ability effects: speed | shield | heal | smoke | area | spawn
// =====================================================================
window.GAME_DATA = {
  factions: {
    player: { name: 'Placeholder Faction A', color: '#4fb8ff' },
    enemy:  { name: 'Placeholder Faction B', color: '#ff5a4e' }
  },

  // Factions offered in the campaign setup (placeholders: rename and recolour freely)
  factionList: [
    { name: 'Placeholder Faction A', color: '#4fb8ff' },
    { name: 'Placeholder Faction B', color: '#ff5a4e' },
    { name: 'Placeholder Faction C', color: '#b48cff' },
    { name: 'Placeholder Faction D', color: '#f0a04e' },
    { name: 'Placeholder Faction E', color: '#6fdc8c' },
    { name: 'Placeholder Faction F', color: '#e8d870' },
    // the alien swarm: an AI-only faction, never picked by the player
    { name: 'The Gnawing Tide', color: '#d9468f', swarm: true }
  ],

  resources: [
    { id: 'credits', name: 'Credits', start: 2600, base: 6, perPoint: 4, color: '#f0c75e' },
    { id: 'alloys',  name: 'Alloys',  start: 700,  base: 2, perPoint: 2, color: '#a8c3d6' },
    { id: 'fuel',    name: 'Fuel',    start: 520,  base: 1, perPoint: 2, color: '#7ed6a5' }
  ],
  commandCap: 40,
  // command available in a battle: quick battles use `quick`; in a conquest it is base + perShip for
  // every ship present (capped at max), for each side
  battleCap: { quick: 140, base: 40, perShip: 25, max: 220 },

  // Galaxy campaign rules (all editable)
  // Paint schemes. Each ship's detachment gets one livery (primary, secondary and
  // trim colour); each unit rolls its own pattern when recruited and keeps it.
  // Player primaries avoid reds so enemies (red family) stay easy to tell apart.
  liveries: {
    primary:   ['#3d6fb0', '#2f7d6b', '#56713a', '#7d858d', '#b8a47a', '#5b4a8a', '#d9dde0', '#2c323a', '#b98a2a', '#3a8fb7', '#40566e', '#6b7a4a'],
    secondary: ['#e8e2d0', '#d9a62e', '#1d2126', '#b8c0c8', '#e07b2e', '#4a8a3a', '#2a4f8a', '#f2f2f2'],
    trim:      ['#c3ccd3', '#d8b25a', '#e8e2d0', '#2a2e33', '#b87b4b'],
    enemyPrimary: ['#a8342c', '#8c2a3a', '#b4532a', '#7a2626'],
    patterns: ['plain', 'stripe', 'chevron', 'quarter', 'check', 'hazard', 'splinter', 'band']
  },

  campaign: {
    fleetMoves: 3,        // jumps each ship can make per turn before it is exhausted
    shipCapacity: 30,     // command points of units one ship can carry
    shipCost: 900,        // supply to commission a new ship at your HQ
    maxShips: 12,
    groundMoves: 2,       // sectors a ground unit can march per turn on a planet's surface
    // ship classes replace cargo-bay refits. cap is the command a ship carries; bomb is orbital
    // bombardments (one a turn on the planet map, one strike per battle); air is aircraft strike runs per battle
    shipClasses: {
      assault: { name: 'Assault Transport', cap: 90, cost: 900,  desc: 'Carries titans and infantry in bulk. No guns of its own.' },
      battle:  { name: 'Battleship',        cap: 45, cost: 1400, bomb: 1, desc: 'Medium transport for titans and infantry. Bombards one sector from orbit each turn, and gives an orbital strike in battle.' },
      carrier: { name: 'Carrier',           cap: 10, cost: 1100, air: 2, desc: 'Carries a small escort, but launches aircraft: two strike runs in every battle on the planet it orbits.' }
    },
    startShips: [         // starting ships, their class and the units aboard
      { name: 'Vanguard', cls: 'assault', units: ['ph_g_rifle', 'ph_g_rifle', 'ph_g_buggy', 'sd_sentry'] },
      { name: 'Bastion',  cls: 'battle',  units: ['ph_g_rifle', 'ph_g_buggy'] }
    ],
    // troops standing on your Home World from the start, so a raid has to land and fight for it
    homeGarrison: ['ph_g_rifle', 'ph_g_rifle', 'ph_g_rifle', 'ph_g_aainf', 'ph_g_tank', 'ph_g_aa', 'ph_g_td'],
    // the second starting ship; the first carries the titan cohort chosen at setup
    startMix: ['ph_g_rifle', 'ph_g_rifle', 'ph_g_rifle', 'ph_g_tank', 'ph_g_tank', 'ph_g_td', 'ph_g_buggy'],
    shipNames: ['Lance', 'Warden', 'Talon', 'Harrow', 'Aegis', 'Corsair', 'Sentinel', 'Halberd']
  },

  abilities: {
    // Fixed orders (always in the top row of the grid)
    move:   { name: 'Move',          icon: 'move',   order: true, target: 'point', desc: 'Move to a location. Right-click the map does the same.' },
    attack: { name: 'Attack move',   icon: 'attack', order: true, target: 'point', desc: 'Move, engaging any enemy met on the way.' },
    stop:   { name: 'Stop',          icon: 'stop',   order: true, desc: 'Cancel current orders.' },
    hold:   { name: 'Hold position', icon: 'hold',   order: true, toggle: true, desc: 'Do not chase targets. Fire only at what is in range.' },
    form:   { name: 'Formation', icon: 'form', desc: 'Group the selection into a formation (also X). It moves as one block at the pace of its slowest unit. Press again to swap between small units in front (screening the big ones) and small units behind (big units lead the push). A third press breaks the formation.' },
    cohort: { name: 'Form cohort', icon: 'cohort', desc: 'Bind the selected walkers into a cohort if they fit one (also C). Select a whole cohort and press again to break it up.' },
    direct: { name: 'Direct control', icon: 'direct', desc: 'Take the controls of one walker or tank (also G). W/S drive, A/D turn, the mouse aims, left click fires the arms or main gun, right click fires carapace and shoulder weapons or the coaxial gun, number keys use abilities. G or Esc hands it back.' },

    // Ground abilities (placeholders)
    sprint:   { name: 'Sprint',          icon: 'speed',  effect: 'speed',  mult: 1.8, dur: 6,  cd: 25, desc: 'Move 80% faster for 6 s.' },
    // fleet support in campaign battles: not unit abilities; called from the side panel
    airlift:  { name: 'Airlift',         icon: 'lift', effect: 'airlift', target: 'point', range: 3000, cd: 80, desc: 'A dropship flies in, picks the walker up and sets it down at the target. Out of reach of ground fire in the air, but anti-air can shoot the dropship down.' },
    orbital:  { name: 'Orbital strike',  icon: 'area', effect: 'orbital', target: 'point', support: true, radius: 150, dmg: 340, delay: 3, cd: 60, desc: 'A battleship in orbit fires on the area after 3 s. It hits everything there, your own units too.' },
    airstrike:{ name: 'Air strike run',  icon: 'area', effect: 'air', target: 'point', support: true, radius: 55, dmg: 150, bombs: 7, len: 420, delay: 2.5, cd: 35, desc: 'Carrier aircraft fly over the target from your side of the field and drop a line of bombs across it. Enemies only.' },
    artillery:{ name: 'Artillery barrage', icon: 'shells', effect: 'shells', target: 'point', support: true, radius: 210, groups: 3, shells: 5, spread: 70, dmg: 120, delay: 4, cd: 40, desc: 'Guns behind your lines shell the area: three groups of five shells over about 8 s. Shells hit everything, your own units too, and leave craters that infantry can shelter in.' },
    landzone: { name: 'Landing zone', icon: 'lift', target: 'point', radius: 70, desc: 'Pick where the dropship sets the reinforcements down. Anywhere on the map, but enemy flak can shoot it down on the way in. Esc lands them by your HQ.' },
    callin:   { name: 'Landing zone', icon: 'lift', target: 'point', support: true, radius: 60, desc: 'Pick where the gunship sets the reinforcements down.' },
    // fortifications: infantry dig them; no limit and no upkeep. Anyone can use them, so they outlast the side that dug them.
    trench:   { name: 'Dig trench', icon: 'trench', effect: 'dig', fort: 'trench', target: 'point', range: 6, build: 10, cd: 2, desc: 'Walk to the spot and dig a 40 m firing trench facing the enemy (10 s, faster with a full squad). Infantry in a trench take half damage. Vehicles crossing one slow down; titans step over. Trenches stay on this battlefield for later battles.' },
    bunker:   { name: 'Build bunker', icon: 'bunker', effect: 'dig', fort: 'bunker', target: 'point', range: 6, build: 18, cd: 2, desc: 'Pour a concrete bunker (18 s). A tank or vehicle parked in it is hull-down and takes 40% less damage; infantry in it take 55% less. Heavy blasts wear it down, and titans flatten it by walking through.' },
    bombard:  { name: 'Siege salvo', icon: 'shells', effect: 'shells', target: 'point', range: 1800, radius: 140, groups: 1, shells: 5, spread: 80, dmg: 150, delay: 3, cd: 45, desc: 'The titan fires as artillery: five heavy shells land around the target after 3 s, out to 1800 m-scale range. Hits everything in the area.' },
    smoke:    { name: 'Smoke screen',    icon: 'smoke',  effect: 'smoke',  target: 'point', range: 320, radius: 90, dur: 15, cd: 40, desc: 'Smoke cloud that halves enemy accuracy inside it.' },
    grenade:  { name: 'Grenade volley',  icon: 'area',   effect: 'area',   target: 'point', range: 180, radius: 55, dmg: 70, delay: 0.8, cd: 20, desc: 'Short-range area damage.' },
    repair:   { name: 'Field repair',    icon: 'heal',   effect: 'heal',   amount: 0.35, cd: 45, desc: 'Restore 35% health.' },
    hunker:   { name: 'Hunker down',     icon: 'shield', effect: 'shield', dur: 8, cd: 35, desc: 'Take half damage for 8 s.' },
    barrage:  { name: 'Barrage',         icon: 'area',   effect: 'area',   target: 'point', range: 950, radius: 120, dmg: 110, delay: 2.5, cd: 50, desc: 'Long-range artillery strike after a 2.5 s delay.' },
    salvo:    { name: 'Missile salvo',   icon: 'area',   effect: 'area',   target: 'point', range: 620, radius: 90, dmg: 120, delay: 1.2, cd: 35, desc: 'Carapace missiles strike an area after 1.2 s.' },
    vent:     { name: 'Vent reactor',    icon: 'emp',    effect: 'vent',   cd: 25, desc: 'Dump all reactor heat at once. The ward shield drops and must recharge.' },
    overdrive:{ name: 'Overdrive',       icon: 'speed',  effect: 'speed',  mult: 1.5, dur: 5,  cd: 30, desc: 'Engine boost for 5 s.' },

    // Space abilities (placeholders)
    afterburner: { name: 'Afterburner',   icon: 'speed',  effect: 'speed',  mult: 2.2, dur: 4, cd: 20, desc: 'Burst of speed for 4 s.' },
    deflector:   { name: 'Deflector',     icon: 'shield', effect: 'shield', dur: 10, cd: 40, desc: 'Take half damage for 10 s.' },
    torpedo:     { name: 'Torpedo salvo', icon: 'area',   effect: 'area',   target: 'point', range: 520, radius: 70, dmg: 140, delay: 1.5, cd: 30, desc: 'Heavy area damage after 1.5 s.' },
    emp:         { name: 'Ion pulse',     icon: 'emp',    effect: 'area',   target: 'point', range: 420, radius: 110, dmg: 25, slow: 0.4, delay: 0.5, cd: 45, desc: 'Light damage and slows enemies for 6 s.' },
    damagectl:   { name: 'Damage control',icon: 'heal',   effect: 'heal',   amount: 0.3, cd: 50, desc: 'Restore 30% hull.' },
    brood:       { name: 'Birth brood', icon: 'spawn', effect: 'spawn', spawn: 'sw_skitter', cd: 45, desc: 'Disgorges a fresh Skitter Brood.' },
    burrow:      { name: 'Burrow', icon: 'burrow', effect: 'burrow', target: 'point', range: 1600, cd: 70, desc: 'Dives underground and tunnels to the target, unseen and untouchable, then bursts out in a blast that throws nearby enemies about.' },
    scramble:    { name: 'Launch wing',   icon: 'spawn',  effect: 'spawn',  spawn: 'ph_s_fighter', cd: 60, desc: 'Launch a free interceptor wing.' }
  },

  units: [
    // ---------------- GROUND (placeholders) ----------------
    { id: 'ph_g_rifle', name: 'PH Rifle Squad', theater: 'ground', cls: 'infantry', role: 'Line infantry',
      cost: { credits: 120, alloys: 0, fuel: 0 }, cmd: 2, build: 4,
      stats: { hp: 200, armor: 0, pen: 5, damage: 14, reload: 1.1, range: 170, sight: 260, speed: 38, size: 9, men: 6 },
      weapons: ['Placeholder rifle ×6', 'Placeholder grenades'], abilities: ['sprint', 'grenade', 'smoke', 'trench', 'bunker'] },
    { id: 'ph_g_buggy', name: 'PH Recon Buggy', theater: 'ground', cls: 'vehicle', role: 'Fast scout',
      cost: { credits: 160, alloys: 20, fuel: 30 }, cmd: 2, build: 5,
      stats: { hp: 180, armor: 6, pen: 10, damage: 12, reload: 0.5, range: 190, sight: 380, speed: 95, size: 7 },
      weapons: ['Placeholder light gun'], abilities: ['overdrive', 'smoke'] },
    { id: 'ph_g_tank', name: 'PH Battle Tank', theater: 'ground', cls: 'tank', role: 'Main battle tank',
      cost: { credits: 420, alloys: 140, fuel: 90 }, cmd: 5, build: 10,
      stats: { hp: 1300, armor: 45, pen: 80, damage: 85, reload: 3, range: 340, sight: 320, speed: 44, size: 11 },
      guns: ['tank_cannon', 'coax_mg'],
      weapons: ['Placeholder tank cannon', 'Placeholder coaxial machine gun'], abilities: ['overdrive', 'smoke', 'repair'] },
    { id: 'ph_g_td', name: 'PH Lancer Tank Destroyer', theater: 'ground', cls: 'tank', look: 'td', casemate: 1, role: 'Tank and titan hunter',
      cost: { credits: 400, alloys: 130, fuel: 70 }, cmd: 5, build: 11,
      stats: { hp: 1000, armor: 55, pen: 150, damage: 260, reload: 5, range: 460, sight: 300, speed: 40, size: 11 },
      guns: ['lance_gun'],
      weapons: ['Placeholder long lance gun (fixed mount: the hull turns to aim)'], abilities: ['hunker', 'smoke', 'repair'] },
    { id: 'ph_g_hvy', name: 'PH Siege Breaker', theater: 'ground', cls: 'tank', look: 'heavy', role: 'Super-heavy tank',
      cost: { credits: 700, alloys: 260, fuel: 140 }, cmd: 7, build: 14,
      stats: { hp: 2400, armor: 70, pen: 135, damage: 190, reload: 4, range: 400, sight: 300, speed: 30, size: 14 },
      guns: ['breaker_cannon', 'coax_mg'],
      weapons: ['Placeholder breaker cannon', 'Placeholder coaxial machine gun'], abilities: ['hunker', 'smoke', 'repair'] },
    { id: 'ph_g_msl', name: 'PH Hunter Missile Carrier', theater: 'ground', cls: 'tank', look: 'msl', role: 'Shield-breaking missile tank',
      cost: { credits: 340, alloys: 90, fuel: 80 }, cmd: 4, build: 9,
      stats: { hp: 800, armor: 30, pen: 120, damage: 120, reload: 6, range: 520, sight: 300, speed: 48, size: 10 },
      guns: ['hunter_missiles'],
      weapons: ['Placeholder hunter missiles (triple damage to ward shields, 12 volleys)'], abilities: ['overdrive', 'smoke'] },
    { id: 'ph_g_charge', name: 'PH Sunderer Charge Tank', theater: 'ground', cls: 'tank', look: 'charge', role: 'Charged anti-titan cannon',
      cost: { credits: 640, alloys: 230, fuel: 90 }, cmd: 6, build: 13,
      stats: { hp: 1300, armor: 55, pen: 260, damage: 1300, reload: 10, range: 560, sight: 300, speed: 34, size: 12 },
      guns: ['charge_cannon', 'coax_mg'],
      weapons: ['Placeholder charge cannon (must sit still 3 s to charge; +50% against titans)', 'Placeholder coaxial machine gun'], abilities: ['hunker', 'smoke', 'repair'] },
    { id: 'ph_g_aa', name: 'PH Skyguard Flak Tank', theater: 'ground', cls: 'tank', look: 'aa', role: 'Anti-air, shoots down jets and dropships',
      cost: { credits: 340, alloys: 90, fuel: 80 }, cmd: 4, build: 8,
      stats: { hp: 1100, armor: 40, pen: 30, damage: 22, reload: 1.2, range: 420, sight: 460, speed: 44, size: 11 },
      guns: ['flak_quad', 'coax_mg'],
      weapons: ['Placeholder quad flak autocannons', 'Placeholder coaxial machine gun'], abilities: ['smoke', 'repair'] },
    { id: 'ph_g_aainf', name: 'PH Flak Team', theater: 'ground', cls: 'infantry', role: 'Anti-air infantry with sky launchers',
      cost: { credits: 160, alloys: 20, fuel: 0 }, cmd: 2, build: 5,
      stats: { hp: 150, armor: 0, pen: 25, damage: 40, reload: 2.4, range: 340, sight: 320, speed: 34, size: 9, men: 3 },
      guns: ['flak_launcher'],
      weapons: ['Placeholder sky launchers ×3'], abilities: ['sprint', 'smoke', 'trench'] },
    { id: 'ph_g_flame', name: 'PH Pyre Flame Tank', theater: 'ground', cls: 'tank', look: 'flame', role: 'Close assault, clears infantry',
      cost: { credits: 380, alloys: 110, fuel: 100 }, cmd: 5, build: 9,
      stats: { hp: 1400, armor: 50, pen: 25, damage: 30, reload: 1.4, range: 150, sight: 280, speed: 46, size: 11 },
      guns: ['pyre_flamer', 'coax_mg'],
      weapons: ['Placeholder twin pyre flamers', 'Placeholder coaxial machine gun'], abilities: ['overdrive', 'smoke', 'repair'] },
    { id: 'ph_g_assault', name: 'PH Rampart Assault Tank', theater: 'ground', cls: 'tank', look: 'assault', role: 'Bunker and building buster',
      cost: { credits: 520, alloys: 180, fuel: 100 }, cmd: 6, build: 12,
      stats: { hp: 1800, armor: 65, pen: 120, damage: 320, reload: 4.5, range: 240, sight: 280, speed: 34, size: 12 },
      guns: ['demolisher_gun', 'coax_mg'],
      weapons: ['Placeholder demolition gun (huge blast, short range)', 'Placeholder coaxial machine gun'], abilities: ['hunker', 'smoke', 'repair'] },
    { id: 'ph_g_super', name: 'PH Monolith Super-Heavy', theater: 'ground', cls: 'tank', look: 'super', role: 'Super-heavy tank, duels titans',
      cost: { credits: 1500, alloys: 600, fuel: 260 }, cmd: 12, build: 20,
      stats: { hp: 5200, armor: 85, pen: 190, damage: 600, reload: 6, range: 600, sight: 320, speed: 22, size: 18 },
      guns: ['colossus_cannon', 'sponson_las', 'sponson_las'],
      weapons: ['Placeholder colossus cannon', 'Placeholder twin sponson lasers'], abilities: ['hunker', 'smoke', 'repair'] },
    { id: 'ph_g_arty', name: 'PH Field Artillery', theater: 'ground', cls: 'artillery', role: 'Indirect fire',
      cost: { credits: 300, alloys: 80, fuel: 40 }, cmd: 4, build: 8,
      stats: { hp: 260, armor: 8, pen: 30, damage: 60, reload: 4.5, range: 420, sight: 220, speed: 28, size: 8 },
      weapons: ['Placeholder howitzer'], abilities: ['barrage', 'hunker'] },

    // ---------------- THE GNAWING TIDE (alien swarm, AI only) ----------------
    // Original creatures: cheap, fast and mostly melee, so trenches, bunkers and massed infantry fire matter.
    // Wounded swarm creatures knit back together when left alone. `swarm: 1` keeps them out of every human list.
    { id: 'sw_skitter', name: 'Skitter Brood', theater: 'ground', cls: 'brood', swarm: 1, role: 'Fast swarm of clawed hunters',
      cost: { credits: 70, alloys: 0, fuel: 0 }, cmd: 2, build: 3, guns: ['rend_claws'],
      stats: { hp: 240, armor: 0, pen: 22, damage: 42, reload: .9, range: 22, sight: 280, speed: 64, size: 10, men: 12 },
      weapons: ['Rending claws'], abilities: [] },
    { id: 'sw_spitter', name: 'Spitter Brood', theater: 'ground', cls: 'brood', look: 'spit', swarm: 1, role: 'Acid-spitting swarm',
      cost: { credits: 90, alloys: 0, fuel: 0 }, cmd: 2, build: 3, guns: ['acid_spit'],
      stats: { hp: 200, armor: 0, pen: 32, damage: 34, reload: 1.6, range: 230, sight: 280, speed: 50, size: 10, men: 8 },
      weapons: ['Acid spit'], abilities: [] },
    { id: 'sw_ravager', name: 'Ravager Beast', theater: 'ground', cls: 'beast', swarm: 1, role: 'Armoured shock beast that cuts open tanks',
      cost: { credits: 380, alloys: 0, fuel: 0 }, cmd: 5, build: 6, guns: ['bone_scythes'],
      stats: { hp: 1500, armor: 34, pen: 75, damage: 124, reload: 1.4, range: 34, sight: 300, speed: 54, size: 12 },
      weapons: ['Bone scythes'], abilities: [] },
    { id: 'sw_bile', name: 'Bile Hulk', theater: 'ground', cls: 'artillery', look: 'bile', swarm: 1, role: 'Living artillery',
      cost: { credits: 300, alloys: 0, fuel: 0 }, cmd: 4, build: 6, guns: ['bile_mortar'],
      stats: { hp: 900, armor: 12, pen: 30, damage: 70, reload: 5, range: 640, sight: 260, speed: 30, size: 11 },
      weapons: ['Bile mortar'], abilities: [] },
    // swarm bio-titans: rare, huge, and they lead the last waves
    { id: 'sw_behemoth', name: 'Maw Behemoth', theater: 'ground', cls: 'beast', look: 'behemoth', swarm: 1, role: 'Bio-titan: a crushing maw that births skitters',
      cost: { credits: 2600, alloys: 0, fuel: 0 }, cmd: 18, build: 24, guns: ['maw_mandibles', 'acid_torrent'],
      stats: { hp: 9000, armor: 70, pen: 140, damage: 480, reload: 1.8, range: 300, sight: 420, speed: 20, size: 30 },
      weapons: ['Crushing mandibles', 'Acid torrent'], abilities: ['brood'] },
    { id: 'sw_sporecol', name: 'Spore Colossus', theater: 'ground', cls: 'beast', look: 'sporecol', swarm: 1, role: 'Bio-titan: living siege artillery',
      cost: { credits: 2800, alloys: 0, fuel: 0 }, cmd: 20, build: 26, guns: ['spore_mortar', 'bone_scythes'],
      stats: { hp: 8000, armor: 65, pen: 75, damage: 270, reload: 6, range: 950, sight: 460, speed: 14, size: 34 },
      weapons: ['Spore mortar', 'Bone scythes'], abilities: ['brood'] },
    { id: 'sw_tunneler', name: 'Tunneler Worm', theater: 'ground', cls: 'beast', look: 'worm', swarm: 1, rare: 1, role: 'Burrowing horror: rare and costly',
      cost: { credits: 900, alloys: 0, fuel: 0 }, cmd: 9, build: 10, guns: ['tunnel_maw'],
      stats: { hp: 2600, armor: 40, pen: 95, damage: 150, reload: 2, range: 28, sight: 280, speed: 46, size: 14 },
      weapons: ['Grinding maw'], abilities: ['burrow'] },

    // ---------------- ASSAULT GUNSHIP (battle only) ----------------
    // Brings units called in with requisition down to a landing zone you pick when attacking, then stays
    // on station under your control. Not bought or kept in the campaign: theater 'air' keeps it out of every list.
    { id: 'gs_vulture', name: 'Vulture Assault Gunship', theater: 'air', cls: 'gunship', fly: 1, role: 'Armed dropship: carries call-ins, then flies close support',
      cost: { credits: 0, alloys: 0, fuel: 0 }, cmd: 0, build: 0, guns: ['gunship_rotary', 'gunship_rockets'],
      stats: { hp: 900, armor: 30, pen: 40, damage: 72, reload: 1.3, range: 380, sight: 460, speed: 150, size: 14 },
      weapons: ['Nose rotary cannon', 'Wing rocket pods (10 volleys)'], abilities: ['overdrive'] },

    // ---------------- STRIDER WAR-WALKERS (custom) ----------------
    // Original bipedal walkers in four weight classes, drawn by sprites.js.
    // Scale: size is the unit's radius in map pixels, at roughly 3.2 px per metre.
    // A soldier is drawn about 0.8 m (2.6 px) across, a buggy about 5 m, a Sentry
    // about 6 m wide, a Bulwark or Tempest about 8 m, the Jackal scout titan about
    // 12 m, the Warden battle titan about 16 m, the Citadel siege titan about 21 m and the Colossus Warframe about 25 m
    // wide (30 m+ tall), roughly three times a knight.
    { id: 'sd_sentry', name: 'Sentry Strider', theater: 'ground', cls: 'strider_l', role: 'Light war-walker',
      cost: { credits: 340, alloys: 100, fuel: 40 }, cmd: 5, build: 8,
      stats: { hp: 700, armor: 25, pen: 40, damage: 30, reload: 0.9, range: 240, sight: 330, speed: 50, size: 11 },
      weapons: ['Twin autocannon arm', 'Shock blade arm', 'Carapace sensor mast'], abilities: ['overdrive', 'smoke', 'repair', 'vent'] },
    { id: 'sd_hound', name: 'Hound Assault Strider', theater: 'ground', cls: 'strider_a', role: 'Small, fast assault walker: burns out trenches and bunkers',
      cost: { credits: 240, alloys: 70, fuel: 30 }, cmd: 3, build: 6,
      stats: { hp: 480, armor: 20, pen: 35, damage: 40, reload: 1.2, range: 150, sight: 300, speed: 64, size: 8 },
      weapons: ['Flame projector arm', 'Piston spike arm'], abilities: ['overdrive', 'smoke', 'repair', 'vent'] },
    { id: 'sd_bulwark', name: 'Bulwark Strider', theater: 'ground', cls: 'strider_m', role: 'Line war-walker',
      cost: { credits: 520, alloys: 180, fuel: 60 }, cmd: 7, build: 11,
      stats: { hp: 1150, armor: 40, pen: 60, damage: 70, reload: 2.2, range: 300, sight: 300, speed: 36, size: 13 },
      weapons: ['Siege cannon arm', 'Rotary cannon arm', 'Twin carapace stubbers'], abilities: ['hunker', 'smoke', 'repair', 'vent'] },
    { id: 'sd_tempest', name: 'Tempest Strider', theater: 'ground', cls: 'strider_r', role: 'Missile war-walker',
      cost: { credits: 600, alloys: 220, fuel: 80 }, cmd: 8, build: 12,
      stats: { hp: 1050, armor: 35, pen: 45, damage: 55, reload: 1.6, range: 340, sight: 330, speed: 36, size: 13 },
      weapons: ['Siege cannon arm', 'Rotary cannon arm', 'Six-cell carapace missile rack'], abilities: ['salvo', 'hunker', 'repair', 'vent'] },
    { id: 'sd_jackal', name: 'Jackal Hunter-Frame', theater: 'ground', cls: 'huntframe', role: 'Scout titan',
      cost: { credits: 1100, alloys: 400, fuel: 160 }, cmd: 10, build: 16,
      stats: { hp: 2600, armor: 50, pen: 70, damage: 60, reload: 1.0, range: 360, sight: 520, speed: 46, size: 19 },
      weapons: ['Arc lance arm', 'Rotary cannon arm'], abilities: ['airlift', 'overdrive', 'smoke', 'repair', 'vent'] },
    { id: 'sd_warden', name: 'Warden Battle-Frame', theater: 'ground', cls: 'battleframe', role: 'Battle titan',
      cost: { credits: 1700, alloys: 650, fuel: 250 }, cmd: 13, build: 20,
      stats: { hp: 4400, armor: 70, pen: 90, damage: 120, reload: 2.2, range: 460, sight: 420, speed: 24, size: 26 },
      weapons: ['Heavy arc lance arm', 'Heavy rotary cannon arm', 'Twin carapace las-turret'], abilities: ['airlift', 'bombard', 'hunker', 'repair', 'vent'] },
    { id: 'sd_citadel', name: 'Citadel Siege-Frame', theater: 'ground', cls: 'siegeframe', role: 'Siege titan',
      cost: { credits: 2000, alloys: 760, fuel: 300 }, cmd: 15, build: 22,
      stats: { hp: 5400, armor: 75, pen: 90, damage: 140, reload: 2.6, range: 720, sight: 440, speed: 15, size: 33 },
      weapons: ['Grand siege bombard', 'Plasma scourge arm', 'Heavy rotary cannon arm'], abilities: ['airlift', 'bombard', 'hunker', 'repair', 'vent'] },
    { id: 'sd_warframe', name: 'Colossus Warframe', theater: 'ground', cls: 'warframe', role: 'Super-heavy war-walker',
      cost: { credits: 2400, alloys: 900, fuel: 350 }, cmd: 16, build: 24,
      stats: { hp: 6500, armor: 80, pen: 100, damage: 160, reload: 2.6, range: 520, sight: 460, speed: 14, size: 40 },
      weapons: ['Fusion cannon arm', 'Twin heavy rotary arm', 'Nine-cell apex missile pod'], abilities: ['airlift', 'salvo', 'bombard', 'hunker', 'repair'] },
    // the largest walker: a walking fortress with a bastion tower on its back. Too heavy to airlift; it walks in.
    { id: 'sd_monarch', name: 'Monarch Ascendant-Frame', theater: 'ground', cls: 'ascendframe', role: 'Apex titan: a walking fortress',
      cost: { credits: 4200, alloys: 1600, fuel: 600 }, cmd: 26, build: 34,
      stats: { hp: 12000, armor: 95, pen: 170, damage: 300, reload: 3, range: 700, sight: 520, speed: 10, size: 56 },
      weapons: ['Sunfire cannon arm', 'Doom gatling arm', 'Bastion-tower batteries', 'Pauldron las and missiles'], abilities: ['bombard', 'hunker', 'repair', 'vent'] },

    // ---------------- SPACE (placeholders, not used right now) ----------------
    // All battles are land battles for now, so these never appear in game.
    // Keep or delete them; they are here in case orbital play returns.
    { id: 'ph_s_fighter', name: 'PH Interceptor Wing', theater: 'space', cls: 'fighter', role: 'Strike craft',
      cost: { credits: 140, alloys: 20, fuel: 40 }, cmd: 2, build: 4,
      stats: { hp: 160, armor: 0, pen: 8, damage: 10, reload: 0.4, range: 160, sight: 360, speed: 130, size: 12, men: 3 },
      weapons: ['Placeholder pulse guns ×3'], abilities: ['afterburner'] },
    { id: 'ph_s_corvette', name: 'PH Corvette', theater: 'space', cls: 'corvette', role: 'Escort',
      cost: { credits: 220, alloys: 60, fuel: 40 }, cmd: 3, build: 6,
      stats: { hp: 360, armor: 10, pen: 15, damage: 18, reload: 0.7, range: 220, sight: 340, speed: 85, size: 13 },
      weapons: ['Placeholder flak battery'], abilities: ['afterburner', 'emp'] },
    { id: 'ph_s_frigate', name: 'PH Frigate', theater: 'space', cls: 'frigate', role: 'Line ship',
      cost: { credits: 400, alloys: 140, fuel: 60 }, cmd: 5, build: 9,
      stats: { hp: 900, armor: 30, pen: 40, damage: 55, reload: 2.0, range: 320, sight: 360, speed: 52, size: 20 },
      weapons: ['Placeholder rail battery', 'Placeholder point defence'], abilities: ['torpedo', 'deflector', 'damagectl'] },
    { id: 'ph_s_cruiser', name: 'PH Heavy Cruiser', theater: 'space', cls: 'cruiser', role: 'Capital ship',
      cost: { credits: 750, alloys: 300, fuel: 120 }, cmd: 9, build: 14,
      stats: { hp: 1800, armor: 55, pen: 60, damage: 95, reload: 2.6, range: 380, sight: 400, speed: 34, size: 28 },
      weapons: ['Placeholder heavy turret ×3', 'Placeholder torpedo tubes'], abilities: ['torpedo', 'deflector', 'emp', 'damagectl'] },
    { id: 'ph_s_carrier', name: 'PH Carrier', theater: 'space', cls: 'carrier', role: 'Fleet carrier',
      cost: { credits: 650, alloys: 220, fuel: 160 }, cmd: 8, build: 13,
      stats: { hp: 1500, armor: 35, pen: 20, damage: 20, reload: 0.8, range: 240, sight: 460, speed: 30, size: 30 },
      weapons: ['Placeholder point defence ×4', 'Hangar: interceptor wings'], abilities: ['scramble', 'deflector', 'damagectl'] }
  ],

  // Starting forces and enemy garrisons per theater (unit ids)
  // Cohorts: walkers bound into one fighting formation (an original take on titan maniples).
  // A cohort needs its leader (if any) plus enough wing walkers, matched by silhouette class.
  // Members within linkRange of the leader share the cohort's bonus. Below min members it breaks.
  // Titan legions: chosen when a conquest starts. Each offers its own cohorts, and its ability applies to
  // every unit aboard the legion's flagship (the first ship) in battle.
  legions: [
    { id: 'ferrous', name: 'Ferrous Host', color: '#9aa7b0', cohorts: ['hammer', 'bastion'], ability: 'Unbreakable', desc: 'Flagship units take 12% less damage.' },
    { id: 'storm', name: 'Storm Wardens', color: '#6fb6e8', cohorts: ['hunt', 'lance'], ability: 'Swift advance', desc: 'Flagship units move 20% faster.' },
    { id: 'cinder', name: 'Cinder Choir', color: '#e8743a', cohorts: ['hammer', 'lance'], ability: 'Purging fire', desc: 'Flagship units deal 15% more damage.' },
    { id: 'lantern', name: 'Night Lanterns', color: '#b9a0e8', cohorts: ['hunt', 'bastion'], ability: 'Far sight', desc: 'Flagship units see 25% further and gain +8% accuracy.' }
  ],
  cohorts: {
    linkRange: 280,
    discount: 0.9,   // price of a ready-made cohort, against buying the walkers one by one
    types: [
      { id: 'hammer', name: 'Hammer Cohort', short: 'HMR', lead: ['battleframe', 'siegeframe', 'warframe'], wing: ['strider_l', 'strider_m', 'strider_r'], wingN: [2, 4], bonus: 'wall',
        bonusName: 'Shield wall', desc: 'A battle titan with a knight escort. Linked members recharge ward shields 50% faster, half as long after a hit, and gain +10% accuracy on the cohort target.' },
      { id: 'hunt', name: 'Hunt Cohort', short: 'HNT', lead: ['huntframe'], wing: ['huntframe', 'strider_l'], wingN: [1, 3], bonus: 'pack',
        bonusName: 'Pack hunt', desc: 'Scout titans running with light knights. Linked members move 20% faster and gain +15% accuracy beyond short range.' },
      { id: 'bastion', name: 'Bastion Cohort', short: 'BST', lead: ['siegeframe', 'warframe'], wing: ['strider_m', 'strider_r'], wingN: [2, 3], bonus: 'bastion',
        bonusName: 'Bastion', desc: 'A siege titan screened by line knights. Linked members take 20% less damage while standing still, and strike abilities recharge 30% faster.' },
      { id: 'lance', name: 'Lance Cohort', short: 'LNC', lead: null, wing: ['strider_l', 'strider_m', 'strider_r'], wingN: [3, 5], bonus: 'lance',
        bonusName: 'Lance drill', desc: 'Three to five knights fighting as one. Linked members reload 10% faster and deal 15% more damage to the cohort target.' }
    ],
    // ready-made cohorts offered in battle requisition
    packages: [
      { tpl: 'lance', units: ['sd_sentry', 'sd_bulwark', 'sd_tempest'] },
      { tpl: 'hunt', units: ['sd_jackal', 'sd_sentry', 'sd_sentry'] },
      { tpl: 'hammer', units: ['sd_warden', 'sd_bulwark', 'sd_bulwark'] },
      { tpl: 'bastion', units: ['sd_citadel', 'sd_bulwark', 'sd_tempest'] }
    ]
  },

  scenarios: {
    ground: {
      name: 'Surface theater', points: ['Ridge', 'Depot', 'Crossing', 'Relay', 'Quarry', 'Watchtower', 'Foundry'],
      player: ['ph_g_rifle', 'ph_g_rifle', 'ph_g_rifle', 'ph_g_rifle', 'ph_g_rifle', 'ph_g_buggy', 'ph_g_buggy', 'ph_g_tank', 'ph_g_tank', 'sd_sentry', 'sd_bulwark', 'ph_g_arty'],
      enemy:  ['ph_g_rifle', 'ph_g_rifle', 'ph_g_rifle', 'ph_g_rifle', 'ph_g_rifle', 'sd_sentry', 'sd_sentry', 'sd_bulwark', 'ph_g_buggy', 'ph_g_buggy', 'ph_g_tank', 'ph_g_arty', 'ph_g_arty']
    },
    space: {
      name: 'Orbital theater', points: ['Beacon', 'Gate', 'Belt', 'Station', 'Moon', 'Wreckfield', 'Outpost'],
      player: ['ph_s_fighter', 'ph_s_corvette', 'ph_s_corvette', 'ph_s_frigate'],
      enemy:  ['ph_s_fighter', 'ph_s_fighter', 'ph_s_corvette', 'ph_s_frigate', 'ph_s_frigate', 'ph_s_cruiser']
    }
  }
};
