# STRIKE-5

A browser-based 3D, five-a-side football prototype built around **one person controlling one footballer**. AI fills empty positions. Players never automatically switch to the ball carrier.

The long-term goal is ten people playing a shared 5v5 match. The current online milestone supports **two people on separate devices**, controlling opposing midfielders, with AI controlling the other eight players.

## Current status

| Area | Status |
| --- | --- |
| Local 3D match | Implemented; single player or two people on one keyboard |
| Two-device online rooms | Implemented; room creation, joining and synchronization checked against the deployed service |
| Ten-person online matches | Not implemented |
| Android controls | Implemented; real-device gameplay/performance validation pending |
| AI difficulty | Easy, Intermediate and Hard; room creator chooses the online setting |
| Player graphics | Simplified articulated models; not console-quality characters |
| Detailed GLB character pipeline | Implemented, with loading validation and fallback; realistic asset not installed |
| Face portrait | Approved GitHub portrait on the local player's simplified head; not a 3D face scan |
| Automated validation | 78 checks passed on 19 October 2026 |

Private preview: https://strike-5-match-lab.bobulle9991.chatgpt.site

Online room page: https://strike-5-match-lab.bobulle9991.chatgpt.site/online.html

These URLs require an authorised ChatGPT account. GitHub repository access does not grant preview access. Room codes do not bypass the site's access policy. Use **Sign in with ChatGPT** on the opening screen. Private access is managed separately from the game.

## Run locally

Requirements: **Node.js 24** and npm. Node 24 is needed for the built-in SQLite module used by online API tests and the local online server.

```bash
git clone https://github.com/sounegbe/STRIKE-5.git
cd STRIKE-5
# If this work is still awaiting merge:
git switch feat/strike5-online-android
npm ci
```

For the local game with live reload:

```bash
npm run dev -- --host 0.0.0.0
```

Open the URL printed by Vite. This command serves the local game; it does not run the online room API.

For the two-device room service and game together:

```bash
npm run dev:online
```

Open http://localhost:4173/online.html. On two phones connected to the same Wi-Fi, use `http://YOUR_COMPUTER_LAN_IP:4173/online.html` on both phones. Keep the computer running and allow local-network traffic on port 4173. The local server has no ChatGPT login; bind it only on a trusted test network. Camera capture may be unavailable over plain HTTP on a phone. Local room records are stored in ignored `.sites-runtime/rooms.sqlite`, separately from production.

Optional environment variables: `PORT` (default `4173`) and `HOST` (default `0.0.0.0`).

## Play online on two devices

1. Open `/online.html` on both devices.
2. On device A, choose **Easy**, **Intermediate** or **Hard**, then select **Create room**.
3. On device B, enter the eight-character code and select **Join room**.
4. Device A selects **Start match** once both players have joined.
5. Each person controls their own midfielder: Volt or Ember. Move into space and call for passes; AI fills the other positions.
6. At halftime the room creator starts the second half. To replay after full-time, leave and create another room.

Difficulty affects AI on both teams in online rooms. It does not alter the other human's controls. The guest inherits the room's difficulty.

Online session credentials stay in page memory. Reloading loses the current seat credentials. Brief connection interruptions retain the same session: stale input hands control to AI after about 800 ms, with approximately 30 seconds to reclaim the footballer. Beyond that window, create another room. Rooms expire after one hour; there is a five-active-room limit per account.

## Controls

| Action | Local player 1 / online player | Local player 2 |
| --- | --- | --- |
| Move | WASD (arrows also supported in the local game) | IJKL |
| Sprint | Shift | N |
| Pass / charged long pass | Hold and release E | Hold and release U |
| Shoot / charged shot | Hold and release Space | Hold and release O |
| Chip | C | M |
| Tackle | Q | Y |
| Call for the ball | R | P |
| Pause local match | Escape or Pause | Shared local pause |

On Android, use the left joystick and right action buttons. Hold PASS or SHOOT, then release to kick. Hold SPRINT while moving. Turn the phone sideways; use fullscreen when the browser supports it. Online matches continue for other players when your phone is backgrounded; local matches pause.

The local game includes broadcast, full-pitch tactical, player, ball and cinematic cameras. Right-drag or scroll adjusts the local camera. Online offers broadcast, tactical, player and ball cameras.

## Match features

