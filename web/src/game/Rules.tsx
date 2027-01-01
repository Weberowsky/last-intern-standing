import { REASON, STYLE } from '@lis/core';
import * as d from './director.ts';

/** While somebody lies on the mattress: the complaint is crossed out and turns into a rule. The same card waits at the end. */
export function Rules({ st }: { st: d.State }) {
  const now = st.reason;
  if (!now || st.thinking || !['land', 'rland', 'reveal'].includes(st.step)) return null;
  const before = d.style().filter((r) => r !== now);
  return (
    <div className="rules" role="status" key={`${st.day} ${st.step === 'land'}`}>
      <b>How you want to sound</b>
      {before.length > 0 && <p>{before.map((r) => <span key={r}>{STYLE[r].short}</span>)}</p>}
      <p className="new"><s>{REASON[now].label}</s> <span>{STYLE[now].short}</span></p>
    </div>
  );
}
