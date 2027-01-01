/** Takes a reply out of the office and into the visitor's own mail. No account is connected: only the text travels. */
export function openGmail(text: string) {
  const body = encodeURIComponent(text), ua = navigator.userAgent;
  void navigator.clipboard?.writeText(text).catch(() => {});   // in case there is no Gmail on this device
  if (/iP(hone|ad|od)/.test(ua)) location.href = `googlegmail:///co?body=${body}`;
  else if (/Android/.test(ua)) location.href = `intent:?body=${body}#Intent;action=android.intent.action.SENDTO;scheme=mailto;package=com.google.android.gm;end`;
  else window.open(`https://mail.google.com/mail/?view=cm&fs=1&tf=1&body=${body}`, '_blank', 'noopener');
}
