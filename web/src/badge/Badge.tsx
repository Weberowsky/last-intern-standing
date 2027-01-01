import { BOSS_NAME, internName } from '@lis/core';
import { useEffect, useRef, useState } from 'react';
import * as d from '../game/director.ts';
import { drawBadge, rehireText } from './draw.ts';

export function Badge({ st }: { st: d.State }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [note, setNote] = useState('');
  const [byHand, setByHand] = useState(false);
  const mine = st.mine!, data = { boss: st.boss, intern: mine, review: st.review, fell: st.ownFell };
  const wide = matchMedia('(min-width: 900px)').matches;
  useEffect(() => { void drawBadge(ref.current!, data, 'tall'); }, [st.boss, mine, st.review, st.ownFell]);
  const link = new URL(`${import.meta.env.BASE_URL}b/${st.boss}-${mine.char}/`, location.origin).href;
  const text = `I am ${BOSS_NAME[st.boss]}. What kind of boss are you?`;

  async function share() {
    d.said('share');
    const blob = await new Promise<Blob | null>((r) => ref.current!.toBlob(r, 'image/png'));
    const file = blob && new File([blob], `${st.boss}.png`, { type: 'image/png' });
    try {
      if (!wide && file && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text: `${text} ${link}` }); return; }
    } catch { return; }
    window.open(`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(link)}`, '_blank', 'noopener');
  }
  async function save() {
    const a = document.createElement('a'); a.href = ref.current!.toDataURL('image/png'); a.download = `${st.boss}.png`; a.click(); setNote('Badge saved.');
  }
  async function rehire() {
    d.said('rehire');
    try { await navigator.clipboard.writeText(rehireText(mine)); setNote(`${internName(mine)} is on your clipboard. Paste into any assistant.`); } catch { setByHand(true); setNote('Your browser does not trust us with the clipboard. Fair. Copy it by hand:'); }
  }
  return (
    <div className="badge" role="dialog" aria-label="Your badge">
      <canvas ref={ref} aria-label={`${BOSS_NAME[st.boss]}. ${internName(mine)}, ${st.ownFell ? 'dropped by its own boss' : 'last intern standing'}, says: ${st.review}`} role="img" />
      <div className="badge-side">
        <h2>{BOSS_NAME[st.boss]}</h2>
        <p className="say" aria-live="polite">{note || st.say || '\u00a0'}</p>
        <button className="big" onClick={share}>Share my badge</button>
        <button className="plain" onClick={rehire}>Rehire {internName(mine)}</button>
        {byHand && <textarea readOnly rows={3} aria-label="Rehire text" value={rehireText(mine)} onFocus={(e) => e.target.select()} />}
        {st.career && <a className="plain follow" href={`/i/${st.career.id}`} target="_blank" rel="noopener">{st.career.standing ? `See how long ${st.career.name} lasts` : `See where ${st.career.name} ended up`}</a>}
        <div className="row"><button className="plain" onClick={save}>Save image</button><button className="plain" onClick={d.again}>Play again</button></div>
        {d.judge ? <a className="link" href="#judges">What is real here, for judges</a> : <a className="link" href="#tour">Look around the building</a>}
      </div>
    </div>
  );
}
