const puppeteer = require('puppeteer-core');

// End-to-end test: fake webcam = canvas stream drawing a real face photo.
// Phase 1 (0-10s): face shown -> tracker should find face, capture baseline, start challenge.
// Phase 2 (10s+): canvas goes black (face gone) -> challenge should fail after ~1.5s
//                 and the result screen should show the focused time.
(async () => {
  const browser = await puppeteer.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: 'new',
    args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
  });
  const page = await browser.newPage();

  page.on('console', msg => console.log('[console.' + msg.type() + ']', msg.text()));
  page.on('pageerror', err => console.log('[pageerror]', err.stack || err.message));

  await page.evaluateOnNewDocument(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const img = new Image();
      img.src = '/test-assets/face.jpg';
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = 640; canvas.height = 480;
      const ctx = canvas.getContext('2d');
      // Fit portrait into 640x480 centered
      const scale = Math.min(640 / img.width, 480 / img.height);
      const w = img.width * scale, h = img.height * scale;
      const drawFace = () => { ctx.fillStyle = '#888'; ctx.fillRect(0, 0, 640, 480); ctx.drawImage(img, (640 - w) / 2, (480 - h) / 2, w, h); };
      const drawBlack = () => { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 640, 480); };
      drawFace();
      let blackout = false;
      setInterval(() => { blackout ? drawBlack() : drawFace(); }, 33);
      setTimeout(() => { blackout = true; console.log('TEST: blackout - face removed'); }, 10000);
      console.log('TEST: fake canvas webcam active');
      return canvas.captureStream(30);
    };
  });

  await page.goto('http://localhost:8734', { waitUntil: 'networkidle2' });
  await page.click('#btn-endless');

  // Poll app state every second for up to 40s
  for (let i = 0; i < 40; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const s = await page.evaluate(() => ({
      t: Math.round(performance.now() / 1000),
      loading: document.getElementById('screen-loading').classList.contains('active'),
      msg: document.getElementById('loading-msg').textContent,
      dot: document.getElementById('dot').classList.contains('visible'),
      calib: document.getElementById('calib-msg').classList.contains('visible'),
      result: document.getElementById('screen-result').classList.contains('active'),
      resultTitle: document.getElementById('result-title').textContent,
      resultTime: document.getElementById('result-time').textContent,
    }));
    console.log('STATE', JSON.stringify(s));
    if (s.result) break;
  }

  // Leaderboard: submit the endless score, expect it listed on the board screen
  const canSubmit = await page.evaluate(() =>
    !document.getElementById('submit-row').classList.contains('hidden'));
  console.log('SUBMIT ROW VISIBLE:', canSubmit);
  if (canSubmit) {
    await page.type('#name-input', 'e2e-bot');
    await page.click('#btn-submit');
    await new Promise(r => setTimeout(r, 1500));
    const board = await page.evaluate(() => ({
      boardActive: document.getElementById('screen-board').classList.contains('active'),
      entries: [...document.querySelectorAll('#board-list li')].map(li => li.textContent),
    }));
    console.log('BOARD', JSON.stringify(board));
  }
  await browser.close();
  console.log('E2E DONE');
})().catch(e => { console.error('SCRIPT ERROR', e); process.exit(1); });
