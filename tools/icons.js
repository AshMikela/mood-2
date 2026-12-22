// Draws the icons with the app's own painter. Run it with Playwright while docs/ is served on port 8769:
// it opens the app, puts one sphere (calm and happy together) in the middle and takes pictures of it.
async (page) => {
  const OUT = '%OUT%', b = page.context().browser(), res = [];
  const open = async px => { const c = await b.newContext({ viewport: { width: px, height: px }, deviceScaleFactor: 1, colorScheme: 'light' }), p = await c.newPage(); await p.goto('http://localhost:8769/'); await p.waitForTimeout(500); return { c, p }; };
  // For the phone's home screen: the sphere standing in its room. The phone cuts it round, so everything important is in the middle.
  for (const [name, px] of [['icon-maskable-512', 512], ['icon-180', 180]]) {
    const { c, p } = await open(px);
    await p.evaluate(() => {
      const S = mood.stage, W = innerWidth, x = ['Calm', 'Happy'].map(w => ({ p: Content.word[w].p, e: Content.word[w].e, word: w })), look = mood.mixLook(x), y = W * 0.49, r = W * 0.33;
      document.querySelector('#app').style.display = document.querySelector('#toast').style.display = 'none'; clearInterval(mood.ui.turn); S.maxDpr = 1; S.size(); S.tick = null; S.still = true; S.t = 3; S.dark.set(0); S.setRoom(look, true);
      S.day.look = look; S.day.next = null; S.day.breathe = 0; S.day.place(W / 2, y, r, 1); S.day.f.set(y + r + 2); S.floor.set(y + r + 2); S.now.a.set(0); S.roomStep(0.016); S.day.step(0.016, true); S.draw();
    });
    await p.waitForTimeout(250); await p.screenshot({ path: OUT + name + '.png' }); await c.close(); res.push(name);
  }
  // Everywhere else: only the sphere, with nothing behind it.
  for (const px of [512, 192]) {
    const { c, p } = await open(px);
    const url = await p.evaluate(n => { const x = ['Calm', 'Happy'].map(w => ({ p: Content.word[w].p, e: Content.word[w].e, word: w })); return mood.stage.sprite(mood.mixLook(x), n); }, Math.round(px * 0.9));
    const q = await c.newPage(); await q.setContent('<body style="margin:0;display:grid;place-items:center;height:100vh;background:transparent"><img src="' + url + '">'); await q.waitForTimeout(200);
    await q.screenshot({ path: OUT + 'icon-' + px + '.png', omitBackground: true }); await c.close(); res.push('icon-' + px);
  }
  return res;
}
