# part-2

Long-term space and land warfare strategy game.

## Command UI prototype (`ui/`)

A playable RTS interface shell. Open `ui/index.html` in a browser (no build step).

### Menus and galaxy campaign (`ui/menu.js`)

- **Main menu:** Home, Singleplayer, Multiplayer, Extras, Credits, Options, Exit.
- **Singleplayer:** Continue conquest, Conquest (galaxy campaign), Quick battle (land).
- **Create conquest:** name, faction and enemy pickers, difficulty, economy, campaign size, fog of war.
- **Galaxy map (turn based):** planets linked by hyperlanes between your Home World and the enemy capital. You command several ships, and each one carries its own force. Each ship has a limited number of jumps per turn (`campaign.fleetMoves`), then it is exhausted until you press End turn. Moving onto an empty or enemy-held planet takes it. Moving onto a planet with an enemy fleet forces a land battle. Enemy fleets move on their turn, take planets and attack your ships. New ships are commissioned at your Home World. Shift-click ships, or use Select all ships here, to move several together. Every ship at a planet fights in the same battle. Campaign size sets the planet count (24, 40, 60 or 80), and the map zooms with the wheel or buttons and pans by dragging.
- **Ship forces screen:** per-ship tabs and three columns. Reinforcements on the left (recruit to the reserve or straight onto the ship), the Reserve at the ship's planet in the middle, and the ship on the right. Drag cards between columns (or use the buttons): drag a reinforcement onto the reserve or ship to recruit it, and drag units between reserve and ship to load or unload them. Units load from and unload to the reserve, which is how they move between ships at the same planet. No transfers during combat. Reserves also fight if an enemy fleet reaches their planet. Resupply and Dismiss work as before, and heavier units unlock as you win.
- Battles use every unit aboard your ships at that planet against the enemy fleet's units. Survivors keep damage and kills, a ship with no survivors is lost, and a defeated force falls back one planet. Progress saves in the browser.
- Campaign rules (jumps per turn, ship capacity and cost, starting ships) are in `GAME_DATA.campaign` in `ui/units.js`.

### Battle UI (`ui/game.js`)

- **Top bar:** resources with income per minute, command points, clock, pause and menu.
- **Bottom:** minimap (click or drag to move the camera, right-click to move units), unit panel with portrait, health, weapons and stats, and a 4×3 ability grid on Q W E R / A S D F / Z X C V.
- **Squad bar:** selected unit cards (click to focus a type, Shift-click to drop one) and control groups 1–5 (Ctrl+number to assign).
- **Requisition (B):** deploy reinforcements, which arrive at HQ after their build time.
- **Pause menu (Esc):** resume, settings (speed, health bars, sight ranges, grid), controls, restart, change theater.
- Capture points A–E for income. Smoke, area strikes, boosts, shields, repairs and carrier launches all work.

### Custom units

The Strider war-walker line is the first set of custom units: **Sentry Strider** (light), **Bulwark Strider** (line), **Tempest Strider** (carapace missile rack), **Jackal Hunter-Frame** (fast scout titan), **Warden Battle-Frame** (battle titan with a carapace turret), **Citadel Siege-Frame** (siege titan with a back-mounted bombard) and **Colossus Warframe** (super-heavy). They are original top-down sprites painted in high detail by `ui/sprites.js` (plates, rivets, pistons, vents, weathering), and their stats live in `units.js`.

