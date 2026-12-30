// Counts a visit to this page with GoatCounter (goatcounter.com), without cookies.
// This replaces GoatCounter's own script, which would also send the search and filters in the page's address.
// Only the live site is counted, not copies or local previews.
function countVisit() {
  const outside = document.referrer && new URL(document.referrer).host !== location.host;
  const visit = new URLSearchParams({
    p: location.pathname, t: document.title, s: screen.width,
    r: outside ? document.referrer : '',
    b: navigator.webdriver ? 153 : 0,   // GoatCounter's code for an automated browser
    rnd: Math.random().toString(36).slice(2, 7),   // so the browser doesn't reuse an earlier answer
  });
  navigator.sendBeacon?.(`https://shushindex.goatcounter.com/count?${visit}`);
}
if (location.hostname === 'kevinharbin.github.io' && location.pathname.startsWith('/ShushIndex/')) {
  if (document.prerendering) document.addEventListener('prerenderingchange', countVisit, { once: true });
  else countVisit();
}
