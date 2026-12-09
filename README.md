# part-2

Long-term space and land warfare strategy game.

## Command UI prototype (`ui/`)

A playable RTS interface shell. Open `ui/index.html` in a browser (no build step), pick a theater (surface or orbital), and play.

- **Top bar:** resources with income per minute, command points, clock, pause and menu.
- **Bottom:** minimap (click or drag to move the camera, right-click to move units), unit panel with portrait, health, weapons and stats, and a 4×3 ability grid on Q W E R / A S D F / Z X C V.
- **Squad bar:** selected unit cards (click to focus a type, Shift-click to drop one) and control groups 1–5 (Ctrl+number to assign).
- **Requisition (B):** deploy reinforcements, which arrive at HQ after their build time.
- **Pause menu (Esc):** resume, settings (speed, health bars, sight ranges, grid), controls, restart, change theater.
- Capture points A–E for income. Smoke, area strikes, boosts, shields, repairs and carrier launches all work.

### Adding your own units

All units are placeholders (`PH ...`). Edit **`ui/units.js`**: each entry sets name, theater, silhouette class, cost, command points, stats, weapons and abilities. The UI picks new entries up automatically. Abilities are defined in the same file.
