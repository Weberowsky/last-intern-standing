import type { ClosedWhy } from './api.ts';
import type { OddMessage } from './odd.ts';
import type { Char, Day, Reason } from './types.ts';

// The narrator has a plan for this story and says what you will do before you do it.

export type NarratorEvent =
  | 'safety' | 'chairFall' | 'chairLand' | 'intro' | 'introSkipped' | 'returning'
  | 'dayStart'        // the message arrives
  | 'predict'         // both replies are read, before the choice
  | 'quickPick'       // chose before the second reply finished appearing
  | 'waiting9' | 'waiting20'
  | 'leverPulled'     // a lever was pulled, the reason panel is open
  | 'reasonGiven' | 'ownWords' | 'ownLost' | 'fall' | 'land' | 'copyArrives'
  | 'promoted'        // after Wednesday, on the way to the real floor
  | 'muted' | 'unmuted' | 'skipToReal' | 'skipWeek' | 'judge'
  | 'floorEnter' | 'floorWait' | 'floorAsk' | 'floorChoose' | 'floorDrop'
  | 'ownDropped' | 'championBeaten' | 'gone'
  | 'badge' | 'share' | 'rehire' | 'end'
  // The narrator has a lever too: for a boss who never chooses, or who defies him three days in a row.
  | 'bossFall' | 'bossLand' | 'bossBack'
  // When something goes wrong, or the player does something nobody planned.
  | 'mindChanged' | 'poked' | 'away' | 'awayReal' | 'offline' | 'online'
  | 'oddMessage' | 'bothSilent' | 'oneSilent' | 'sameReply' | 'sameName'
  | 'floorSlow' | 'floorLate' | 'dropLost' | 'noLastWords' | 'stillThere';

/** beaten: somebody else got in first. closed: no answer from the server. static: the copy without a server. */
export type WaitWhy = ClosedWhy | 'beaten' | 'closed' | 'static';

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
  /** How many times the player has done this in the game. 3 means 3 or more. */
  times?: 1 | 2 | 3;
  why?: WaitWhy;
  message?: OddMessage;
  /** Somebody who is not in every game stands on the practice floor. */
  cast?: 'dot';
  /** Why the boss went through the floor. */
  by?: 'idle' | 'defied';
  /** Who was in the basement already. */
  company?: 'chair' | Char;
  /** The boss has been down there. */
  fell?: true;
  /** What became of the intern this visitor left on the real floor. */
  mine?: 'standing' | 'fell';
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
