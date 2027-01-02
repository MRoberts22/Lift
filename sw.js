/* Lift service worker (decision D-194). The app is one page, and the one that is installed is kept here. Every start gets that one, with or without a network, so the app opens at once and is always the version the person has.
   It is never replaced from here. When the website has a newer one the app says so (ui/update.js), and puts the new page in this place when the person wants it.
   Only the very first time, with nothing kept yet, this file fetches the page it belongs to. If the phone has thrown the copy away, the website is asked again.
   RELEASE is what the app reads to learn what the website has: the version, its build, how big the page is, and the notes of the newest releases.
   The data is not touched by any of this. It lives in localStorage. */
const RELEASE = {"v":"10.2.0","b":"2353651660","s":1985409,"w":[["videos-01.dat",5180124],["videos-02.dat",5156160],["videos-03.dat",5144694],["videos-04.dat",5154471],["videos-05.dat",5157641],["videos-06.dat",4991098],["videos-07.dat",2649412],["videos-08.dat",5138202],["videos-09.dat",5192180],["videos-10.dat",5034026],["videos-11.dat",4912347],["videos-12.dat",2406863],["videos-13.dat",3015619],["videos-14.dat",4987800],["videos-15.dat",5118997],["videos-16.dat",1789351]],"r":[{"v":"10.2.0","d":"2027-01-01","g":[["New Features",["Rest Between Sets: The page of each exercise now shows how long to rest. The time depends on the exercise, on how heavy the weight is for you, on your reps and your goal, and it is longer after a workout with missed reps. You can change it in steps of 15 seconds.","Rest Countdown: Tap Set Done after a set, and a countdown shows how long to wait and which set is next. The last set checks the exercise off and counts down to the next exercise. You can turn it off for all exercises or only for some under Settings, Fitness.","Countdown in the Arcade: The time keeps running while you play. When the rest is over, the game pauses and Lift shows which set is next."]],["Improvements",["Arcade: Pain has a new description, and the icon of the tab is simpler."]]]},{"v":"10.1.0","d":"2027-01-01","g":[["New Features",["Arcade: A new tab in the bar at the bottom has six games, each with its own high score. The games are only prepared when you open the tab, so the app starts as quickly as before.","The Protein Strikes Back: Fly through the gaps between the weight plates, one tap at a time.","David's Fitness Run: Run through the gym, jump, slide and collect power-ups to reach a machine before somebody else does.","Soccer Shootout: Choose one of 20 countries, take five kicks and be the goalie for the other five. Play with Skill or with Luck.","Pain: Walk through the gym and treat your soreness before it catches you. A boss waits on every floor.","One More Plate: Stack the plates as straight as you can.","Car Walk: Cross the parking lot and find your car.","How to Play: Tap the i on the picture of a game to see its controls and points before you start. Every game can be paused, and the speaker button turns its sounds off."]],["Bug Fixes",["Glow on Wide Screens: On a computer, an iPad or a phone on its side, the glow behind the cards is no longer cut off in the middle."]]]},{"v":"10.0.0","d":"2027-01-01","g":[["New Features",["Dismiss an Increase: Tap the X to hide the note about a new weight. The new weight stays, and the next increase has its own note."]],["Improvements",["New Glow: The glow behind the cards is completely new. It fades out evenly, stays soft between two cards and has its own colors for light and dark mode.","Weight Increases: An exercise that increases today now has a thin outline in your theme color instead of a filled background.","Swipe Colors: A swipe now turns an exercise clearly green or red, most of all in dark mode. The color no longer mixes with your theme color.","First Page: The barbell now moves with the smallest pull, a quick flick is enough to lift it, and it falls faster.","Missed Workouts: Progress now says how many of your last lifts you did on a day, such as 2 of your last 8 Thursday lifts."]],["Bug Fixes",["Singular and Plural: Words after a number now always match it, such as 1 set and 2 sets.","Weekly Sets: In the chart of a muscle, the line for a good week no longer runs through the numbers."]]]},{"v":"9.9.0","d":"2026-12-30","g":[["New Features",["Gains Lost: Progress now estimates how much strength a muscle loses when you stop training it, and how long it takes to come back.","Cardio on the Exercises Page: All kinds of cardio, from the treadmill to the elliptical, now have a page of their own. Tap one to see its video and add it to your day."]],["Improvements",["Search: Suggestions now show up from the first letter, with the exercises most people know on top. Typos are fine too, for exercises, yoga and cardio.","Days Off: After a longer break, Progress now tells you how much strength you likely lost and how many weeks of training bring it back."]]]}]};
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
