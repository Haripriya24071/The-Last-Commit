# The Last Commit • Blackthorn Manor

## Run locally

This game shows shrouded bodies and bloodstains. Full scares include sudden blackouts, loud sounds and close-up apparitions. Select Reduced scares in the woods to suppress the ambushes. The bodies and bloodstains remain visible.

Use a recent desktop browser with WebGL 2 and a keyboard and mouse. From frontend, run `npm ci --legacy-peer-deps` and `npm run dev`. The sample needs no API or external assets. For live GitHub scans install backend/requirements.txt in a Python environment and run `python -m uvicorn main:app` in backend. Vite proxies /api to localhost port 8000.

## Hunt

Play the three keeper recordings. Answer each question after the voice finishes to unlock the woods. At the gate, switch off the light with F, crouch with C, and wait for the widow to leave. Enter a public GitHub link or use the sample. Choose Ghost for logic errors, Reaper for risky code, Skeleton for maintenance issues or Witch to hunt everything. Each character has two uses of their ability.

Walk down the lantern path. The doors swing as you approach. Choose a room on the floor plan when you enter. The compass leads to your choice. At the north end of the hall, climb the central staircase, turn around at the landing and walk down either side of the upper balcony. Return by the same route.

| Input | Action |
| --- | --- |
| WASD, Shift | Walk, sprint |
| Mouse or arrow keys | Turn and look up or down. Drag if mouse capture isn't available. |
| Click or E | Search the object under the crosshair |
| Q | Use a character ability |
| J | Read the current room’s diary |
| C | Toggle crouch |
| F | Toggle the flashlight |
| H | Hide near a wardrobe, guest bed or writing desk. Press again to leave |
| M | Choose a destination on either floor |
| B | Open the basket and read findings and remedies |
| Escape | Pause, change sound and scare settings |

Follow the room's riddle. Ordinary inspections are safe. A cursed relic opens one of eight puzzles based on the finding type. The pursuit pauses during puzzles, but their own timers still run. Failures attract the hunter and drain sanity. A capture extinguishes one of four candles. Correct solutions add findings and remedies to the basket.

The Corruption follows light, running and noisy doors. Rest with the flashlight on in cleared rooms to recover sanity. Low sanity can conceal cleared rooms on the map and create false exits. Reduced scares suppresses sudden apparitions but keeps the chase.

Ghost can phase across a nearby room threshold but cannot hide. Reaper banishes the hunter and has heavy footsteps. Skeleton plays dead and makes extra noise. Witch reveals the current relic at the cost of a loud ritual.

When the final soul is collected, reach the hatch at the foot of the stairs on the ground floor and press E. Run to the green screen and press E again within 15 seconds. The descent can be retried. The terminal has three endings determined by your choice and sanity. Its commands are entirely fictional and never write to a repository.

## Inventory and limits

POST /api/house reads a fresh, unauthenticated GitHub HEAD archive or the local sample. Compressed and expanded archives are each limited to 150 MiB. Files are never executed. The inventory covers eligible text files, including those past 400. It skips links, binary files, ignored build and dependency paths and lockfiles. Generic checks apply across text files, with specialist checks for Python and JS/TS. Detector results are indicators to review. The single-player client receives finding metadata up front, without source snippets.

Each directory with eligible files gets a room, including clean directories. A room holds up to five findings and seven searchable objects. Additional rooms keep the original directory label. Single-room houses get an upstairs annex. Rooms have no visit limit. The built-in sample is the saved response for the sample repository in frontend/src/house.json. Its Witch route contains 27 findings across eight rooms.

The 3D art mixes procedural scenery, generated textures and optimized CC0 props. The characters appear as still portraits during selection. See MANOR_ASSETS.md. The game requires no online asset downloads at runtime.

## Verification

In frontend run `npm test` and `npm run build`. In backend run `python -m pytest -q test_engine.py test_scanner.py test_health.py test_house.py`.
