# PixelRoyale accessibility and input controls

This document describes the accessibility and input layer introduced by the accessibility-input-overhaul branch.

## Colour vision

Settings includes Normal vision / Disabled, Protanopia, Protanomaly, Deuteranopia, Deuteranomaly, Tritanopia and Tritanomaly profiles, plus an intensity slider. The game canvas and minimap use a colour-matrix correction; the health and shield UI bars also use a profile-aware palette. Anomaly profiles use a reduced-strength correction. The preview swatches are a palette guide, not a medical simulation.

## Controller

Controller support uses the browser Gamepad API. A connected standard-mapped gamepad is polled while the game is open. Analog sticks feed the existing movement and look paths; buttons feed the same local gameplay functions used by keyboard/touch. No controller input is sent as a new multiplayer packet.

### Standard preset

| Input | Action |
|---|---|
| Left stick | Move |
| Right stick | Look |
| RT | Fire |
| LT | Alternate fire (where the equipped weapon supports it) |
| A / Cross | Reload |
| B / Circle | Build |
| X / Square | Pick up |
| Y / Triangle | Edit / confirm edit |
| LB / L1 | Medkit |
| RB / R1 | Shield |
| Left-stick click | Chug Jug |
| Right-stick click | Pulse Dash |
| D-pad Left / Right | Previous / next weapon |
| Start / Options | Pause |
| D-pad / A / B in menus | Focus navigation / confirm / back |

The Alternate preset changes the face-button and shoulder-button assignments. Custom mappings are conflict-checked. RT and LT are reserved for fire inputs.

Vibration is best-effort: it is available only when the browser exposes a compatible gamepad vibration actuator. Desktop wrappers use the same WebView Gamepad API path; native controller support is not separately implemented.

## Touchscreen

The existing left movement stick and right aim stick support separate simultaneous pointer contacts. Hold FIRE to shoot. The action cluster includes build, edit, pickup, reload, medkit, shield, Chug Jug, weapon swap, previous/next weapon, Pulse Dash and pause.

The Mobile Controls section includes a landscape layout preview. Drag controls to reposition them, select a control to resize it, and hide only optional buttons. Phone and tablet layouts are saved separately. Button size, global button opacity and joystick size are also adjustable.

The game currently requests landscape play. The layout editor is a control-layout preview; it is not a live match rendered behind the settings panel.

## Current game-system limitations

PixelRoyale is a top-down 2D shooter. It does not currently implement jump, crouch or conventional ADS mechanics, so no corresponding controls are exposed. The current game also has no inventory screen, sprint mechanic, separate music/weapon/UI audio buses, or network-statistics panel. Settings are limited to controls that are connected to real systems; these missing mechanics are not represented by placeholder settings.

## Persistence and compatibility

Settings are stored in the existing pr save object and use the existing local storage / CrazyGames data save path. Controller and touch preferences are client-side and do not alter the multiplayer Worker protocol. Browser Gamepad API availability, vibration, fullscreen and safe-area behaviour depend on the browser and device.
