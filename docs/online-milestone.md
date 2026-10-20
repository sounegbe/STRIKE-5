# Two-phone milestone

New page: `/online.html`. Existing local game remains `/`.

The authoritative Match engine runs in a Worker. A provisioned D1 database stores short-lived room snapshots and capability hashes. Clients POST input at approximately 10 Hz and display server snapshots with render-only smoothing. Clients cannot submit scores or positions. Optimistic version updates serialize concurrent requests; failed writes retry from the latest room snapshot.

Two seats only: Volt MID (player ID 2), Ember MID (ID 7). Each phone controls its fixed seat; AI fills the remaining eight positions. The creator starts and continues halftime. No accounts, rewards or paid resources are added. This milestone is not the ten-person release and is not competitive-quality networking.

Room codes are eight random characters. Each seat receives a separate 192-bit random capability, stored only in page memory; only its SHA-256 hash is persisted. Do not put session tokens into shareable URLs or logs. Requests are size limited and same-origin; movement, charge and action counts are validated. Inputs expire after 800 ms; AI covers absent players. An existing session can reclaim its seat within approximately 30 seconds; after expiry AI retains it. Reload closes that in-memory session; create a new room. Database room quota: five active rooms per identity (one-hour expiry). Finished rooms currently require leaving and creating another room.

Simulation advances on incoming requests with bounded catch-up, not a continuously running socket server. If both phones stop updating, it does not simulate an unlimited backlog on resume. Network interruptions, request-driven timing and roughly 10 Hz state updates may affect responsiveness. No client prediction, server rollback or full ten-seat lobby is included.

Site audience is unchanged and owner-private. Two initial phones must both have owner access. A room code does not grant site access to a friend. Do not change the audience, expose the portrait publicly, or invite someone without the user's explicit sharing instruction.

Tests cover fixed seats, room capacity, ownership checks, bounded input, action deduplication, shared state, disconnect grace, actual API+SQLite schema, origin validation and presentation isolation. Automated API checks are not Android gameplay tests. Actual two-phone rendering, touch input, latency and ten-minute stability remain pending.

To test: open `/online.html` on two authorised phones in Chrome. Phone A creates a room. Phone B joins using its code. Phone A starts once both are connected. Move both joysticks, pass/shoot/call, compare score and ball, test background/resume within 30 seconds, then complete both halves. Record phone model, Android/Chrome versions, FPS and displayed round-trip milliseconds.

## Sign-in and AI level
Opening screens include prominent native ChatGPT sign-in links using the dispatch-owned `/signin-with-chatgpt?return_to=...` route. They do not implement a separate password system or bypass site access. The room creator chooses Easy, Intermediate or Hard before creation; the server validates and persists that value. Online AI uses the chosen setting on both teams. Joining clients receive the room setting and cannot override it. The local game's existing difficulty popup remains intact.
