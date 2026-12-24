/* Lift service worker (decision D-194). The app is one page, and the one that is installed is kept here. Every start gets that one, with or without a network, so the app opens at once and is always the version the person has.
   It is never replaced from here. When the website has a newer one the app says so (ui/update.js), and puts the new page in this place when the person wants it.
   Only the very first time, with nothing kept yet, this file fetches the page it belongs to. If the phone has thrown the copy away, the website is asked again.
   RELEASE is what the app reads to learn what the website has: the version, its build, how big the page is, and the notes of the newest releases.
   The data is not touched by any of this. It lives in localStorage. */
const RELEASE = {"v":"9.2.0","b":"7b3a4c8796","s":1473443,"r":[{"v":"9.2.0","d":"2026-12-24","g":[["New Features",["Redesigned Exercises Page: Every muscle group is now on one screen. Choose one to see its exercises on a page of their own.","Popular Exercises: One short list shows the 20 exercises most people do.","Equipment Menu: Narrow a muscle group down by equipment with a single menu, listed from A to Z.","Routines Button: Try a Routine and Import a Routine now share one button beside the search bar on Exercises."]],["Improvements",["Simpler Exercise List: Each row shows the name and one detail. A check mark shows which exercises are in your routine.","Today Screen: Try a Routine has moved to Exercises, which keeps the top of Today clear."]]]},{"v":"9.1.0","d":"2026-12-24","g":[["New Features",["In-App Updates: Lift now tells you when a new version is available. Install it from the banner at the top of the screen, or later in Settings under App Update.","Download Progress and Release Notes: A progress bar tracks each download, and the release notes can be read before and after you update.","Drag-and-Drop Scheduling: Move a workout to another day by dragging it in Move Days. If that day already has a workout, the two trade places.","Rest Day Options: Apply a rest day to the current week only, or repeat it every week. Closing the question leaves your schedule unchanged."]],["Improvements",["Update Control: New versions are never installed without your approval. Lift opens with the version on your phone, with or without a connection.","Theme Consistency: Cards in the Grass and Bento themes now carry the theme color, in line with all other themes.","Today Screen: The button for trying a different routine has a shorter label, Try a Routine, which leaves more room at the top."]],["Bug Fixes",["Barbell Balance: Adding or removing an exercise during a workout no longer leaves the finished barbell with uneven plates."]]]},{"v":"9.0.0","d":"2026-12-23","g":[["New Features",["Guided Setup: Lift a barbell on the opening page to begin, then build your week by dragging workouts to the days you want.","Interactive Barbell: Each completed exercise adds a plate to the barbell on Today. Completing the last exercise lifts it.","Routine Import: Bring in a routine from Notes, screenshots or a file. It is read on your phone, and nothing is sent anywhere.","Exercise Library: The library now includes 656 exercises, with routines for one to seven days a week.","Color Options: Choose from eight colors, a color wheel for any other color, and OLED black."]],["Improvements",["Drag Accuracy: Items stay directly under your finger while you drag, and holding an item no longer selects text.","Progress Order: Progress now begins with the muscles that need the most work."]]]}]};
const KEPT = 'lift-app', PAGE = './index.html';
const page = text => new Response(text, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(KEPT);
  if (!(await c.match(PAGE))) {
    const r = await fetch(PAGE + '?v=' + RELEASE.b, { cache: 'no-store' }), text = r.ok ? await r.text() : '';
    if (!text.includes("BUILD_ID='" + RELEASE.b + "'")) throw new Error('the page of this version is not on the website yet');   /* the browser tries again another time, and until then nothing changes */
    await c.put(PAGE, page(text));
  }
  await self.skipWaiting();
})()));
/* The copies of versions before 9.1, one for each build, are cleared away. Again at every start, because the worker of such a version may still be writing when this one takes over */
const tidy = async () => { for (const k of await caches.keys()) if (k.startsWith('lift-') && k !== KEPT) await caches.delete(k); };
self.addEventListener('activate', e => e.waitUntil(tidy().then(() => self.clients.claim())));
/* only the page itself. Whatever else is asked for goes to the website as it is */
const HOME = new URL('./', self.registration.scope).pathname;
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.mode !== 'navigate' || u.origin !== self.location.origin || (u.pathname !== HOME && u.pathname !== HOME + 'index.html')) return;
  e.waitUntil(tidy());
  e.respondWith((async () => {
    const c = await caches.open(KEPT), kept = await c.match(PAGE); if (kept) return kept;
    try {
      const n = await fetch(r, { cache: 'no-cache' }), text = n.ok ? await n.clone().text() : '';
      if (text.includes("BUILD_ID='")) await c.put(PAGE, page(text));
      return n;
    } catch (_) { return new Response('Lift needs the internet for its first start.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }); }
  })());
});
