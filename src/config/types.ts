export type FighterState =
  | "idle"
  | "walk_forward"
  | "walk_back"
  | "crouch"
  | "jump"
  | "jump_forward"
  | "jump_back"
  | "light_punch"
  | "heavy_punch"
  | "light_kick"
  | "heavy_kick"
  | "crouch_punch"
  | "crouch_kick"
  | "jump_punch"
  | "jump_kick"
  | "special1"
  | "special2"
  | "hitstun"
  | "blockstun"
  | "knockdown"
  | "getup"
  | "throw_startup"
  | "throw_hit"
  | "thrown"
  | "victory"
  | "defeat";

export interface FrameData {
  startup: number;
  active: number;
  recovery: number;
  damage: number;
  chipDamage: number;
  hitstun: number;
  blockstun: number;
  pushback: number;
  blockPushback: number;
  hitbox: HitboxDef;
  cancelInto?: FighterState[];
  knockdown?: boolean;
  juggle?: boolean;
  launchVelX?: number;
  launchVelY?: number;
}

export interface HitboxDef {
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
}

export interface HurtboxDef {
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
}

export interface CharacterDef {
  name: string;
  displayName: string;
  health: number;
  walkSpeed: number;
  backWalkSpeed: number;
  jumpVelY: number;
  jumpVelX: number;
  width: number;
  height: number;
  moves: Partial<Record<FighterState, FrameData>>;
  hurtboxStanding: HurtboxDef;
  hurtboxCrouching: HurtboxDef;
  specialInputs: SpecialInput[];
  color: number;
  accentColor: number;
}

export interface SpecialInput {
  name: FighterState;
  sequence: InputCommand[];
}

export type InputCommand = "down" | "down_forward" | "forward" | "down_back" | "back" | "punch" | "kick";

export interface BufferedInput {
  command: string;
  frame: number;
}

export interface RoundResult {
  winner: 0 | 1;
  perfect: boolean;
}
