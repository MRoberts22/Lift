/* Lift service worker (decision D-194). The app is one page, and the one that is installed is kept here. Every start gets that one, with or without a network, so the app opens at once and is always the version the person has.
   It is never replaced from here. When the website has a newer one the app says so (ui/update.js), and puts the new page in this place when the person wants it.
   Only the very first time, with nothing kept yet, this file fetches the page it belongs to. If the phone has thrown the copy away, the website is asked again.
   RELEASE is what the app reads to learn what the website has: the version, its build, how big the page is, and the notes of the newest releases.
   The data is not touched by any of this. It lives in localStorage. */
const RELEASE = {"v":"9.9.0","b":"88f8ea3e6a","s":1634845,"w":[["videos-01.dat",5180124],["videos-02.dat",5156160],["videos-03.dat",5144694],["videos-04.dat",5154471],["videos-05.dat",5157641],["videos-06.dat",4991098],["videos-07.dat",2649412],["videos-08.dat",5138202],["videos-09.dat",5192180],["videos-10.dat",5034026],["videos-11.dat",4912347],["videos-12.dat",2406863],["videos-13.dat",3015619],["videos-14.dat",4987800],["videos-15.dat",5118997],["videos-16.dat",1789351]],"r":[{"v":"9.9.0","d":"2026-12-30","g":[["New Features",["Gains Lost: Progress now estimates how much strength a muscle loses when you stop training it, and how long it takes to come back.","Cardio on the Exercises Page: All kinds of cardio, from the treadmill to the elliptical, now have a page of their own. Tap one to see its video and add it to your day."]],["Improvements",["Search: Suggestions now show up from the first letter, with the exercises most people know on top. Typos are fine too, for exercises, yoga and cardio.","Days Off: After a longer break, Progress now tells you how much strength you likely lost and how many weeks of training bring it back."]]]},{"v":"9.8.2","d":"2026-12-30","g":[["Improvements",["Cleanup: Parts that were only there for testing are removed. Your workouts, weights and settings stay as they are."]]]},{"v":"9.7.0","d":"2026-12-30","g":[["New Features",["Cardio Videos: 18 kinds of cardio, from the treadmill to jump rope, now show a video when you open them.","Yoga Videos: The last 36 poses have their video, so every exercise and pose in Lift now has one."]],["Improvements",["Kettlebell Videos: All 27 kettlebell and carry videos are new. They show the correct grip, the position of the weight and the work of the hips.","Tire Flip: The video is new and shows every step from the lift to the push."]]]},{"v":"9.6.0","d":"2026-12-30","g":[["New Features",["Copy Day: Copy a whole workout to one or more other days, for this week or every week. You can do it on Today and during the setup.","Cardio: Plan the treadmill, a run, a walk, the elliptical, the stair stepper and more for the days you want, then check it off like an exercise.","Stretching: Stretching has its own section, separate from the warm-up.","Legs Only: A new suggested routine for one to four leg days a week."]],["Improvements",["Warm-Up and Core: Both start empty, and you add what you want for one day, one weekday or every day. Cardio can be your warm-up too.","Sections: Tap Edit next to Extras on Today to remove a section or bring it back.","Christmas Theme: It is now off. Turn it on at any time in Settings under Appearance.","Advanced Settings: Backup, automatic copies and reset now open as drop-down menus."]]]}]};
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
