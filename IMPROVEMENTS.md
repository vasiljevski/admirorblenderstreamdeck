# Admiror Blender Stream Deck Review

## Security findings

| # | Severity | File | Lines | Vulnerability | Confidence |
|---|----------|------|-------|---------------|------------|
| 1 | 🟡 MEDIUM | src/bridge.ts | 66,163-165 | The WebSocket server is not explicitly bound to loopback or authenticated, and all outgoing messages—including scripts—are broadcast to every client. | 8/10 |

### Recommended security fix

- Bind the WebSocket server explicitly to `127.0.0.1`.
- Generate a per-session token or nonce and require it during the Blender-to-plugin handshake.
- Reject unrecognized connections.
- Send messages only to the registered Blender client instead of broadcasting to every connected client.
- Reduce script and payload detail in plugin and Blender logs.

## How the repository works

- `src/plugin.ts` registers the Stream Deck plugin and the Script, Tool, Switch, Dial, Dialog, and Pie actions.
- `src/bridge.ts` provides the JSON WebSocket bridge on port 8080.
- `src/shared.ts` maintains button state and debounces button updates for 400 milliseconds.
- `src/actions` handles the Stream Deck action lifecycle and sends action events to Blender.
- `src/profiles.ts` discovers connected devices and installed Stream Deck profiles, then switches to the appropriate Blender profile or page.
- `deckmania_streamdeck_blender/controller.py` coordinates Blender-side state. It converts button payloads into action models and execution or state-check queues.
- `deckmania_streamdeck_blender/view_blender.py` executes configured scripts inside Blender operators and appropriate area contexts.
- `deckmania_streamdeck_blender/view_streamdeck.py` connects Blender to the WebSocket server and exchanges JSON messages.
- `deckmania_starter_pack` contains blank Stream Deck profiles for supported devices and the user manual.
- `com.deckmania.blender.sdPlugin/manifest.json` declares plugin metadata, supported actions, devices, and the Node.js entry point.
- `rollup.config.mjs` bundles `src/plugin.ts` into `com.deckmania.blender.sdPlugin/bin/plugin.js`, with source maps while watching and minification for release builds.
- `package.json` and `package-lock.json` define the Elgato Stream Deck SDK, WebSocket support, and Rollup build toolchain.

## Serious gaps

- No automated tests were found for the TypeScript plugin or Blender add-on.
- The Pylint workflow uses Python 3.8–3.10, while the add-on declares Blender 4.3. CI therefore does not clearly match the supported runtime.
- Incoming JSON is not strictly schema-validated. `JSON.parse()` and payload field access can cause uncaught or inconsistent failures.
- The bridge has no connection identity or intended-client targeting.
- Scripts are logged with payload values and can contain private or credential-bearing content.
- The project executes and evaluates Python dynamically in several places, including `deckmania_streamdeck_blender/view_blender.py` and custom page/dialog expressions. Configuration from an untrusted source therefore becomes code execution.
- Vendored third-party libraries such as `pyperclip/` and `websockets/` are dependencies, not first-party implementation code, and should be reviewed only for licensing, provenance, updates, or packaging issues rather than included in general source-review findings.

## Recommended improvements

1. Bind the WebSocket server explicitly to `127.0.0.1`, require a generated per-session token or nonce, and reject unknown clients.
2. Send each message only to the registered Blender connection instead of broadcasting.
3. Add typed JSON schemas and validate event, ID, and data fields before dispatch.
4. Remove or redact script payloads from plugin and Blender logs, especially at `TRACE` and `INFO` levels.
5. Replace `eval()`-based configuration expressions where practical with a restricted expression parser or an explicit property-condition model.
6. Add unit tests for bridge parsing, button state, profile selection, and Blender message routing.
7. Add integration tests with a fake WebSocket server and, where practical, Blender's `bpy` test environment.
8. Update CI to test the supported Blender/Python versions and lint only first-party Python code rather than vendored dependencies.
9. Document the WebSocket protocol, message schemas, lifecycle, trust boundaries, and port configuration.
10. Replace vendored dependencies where possible with a clear dependency manifest and pinned cross-platform versions.
