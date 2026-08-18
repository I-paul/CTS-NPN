const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch();
  const page = await browser.newPage();
  
  page.on('console', msg => {
    console.log(`[Browser Console ${msg.type()}] ${msg.text()}`);
  });
  
  page.on('pageerror', err => {
    console.log(`[Browser PageError] ${err.toString()}`);
  });

  page.on('requestfailed', request => {
    console.log(`[Request Failed] ${request.url()} - ${request.failure()?.errorText}`);
  });
  
  page.on('response', async response => {
    if (!response.ok()) {
      console.log(`[Response Error] ${response.url()} - ${response.status()} ${response.statusText()}`);
    }
  });

  try {
    await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0', timeout: 10000 });
    
    // Check if there's any Vite error overlay
    const hasViteError = await page.evaluate(() => !!document.querySelector('vite-error-overlay'));
    if (hasViteError) {
      console.log("[Vite Error Overlay] Present");
      const errText = await page.evaluate(() => document.querySelector('vite-error-overlay')?.shadowRoot?.innerHTML || document.body.innerHTML);
      console.log("[Vite Error Overlay Content]", errText.substring(0, 500));
    }
  } catch (e) {
    console.log('[Puppeteer error]', e.toString());
  }
  
  await browser.close();
})();
