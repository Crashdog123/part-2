# part-2

Long-term space and land warfare strategy game.

## Command UI prototype (`ui/`)

A playable RTS interface shell. Open `ui/index.html` in a browser (no build step).

### Menus and campaign (`ui/menu.js`)

- **Main menu:** Home, Singleplayer, Multiplayer, Extras, Credits, Options, Exit over a star-chart table.
- **Singleplayer:** Continue conquest, Conquest (dynamic campaign), Quick battle.
- **Create conquest:** name, faction and enemy pickers, region (surface, orbital or combined), difficulty, economy, campaign size, fog of war.
- **Operation map:** sector graph between two HQs with threat stars. Attack any sector next to one you hold. Taking the enemy HQ wins.
- **Army management:** operation day, front-line bar, Reinforcements / Veterans / Deployed card grids, crew list, preview and specifications, with Recruit, Resupply, Dismiss, Deploy and Withdraw. Heavier units unlock as you win battles.
- Battles use the deployed units for that sector's theater. Survivors keep their damage and kills. Losses are permanent. Progress saves in the browser.

### Battle UI (`ui/game.js`)

- **Top bar:** resources with income per minute, command points, clock, pause and menu.
- **Bottom:** minimap (click or drag to move the camera, right-click to move units), unit panel with portrait, health, weapons and stats, and a 4×3 ability grid on Q W E R / A S D F / Z X C V.
- **Squad bar:** selected unit cards (click to focus a type, Shift-click to drop one) and control groups 1–5 (Ctrl+number to assign).
- **Requisition (B):** deploy reinforcements, which arrive at HQ after their build time.
- **Pause menu (Esc):** resume, settings (speed, health bars, sight ranges, grid), controls, restart, change theater.
- Capture points A–E for income. Smoke, area strikes, boosts, shields, repairs and carrier launches all work.

### Adding your own units

All units are placeholders (`PH ...`). Edit **`ui/units.js`**: each entry sets name, theater, silhouette class, cost, command points, stats, weapons and abilities. The UI picks new entries up automatically. Abilities are defined in the same file.