Unit scale is true to size at about 3.2 px per metre: a soldier is drawn about 0.8 m across (each man in a squad is a small dot, with a faint squad marker so it stays readable), a buggy about 5 m, a Sentry about 6 m, a Bulwark or Tempest about 8 m (roughly 7 times a soldier's height), the Jackal scout titan about 12 m, the Warden battle titan about 16 m, the Citadel siege titan about 21 m, and the Colossus Warframe about 25 m wide, roughly three times a knight. Battle zoom now goes to 4x.

Paint schemes: every ship has its own livery (primary, secondary and trim colours from `liveries` in `units.js`). Each unit rolls a pattern when recruited (plain, stripe, chevrons, quartered, checks, hazard bands, splinter camo or centre band), takes the livery of the first ship it serves on, and keeps both for good, even after moving ships. New ships get a fresh livery. The paint shows in battle, on the ship forces screen (with swatches) and as samples in the codex.

Weapons and damage rules live in `ui/weapons.js` (original rules, inspired by tabletop titan games but translated to real time):
- **Ward shields** soak every hit until they collapse, then recharge after a few seconds without being hit. Wardbreaker weapons do triple damage to them.
- **Armour zones** (head, body, legs) each have their own armour. Damage builds up per zone into criticals: sensors hit (worse accuracy), reactor breached (more heat, slower venting) or actuators hit (slower).
- **Reactor heat** builds as heavy weapons fire. Above 75% the walker strains (slower reloads); at 100% it overloads, takes damage and its guns go quiet. The new Vent reactor ability dumps all heat but drops the shield.
- **Weapons** have short and long range bands with their own accuracy, shots per volley, damage, penetration, heat and traits (Storm, Blast, Searing, Wardbreaker, Precise, Shred, Limited, Melee).
- **Loadouts** are fixed when a walker is bought, except the Colossus Warframe, which can be refitted on the ship forces screen out of combat (arm: fusion cannon, twin heavy rotary, quake mortar or breach fist; carapace: apex missiles, spinal lance or flak battery). The refit shows on its sprite.
- **Research tree** (Research button on the galaxy map and ship screen): walker weapons and doctrines are unlocked with research points, earned from battles (2 for a win, 1 for a loss). Nodes link to their prerequisites; pick several, see the total cost, then Research selected (or Unselect all). Doctrines unlock combinations: Arm interchange (any researched arm weapon on any walker of the right class), Matched pair (the same weapon on both arms) and Pauldron hardpoints (shoulder mounts on the Warden, Citadel and Colossus).
- **Loadout menu on purchase:** buying any walker opens a loadout screen to pick each arm, the carapace mount and, once researched, the pauldron mounts, with weapon stats and a live sprite preview. Locked options show what research they need.
- **Citadel Siege-Frame:** a new original heavy siege titan (about 21 m wide), squat and broad, with a back-mounted grand siege bombard, two heavy arms and armoured pauldrons. Slow, very tough, long ranged.

### Battlefields, weather and controls
- **Maps** (`ui/terrain.js`): every battle map is generated from a seed in one of three biomes. Desert has dunes, rock outcrops, walled adobe compounds, sandbags and wrecks. Urban is a street grid of city blocks, parks, barricades and old rubble. Forest has woods, farmsteads, hedgerows and a creek. Each conquest planet gets its own biome and seed when the campaign is made, so a planet is always fought over on the same map. Buildings destroyed there stay ruined on later visits. Quick battles roll a fresh map.
- **Weather** is rolled for each battle and can turn during a long one. The options are clear, heavy rain, thick fog and dust storm, each shown as an overlay. Rain, fog and dust cut sight range and accuracy.
- **Destructible terrain**: buildings, walls, hedges, sandbags, rocks, wrecks and trees all have health and armour. Blast weapons and abilities damage everything nearby. Buildings burn as they weaken, then collapse into rubble, which still gives cover. A collapse hurts anyone sheltering against it. Titans wade through terrain and flatten it. Knights trample trees and hedges.
- **Cover and line of fire**: a hit on a small unit (infantry, light vehicles, and knights at half effect) can be soaked by cover between it and the shooter. Buildings block direct fire unless a titan is the shooter or the target. Lobbed shells and missiles fire over them. Units with orders move round a building that blocks their shot.
- **Shooting buildings**: Ctrl and right-click a building, or use Attack (W) on it, and the selection fires on it until it falls.
- **Pathfinding**: units path round buildings and walls on a navigation grid, and a collapse opens the way.
- **Direct control** of walkers and the new placeholder battle tank: press G or the wheel button. W/S drive and A/D turn. The mouse aims, within about 70° of the hull for walkers, while the tank turret turns on its own. Left click fires the arms or main gun. Right click fires the carapace and shoulder weapons or the coaxial gun. Number keys use abilities, at the cursor for aimed ones. G or Esc hands the unit back.
- **Group orders**: moves keep a formation facing the direction of travel, and the group moves at its slowest member's pace. Right-drag lays out a line formation facing away from where the units stand. Ctrl+right-click attack-moves. Hold and Stop work as before.
- **Morale**: each side starts at 100. Losing units costs morale. After the first minute, holding more capture points than the other side wears their morale down. A side at zero morale, or with no units left, loses.
- **Enemy AI**: it earns income and buys reinforcements, choosing anti-armour or anti-infantry units to counter the player's army, and fields at most one titan at a time. Its units focus fire on targets allies are already shooting. They pick targets their guns can actually hurt and prefer a clear line of fire. Infantry moves into cover. Badly damaged units fall back to the HQ for repairs. The AI defends points under capture and sends attack waves at the weakest point, with artillery following in range. It uses abilities: vent, repair, hunker, smoke when retreating, speed boosts, and area strikes on clusters. Both HQs repair nearby units that are out of combat.
- **Bigger maps**: battle maps are now 3000 × 2000 px (about 940 × 625 m), up from 2400 × 1600, with terrain density scaled to match.
- **Cohorts** (an original take on titan maniples; data in `cohorts` in `units.js`): walkers bound into one formation. Members within 280 px of the leader share a bonus, and a cohort breaks if it drops below its minimum.
  - Hammer Cohort: a battle titan plus 2–4 knights. *Shield wall*: ward shields recharge 50% faster and sooner, with +10% accuracy on the cohort target.
  - Hunt Cohort: a Jackal plus 1–3 Jackals or Sentries. *Pack hunt*: +20% speed and +15% accuracy beyond short range.
  - Bastion Cohort: a Citadel or Colossus plus 2–3 Bulwarks or Tempests. *Bastion*: 20% less damage while standing still, and strike abilities recharge 30% faster.
  - Lance Cohort: 3–5 knights. *Lance drill*: 10% faster reloads and 15% more damage on the cohort target.
  - Deployment works three ways. On the ship screen, Form cohorts binds the walkers aboard, and they deploy side by side in battle. In battle, requisition sells ready-made cohorts 10% cheaper, which arrive together and take the next free control group. The C key (or the grid button) binds or breaks up selected walkers.
  - Clicking a member selects its whole cohort (Alt+click selects one). Cohort members focus on a shared target. Cohorts are kept across campaign battles. The enemy AI forms cohorts too and attacks with them together.

### Campaign strategy, pace and anti-titan forces

- **More hyperlanes.** Every planet gets at least two lanes, usually three or more, plus most short hops. Lanes never cross each other or pass through a planet. Existing saves get the new lanes the next time they are opened.
- **Planets worth holding.** About a third of planets carry a bonus, shown as a lettered badge on the galaxy map and explained in the planet panel. Bonuses you hold are listed in the top bar:
  - F, Forge world: +150 supply a turn, and units recruited by a ship at the forge world cost half. If the enemy holds it, they raise fleets faster.
  - R, Research station: +1 research point a turn. If the enemy holds it, their new fleets bring heavier units.
  - S, Orbital shipyard: ships cost 40% less and can be commissioned there. If the enemy holds it, their fleets are two units larger.
  - L, Lane relay: every ship gets one extra jump a turn. This works for the enemy too.
  - B, Fortress world: whoever holds it takes 20% less damage in battles there.
  - D, Repair dock: units on ships or in reserve there are fully repaired each turn. If the enemy holds it, their fleets there regroup.
- **Weapon effects.** Shots leave from the barrel of the arm, carapace mount or turret that fired them. Each shot has a muzzle flash. Beams have a glow and a white-hot core. Shells and bullets fly as streaks, missiles trail smoke, and flamers throw a cone. Melee blows show a slash arc. Explosions are fireballs that roll out into smoke.
- **Two repairs per battle.** Each unit can be repaired at most twice per battle, whether by its own Field repair or by a stop at the HQ. The unit panel shows how many repairs it has left, and the AI stops falling back once a unit has none left.
- **Units blow apart.** When a vehicle, tank or walker dies, it explodes: debris flies out and tumbles, some of it burning, and big units set off secondary blasts and leave a smoke plume. The wreck is the burnt core of the unit's own model, with chunks of it thrown around a blast scorch, plus scrap and embers. The planet keeps it for later battles.
- **Galaxy map.** Double-click a ship in the list or on the map to centre the map on it.
- **Holding ground.** A unit that hasn't moved for 10 seconds digs in. Enemies spot it at 60% of their normal sight range until it fires, and it stays hidden again 3 seconds after its last shot. Its first volley gets +25% accuracy and +50% damage. Every hit that gets through has an extra 15% chance to cause a critical. The unit panel shows "Dug in".
- **Lasting wrecks.** A destroyed vehicle, tank or walker leaves a wreck that gives cover. The planet keeps its wrecks, up to 60, for later battles there.
- **Forge world relics.** The first time you take a forge world, there is a 70% chance its vaults hold something. Of those finds, 35% are an ancient titan (a Colossus or Citadel) and the rest are two knights. They carry relic weapons that can't be researched or bought: the Ember lance, the Halo arc projector, the Sunspear and the Phase blade. The find waits in the reserve at that planet and has a RELIC tag.
- **Reserve depots.** Reserves can only be kept at your Home World or a forge world you hold. Elsewhere, Recruit to reserve and Unload are greyed out, and recruits go straight onto a ship. Ships at the same planet can still swap units anywhere with the new "Move to <ship> →" button. Clicking any planet on the galaxy map lists its reserve (portrait, name, health or men, veterancy) and says whether it can keep one. Units already sitting in a reserve elsewhere stay there until a ship loads them.
- **More build options.** 19 new walker weapons, all researchable: for knights, the piston spike, grapple claw, reaver axe, charge lance (long reach), bastion shield (a shield arm that takes 30% off hits from the front), pulse impeller, scorch carronade, thunder cannon and storm repeater. For titans, the hammer revolver, twin las-destructor, pile driver, thunder gatling, magma lance, burst laser, barrage launcher, Sunfall annihilator, cyclone cannon and Skyfall missile rack. The shield, lance, axe, claw and spike each have their own art. Each walker also has named **build patterns** (Duelist, Lancer, Wolf, Outrider, Line-breaker, Annihilator and more) at the top of the loadout window. One click sets every slot, and a pattern stays locked until its weapons are researched. About 40% of enemy walkers now field one of these patterns.
- **Bigger battles.** The battle map is now 4500 × 3000 (about 1.4 × 0.94 km, 2.25 times the old area) with two extra flank points, Watchtower and Foundry, making seven in all. Terrain, roads and cover scale with the map. Quick battles have a command cap of 140 (was 70) and start with bigger armies and more resources on both sides. The AI can field up to 60 units in a quick battle and 36 in a conquest (was 30 and 18), enemy fleets at a dock can grow to 24 units, and you can own up to 12 ships.
- **Relics and titan experience.** Relic units from forge worlds are ancient machines: +30% damage (shields included), 25% less damage taken, 15% faster reloads and +8% accuracy. Titans (Jackal and up) earn XP from kills, battles fought and battles won (a win counts three times) and climb six ranks: Untested, Blooded (3 XP), Proven (8), Veteran (15), Ace (25) and Legend (40). Each rank adds 7% damage, 2% accuracy and 4% reload speed, and cuts damage taken by 3%. Every battle a titan wins adds another 1% damage, up to 25%. Rank and power show in the battle info panel, on the unit card (★) and in the ship screen's Specifications.
- **Detailed light units.** Rifle squads, recon buggies and field guns are painted sprites too, with a crew, wheels, gun shields and ammunition.
- **Starting forces.** When you create a conquest, you pick a titan cohort (Hammer, Hunt, Bastion or Lance). It starts aboard your first ship, already bound. The second ship carries rifles, two battle tanks, a tank destroyer and a buggy.
- **Lighter enemy fleets.** Enemy fleets are bought to a command budget and weighted toward infantry, vehicles and tanks. Each fleet has at most one titan, and new fleets from the capital only bring a titan from turn 6.
- **Detailed tank models.** All four tanks are painted sprites with tracks, skirts, engine decks, hatches and stowage, and each takes its owner's livery. The turret is drawn separately so it turns on the hull.
- **Every unit can be recruited from turn one.** Titans start with their standard weapons only. The Arc lance (for the Jackal) and the Crusher claw (for the Warden and Citadel) are now research unlocks, like the other alternative weapons.
- **Ships set the battle size.** In a conquest, each side's command cap in a battle is 40 plus 25 for every ship it has there, up to 220. One ship gives 65, two give 90, four give 140. The battle banner shows both caps before you fight. Enemy fleets grow too: a fleet at the enemy capital or an enemy-held shipyard often gains a ship each turn, up to 5, and brings extra troops with it. The galaxy map shows each enemy fleet's ship count. Quick battles now allow 70 command per side, and the AI fields up to 30 units.
- **Bigger fleets.** You can now have up to 12 ships. At your Home World or a shipyard you hold, a ship's cargo bays can be refitted three times. Each refit raises what it carries from 30 command to 40, then 52, then 66, for 500, 800 and 1,200 supply. Anything over the 40 battle cap waits in orbit and is called down during the fight.
- **No buying in conquest battles.** You fight with what your ships brought. Units over the 40 command cap wait in orbit and are called down from the side panel, for free, as losses free up command. Cohorts drop together. Anything not called down returns to the ship unchanged. The enemy fleet works the same way. Quick battles keep the requisition panel.
- **Harder-pushing AI.** The first attack comes at about 30 s, then every 40–50 s. Attack groups are up to 10 strong, leaving one guard on each point the AI holds. Units chase further and give up later. Enemy fleets in the campaign move more often and new fleets launch more often.
- **Slower, more tactical battles.** Weapons hit for half as hard as before. Points take longer to capture, and morale wears down more slowly. Cover is stronger. Shots into the rear of a walker or tank deal 30% more damage. AI-vs-AI test battles now run about 7–18 minutes.
- **Titan melee.** Close-combat blows land inside ward shields. Walkers with a melee arm charge enemy walkers and tanks in reach. The Jackal now carries a Ripper claw as standard. The Warden and Citadel can take a Crusher claw. About half of the enemy's walkers field a melee arm.
- **New tanks that can kill titans:**
  - Lancer Tank Destroyer: a long lance gun in a fixed mount, so the hull turns to aim. Pen 150, range 460.
  - Siege Breaker: a super-heavy tank with a breaker cannon.
  - Hunter Missile Carrier: missiles that do triple damage to ward shields.

### Adding your own units

All units are placeholders (`PH ...`). Edit **`ui/units.js`**: each entry sets name, theater, silhouette class, cost, command points, stats, weapons and abilities. The UI picks new entries up automatically. Abilities are defined in the same file.