- One goalkeeper and four outfield players per team; no offside.
- Two two-minute halves, halftime side changes, scoring and match restarts.
- Passing, charged shots, airborne chips, ball bounce and aerial interception.
- Stamina, tackling, fouls, cards and goalkeeper AI.
- Local coaching, reserved human positions and queued substitutions.
- Local match audio, minimap and scenario-testing controls.
- Touch controls, FPS display, adaptive resolution and graphics settings.

The online page focuses on the shared match. It does not expose the local coaching panel, face-capture interface, scenario buttons or audio controls.

## Architecture

```text
dist/                  Editable browser source and locally hosted assets
  engine.js            Deterministic match rules, AI, ball and player simulation
  motion-loop.js       Fixed-step local simulation and render interpolation
  render3d.js           Three.js scene, articulated models and cameras
  app.js               Local-game interface and controls
  online.js            Two-device room client and touch/keyboard input
  network-pose.js       Render-only smoothing of server snapshots
  character.js         GLB loading, validation, animation and cleanup
  character-config.js  Detailed-player asset configuration (currently disabled)
  avatar-capture.js    Local photo/camera portrait flow
  vendor/              Pinned Three.js r180 runtime/addons and MIT licence
worker/
  rooms.js             Authoritative room state and fixed-seat ownership
  api.js               Room API, input validation and optimistic DB updates
  index.js             Worker request routing
scripts/
  build-online.mjs     Bundles Worker and embeds browser assets
  local-online.mjs     Local Node HTTP + SQLite development server
drizzle/               Append-only D1 database migration
tests/                 Match, UI-flow, model, room and API tests
docs/                  Asset investigation and online milestone notes
.openai/hosting.json    Existing Sites identity and DB binding declaration
```

`dist/` contains editable source in this buildless project. `dist/server/` and `dist/.openai/` are generated and ignored. Do not delete the whole `dist/` directory as a build-cleanup step.

### Online transport

Clients send controls roughly ten times a second. The server owns movement, AI, the ball and the score; clients render returned snapshots. D1 stores room state and uses version-checked updates to handle concurrent requests. Room capabilities are separate random credentials; only their hashes are stored. The API validates origin, payload size, input bounds, action counts, sequence numbers and room ownership.

This is **request-driven short polling**, not WebSocket networking. Simulation catch-up is bounded; it does not simulate an unlimited backlog if both clients stop updating. Client prediction, lag compensation, competitive anti-cheat, production matchmaking and ten-seat lobbies remain future work.

## Test and build

```bash
npm test
node validate.mjs
npm run build:online
node --check dist/server/index.js
```

Tests cover match rules and complete match flow, AI, cards, substitutions, charged actions, camera math, animation geometry, portrait flow, stale model loads and disposal, room ownership, duplicate-action protection, shared state, the SQLite-backed API and difficulty validation.

Synthetic character fixtures verify code behaviour; they are not realistic character assets or rendered screenshots. Node tests and live HTTP API checks do not prove Android rendering, touch usability, frame rate or ten-minute stability.

## Deployment

The current private deployment uses Sites with a Worker and provisioned D1 binding named `DB`. `npm run build:online` embeds local assets in `dist/server/index.js`; source migrations are in `drizzle/`. Publishing uses the existing Sites source-sync/package/deployment workflow. No secrets belong in the hosting manifest, browser files or GitHub.

The local development server is for testing, not the production deployment. Deploying this repository elsewhere requires a compatible Worker/D1 deployment configuration or another supported server/database adapter. GitHub pushes alone do not deploy the game.

## Graphics, assets and privacy

The current characters are simplified procedural models. The concept artwork is a visual target, not a screenshot of verified gameplay. No realistic footballer GLB has been installed or purchased. See [character integration and asset notes](docs/character-integration.md) before enabling one.

Three.js r180 and its vendored addons use the MIT licence in [THREE-LICENSE.txt](dist/vendor/THREE-LICENSE.txt). The approved profile portrait is personal content used with the owner's permission; it is not a freely licensed asset for reuse by others. Replacement camera/photo captures stay in tab memory. The approved default portrait is bundled in the private build and returns after reload. No microphone is requested.

No repository-wide open-source licence is granted by this README. Third-party and personal assets retain their respective rights.

## Next milestones

1. Verify access and a full shared match on two Android phones; record models, Android/Chrome versions, FPS and round-trip latency.
2. Resolve measured input, networking or rendering issues.
3. Acquire and validate one licensed detailed footballer with compatible animations, then test its Android budget.
4. Expand fixed-player online rooms toward ten participants after the two-device flow is reliable.

See [online milestone notes](docs/online-milestone.md) for limitations and the device-test checklist.
