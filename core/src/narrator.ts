import type { Char, Day, Reason } from './types.ts';

// The narrator has a plan for this story and says what you will do before you do it.

export type NarratorEvent =
  | 'safety' | 'chairFall' | 'chairLand' | 'intro' | 'introSkipped' | 'returning'
  | 'dayStart'        // the message arrives
  | 'predict'         // both replies are read, before the choice
  | 'quickPick'       // chose before the second reply finished appearing
  | 'waiting9' | 'waiting20'
  | 'leverPulled'     // a lever was pulled, the reason panel is open
  | 'reasonGiven' | 'fall' | 'land' | 'copyArrives'
  | 'promoted'        // after Wednesday, on the way to the real floor
  | 'muted' | 'unmuted' | 'skipToReal'
  | 'floorEnter' | 'floorWait' | 'floorAsk' | 'floorChoose' | 'floorDrop'
  | 'ownDropped' | 'championBeaten' | 'gone'
  | 'badge' | 'share' | 'rehire' | 'end';

/** Every field that is present must match. */
export interface NarratorWhen {
  day?: Day;
  /** Who was dropped (or, for predict, who is on the left/right as a character). */
  char?: Char;
  reason?: Reason;
  /** Did the player do what the narrator predicted this round? */
  obeyed?: boolean;
  /** The same reason was given this many times in the game. */
  sameReason?: 2 | 3;
  /** Which of the two was dropped, from Tuesday on. */
  dropped?: 'older' | 'newer';
  /** What the player did on Monday, so later lines can bring it up. */
  mondayDropped?: Char;
}

export interface NarratorLine {
  id: string;
  event: NarratorEvent;
  when?: NarratorWhen;
  text: string;
  /** File under audio/narrator/. May not exist yet; captions always work. */
  audio: string;
  /** Higher wins when several lines match. More specific lines should be higher. */
  priority: number;
  /** Only on predict lines: what the narrator claims the player will do. */
  predicts?: Char | 'older' | 'newer';
}
