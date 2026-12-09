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

### Adding your own units

All units are placeholders (`PH ...`). Edit **`ui/units.js`**: each entry sets name, theater, silhouette class, cost, command points, stats, weapons and abilities. The UI picks new entries up automatically. Abilities are defined in the same file.
