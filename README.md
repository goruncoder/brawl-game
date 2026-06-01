# Brawl — 2D Fighting Game

A deep 2D fighting game built with **Phaser 3**, **TypeScript**, **Vite**, and **Capacitor** for web + mobile.

## Features

### Combat Systems
- **Frame-data state machine** — Every move has startup, active, and recovery frames
- **Hitbox/Hurtbox collision** — Separate attack (hitbox) and vulnerable (hurtbox) areas per frame
- **Input buffering** — 6-frame buffer for responsive controls
- **Motion command parser** — Quarter-circle-forward + button = fireball, forward-down-downforward + button = uppercut
- **Combo cancel system** — Chain light attacks into heavies, heavies into specials
- **Damage scaling** — Combo damage reduces per hit to prevent infinites
- **Blocking** — Hold back to block standing attacks; crouch to block lows
- **Chip damage** — Blocked specials still deal reduced damage
- **Throws** — Unblockable grab attacks with knockdown
- **Knockdown/Getup** — Floor state with invincibility on wakeup
- **Juggle system** — Launchers send opponents airborne for follow-up hits
- **Projectiles** — Fireball special moves with full collision

### Characters
| Character | Style | Special 1 | Special 2 |
|-----------|-------|-----------|-----------|
| **KAITO** | Balanced all-rounder | Fireball (↓↘→+P) | Rising Uppercut (↓↙←+K) |
| **REINA** | Fast rushdown | Fireball (↓↘→+P) | Dragon Kick (→↓↘+K) |

### Game Modes
- **VS CPU** — Fight against AI with Easy / Medium / Hard difficulty
- **VS Player** — Local 2-player on same keyboard
- **Character Select** — Pick your fighter with difficulty selection

### UI & Polish
- Health bars with color transitions (green → orange → red)
- Round timer (99 seconds)
- Best-of-3 rounds with win indicators
- Combo counter display
- Hit sparks, block sparks, knockdown flash, dust puffs
- Animated night-sky stage with parallax mountains and stars
- K.O. and round announcements with scale animations

### Mobile (Capacitor)
- Virtual D-pad (drag joystick)
- Punch / Kick buttons
- Touch input detection for automatic control display

## Controls

### Player 1
| Action | Key |
|--------|-----|
| Move | W/A/S/D |
| Punch | J |
| Kick | K |
| Throw | J+K simultaneously |

### Player 2
| Action | Key |
|--------|-----|
| Move | Arrow Keys |
| Punch | U |
| Kick | I |

### Special Moves (both characters)
- **Fireball**: ↓, ↘, → + Punch
- **Uppercut/Dragon Kick**: varies per character (see table above)

## Development

```bash
npm install
npm run dev      # Start dev server
npm run build    # Production build
npm run preview  # Preview production build
```

## Tech Stack

- **Phaser 3** — Game framework (rendering, physics, input)
- **TypeScript** — Type-safe game logic
- **Vite** — Fast bundler and dev server
- **Capacitor** — Native mobile builds (iOS/Android)

## Architecture

```
src/
├── config/
│   ├── constants.ts    # Game tuning values
│   ├── types.ts        # TypeScript interfaces (FrameData, CharacterDef, etc.)
│   └── characters.ts   # Character definitions with full movesets
├── entities/
│   ├── Fighter.ts      # Core fighter state machine, physics, collision
│   └── AIController.ts # AI opponent with difficulty levels
├── scenes/
│   ├── TitleScene.ts      # Main menu
│   ├── CharSelectScene.ts # Character & difficulty selection
│   └── GameScene.ts       # Main fight scene (input, rounds, KO logic)
├── systems/
│   ├── HUD.ts            # Health bars, timer, combo counter, announcements
│   ├── TouchControls.ts  # Mobile virtual joystick + buttons
│   ├── StageRenderer.ts  # Background art (sky, mountains, floor)
│   └── FXManager.ts      # Hit sparks, block effects, screen flash
├── utils/
│   └── spriteGenerator.ts # Procedural sprite generation
└── main.ts               # Phaser game bootstrap
```
