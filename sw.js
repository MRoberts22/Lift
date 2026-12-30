/* Lift service worker (decision D-194). The app is one page, and the one that is installed is kept here. Every start gets that one, with or without a network, so the app opens at once and is always the version the person has.
   It is never replaced from here. When the website has a newer one the app says so (ui/update.js), and puts the new page in this place when the person wants it.
   Only the very first time, with nothing kept yet, this file fetches the page it belongs to. If the phone has thrown the copy away, the website is asked again.
   RELEASE is what the app reads to learn what the website has: the version, its build, how big the page is, and the notes of the newest releases.
   The data is not touched by any of this. It lives in localStorage. */
const RELEASE = {"v":"9.6.0","b":"31c472ea72","s":1626989,"w":[["videos-01.dat",5180124],["videos-02.dat",5156160],["videos-03.dat",5144694],["videos-04.dat",5154471],["videos-05.dat",5157641],["videos-06.dat",5101460],["videos-07.dat",3856329],["videos-08.dat",5138202],["videos-09.dat",5192180],["videos-10.dat",5034026],["videos-11.dat",5150962],["videos-12.dat",2406863],["videos-13.dat",4874050]],"r":[{"v":"9.6.0","d":"2026-12-30","g":[["New Features",["Copy Day: Copy a whole workout to one or more other days, for this week or every week. You can do it on Today and during the setup.","Cardio: Plan the treadmill, a run, a walk, the elliptical, the stair stepper and more for the days you want, then check it off like an exercise.","Stretching: Stretching has its own section, separate from the warm-up.","Legs Only: A new suggested routine for one to four leg days a week."]],["Improvements",["Warm-Up and Core: Both start empty, and you add what you want for one day, one weekday or every day. Cardio can be your warm-up too.","Sections: Tap Edit next to Extras on Today to remove a section or bring it back.","Christmas Theme: It is now off. Turn it on at any time in Settings under Appearance.","Advanced Settings: Backup, automatic copies and reset now open as drop-down menus."]]]},{"v":"9.5.0","d":"2026-12-26","g":[["New Features",["Yoga: 55 new poses, 71 in total, have their own section on the Exercises page under Yoga + Mobility. Search for yoga to see all of them. 19 of them come with a video, the other videos follow.","Yoga Routines and Warm-Ups: Choose a ready-made yoga routine for 1 to 7 days a week, or add poses to your warm-up and to any workout.","Yoga in Progress: See your yoga minutes for each week and which parts of your body you stretched. Poses that build strength also count toward your muscles.","Guide: New users are shown around the app step by step and can skip the guide at any time. Open it again in Settings under How to Use Lift.","Add to Home Screen: A button on the first page and in Settings shows how to do it."]],["Improvements",["Exercise Videos: 16 videos are new and replace the old ones, among them 13 kettlebell exercises, Banded Lateral Walk and Ring Push-Up.","Menus: Menus that open inside a page now slide open and closed smoothly, and the row you tap stays in place.","Christmas Theme: Turning it off also removes the snowflake button, and the snow follows the rounded corners of the cards."]],["Bug Fixes",["Home Screen: Adding Lift to the Home Screen no longer starts over from the setup. Your routine, weights and workouts come along."]]]},{"v":"9.4.2","d":"2026-12-26","g":[["Improvements",["Closing Menus: Once a menu is scrolled to the top, swipe down from anywhere on it to close it, not only from the bar."]]]},{"v":"9.4.1","d":"2026-12-25","g":[["Improvements",["Speed: Pages, menus and lists respond faster. The longer your workout history gets, the more you will notice it.","Smoothness: Checking off, sliding across the tab bar, opening menus and scrolling take less work for each picture, so they move more evenly.","Opening Lift: The app starts faster, and its file is smaller.","Undo: The Undo button only appears after you change a workout, only on the page where you made the change, and it leaves after 10 seconds.","App Update: The section about exercise videos is gone once all of them are on your phone."]],["Bug Fixes",["Menus: The background no longer flashes when you go through several menus quickly.","Small Screens: The list of plate designs fits on the narrowest screens."]]]}]};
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
