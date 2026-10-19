# STRIKE-5 detailed footballer milestone — 19 October 2026

## Result
The integration pipeline is implemented; the realistic-player visual milestone is NOT complete. No third-party footballer GLB is installed. `dist/character-config.js` intentionally has `url: null`, and the current playable character is retained. No purchased assets, accounts, multiplayer or reward changes were made.

## Asset audit

| Candidate | Primary source | Findings | Decision |
| --- | --- | --- | --- |
| African Football Soccer Player Male, Geek3Dom | https://www.cgtrader.com/free-3d-models/character/man/african-football-soccer-player-male | Listing advertises football animations, rig and PBR textures; royalty-free (no AI) label. Formats listed include FBX/Blend, not ready GLB; large downloads. Files and licence not acquired or validated. | Candidate only; not bundled. Needs an authorised download, licence review and mobile conversion. |
| Soccer player standing, Innerscene | https://www.innerscene.com/tools/library/3d-parts/soccer-player-standing-3d-person-team-sports-f55b1b4f | CC0 listing; approximately 112k triangles and 17.5 MB; explicitly static without armature or animations. | Rejected for the animated mobile milestone. |
| Soccer Player Male - Rigged, Fab | https://www.fab.com/listings/eb4e1807-c899-41d9-9b6e-3ce4d1e782d6 | Rigged GLB advertised. Purchase/licence selection; football animation set not established. | Not acquired or bundled. |

No candidate listing alone establishes suitability, safe redistribution or actual file contents.

## Included software licences
Three.js r180 GLTFLoader, BufferGeometryUtils and SkeletonUtils are vendored from https://github.com/mrdoob/three.js/tree/r180/examples/jsm . MIT licence: `dist/vendor/THREE-LICENSE.txt`. Original copyright notices retained. Bare Three.js imports were changed to local relative imports; no external runtime dependencies were introduced. Existing Three.js runtime remains r180.

## Installing a reviewed asset
1. Obtain a generic adult footballer with embedded PBR textures, weighted humanoid skeleton and matching animations, with permission for deployment in a browser game. Record author, original source, licence text, attribution and any restrictions. Do not use a commercial player's likeness or club marks without rights.
2. In Blender or the original DCC, prepare metres, +Y up, +Z forward, ground pivot and consistent bind pose. Target 15–30k triangles, 1K textures and a compact material set. Export one uncompressed GLB 2.0 with embedded resources, below 20 MB. Compression decoders are intentionally not installed for this first pipeline.
3. Include Idle, Walk, Jog, Sprint, Turn, Pass, Shoot and Tackle clips. Configure actual clip names in `dist/character-config.js`; only a coherent complete mapping is accepted. Author foot contacts and kick timing for the current simulation (kick action timer .42 seconds; tackle .48 seconds). Root horizontal travel/yaw is removed by the loader to avoid duplicate movement; author the clips in place for best results.
4. Place the reviewed file under `dist/assets/characters/`, set the local `./assets/characters/name.glb` URL, source and licence fields, and record full attribution here before enabling it. Do not point at a remote CDN. Add a mobile LOD before extending to ten players; LOD switching is not implemented yet.
5. Adjust height and yaw configuration to match the pitch and model. Test ball-foot alignment in actual browser playback. It has not been calibrated against any real model.
6. Run `npm test` and `node validate.mjs`, then render and test on Android. Reject incorrect skin weights, sliding feet, missing textures or excessive frame cost.

## Integration behaviour
Only the primary player is eligible. Simulation and camera-relative input remain unchanged. The procedural root maintains world position, facing, selection ring and contact shadow; the imported body is its child. The body is hidden only after rig, animation and bounds checks succeed. A failed or missing asset leaves the standard player visible. Choosing a face portrait restores the existing body rather than claiming compatibility with an unknown detailed face mesh.

AnimationMixer selects locomotion from velocity and pass/shot/tackle from gameplay events, blends transitions, clamps locomotion playback speed, and stops advancing during pause. It does not perform runtime animation retargeting or inverse-kinematic ball-foot correction. The target asset must supply compatible tracks and authored action timing.

The loader validates embedded GLB resources, rejects unsupported required extensions, limits model bytes and triangles, reports progress and errors in Settings, and caches parsed data for replacement within the renderer. Renderer rebuilds for position changes reload the asset (browser HTTP caching still applies). Instances clone owned geometry/material/texture wrappers; stale async results cannot replace a disposed renderer. Disposal uncaches the animation mixer and releases instance resources.

## Validation
Baseline: 58 automated checks passed before editing.
Current: 65 automated checks passed, including seven new character tests. Static UI, local asset and import validation passed. New tests cover missing/network-failed assets, rig/clip rejection, replacement cleanup, stale asynchronous loading, shared clip immutability, animation selection, pause freezing, malformed GLB and external dependency rejection.

Synthetic skinned fixtures test integration logic; they are NOT realistic player assets or visual evidence. No real footballer GLB was loaded. Browser WebGL visual QA and screenshots were not available in this environment. No Android device, Android emulator or ten-minute performance run was used. No FPS or visual-quality claim is verified.

## Android acceptance record — pending
Record phone model / Android version / Chrome version / graphics setting / FPS range / session duration / thermal or crash symptoms. Test simultaneous joystick+actions, charging, pause/background/resume, each camera, full match+replay, loading failure and face-photo fallback. Inspect feet, ball alignment, shading and animation transitions. Target stable 30 FPS; do not mark this passed until measured.

## Approved player portrait
The user explicitly authorised use of their GitHub profile picture on 19 October 2026. Source: authenticated GitHub profile `sounegbe`, avatar https://avatars.githubusercontent.com/u/245756425?v=4 . Local asset: `dist/assets/portraits/sounegbe-github.jpg` (460×460 JPEG). This is user-provided personal content, not a CC0 character asset. It is included only in the existing owner-private build. No new sharing permission is implied. Canvas crop zoom 1.8 and y -0.6 focuses the portrait on the head. This is a photo texture on the existing simplified head, not face reconstruction or a realistic character replacement.
