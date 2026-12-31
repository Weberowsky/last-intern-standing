// Prints every reply with the reasons the game offers for it. node content/tools/list-reasons.ts [mon|tue|wed]
import { evidence, offeredReasons, reasonLabel } from '@lis/core';
import { REPLIES } from '../src/index.ts';
for (const r of REPLIES.filter((x) => x.email.startsWith(process.argv[2] ?? ''))) console.log(`${JSON.stringify(r.text)}\n    ${offeredReasons(r).map((x) => `${reasonLabel(x, r.fresh)} (${evidence(x, r)})`).join(' | ')}`);
const few = REPLIES.filter((r) => offeredReasons(r).length < 2); console.log(`${REPLIES.length} replies, ${few.length} with fewer than two reasons`, few.map((r) => r.text));
