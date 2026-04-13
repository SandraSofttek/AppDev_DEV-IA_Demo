import { chromium } from '@playwright/test';

async function main() {
  const browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();
  
  const consoleErrors: string[] = [];
  const consoleMessages: { type: string; text: string }[] = [];
  
  page.on('console', msg => {
    const text = msg.text();
    consoleMessages.push({ type: msg.type(), text });
    if (msg.type() === 'error') {
      consoleErrors.push(text);
    }
  });
  
  page.on('pageerror', err => {
    consoleErrors.push(`Page error: ${err.message}`);
  });
  
  try {
    console.log('Navigating to http://localhost:3001...');
    await page.goto('http://localhost:3001', { waitUntil: 'networkidle', timeout: 30000 });
    
    console.log('Taking screenshot...');
    await page.screenshot({ path: 'screenshot.png', fullPage: true });
    
    const title = await page.title();
    console.log(`Page title: ${title}`);
    
    // Check for login/auth form
    const authForm = await page.$('form');
    const loginInputs = await page.$('input[type="email"], input[type="password"], input[name="email"], input[name="password"]');
    const loginButton = await page.$('button:has-text("Login"), button:has-text("Sign in"), button:has-text("Iniciar")');
    
    console.log('\n=== Page Content ===');
    const bodyText = await page.textContent('body');
    console.log(bodyText?.substring(0, 2000));
    
    console.log('\n=== Form Detection ===');
    console.log('Auth form found:', !!authForm);
    console.log('Login inputs found:', !!loginInputs);
    console.log('Login button found:', !!loginButton);
    
    console.log('\n=== Console Errors ===');
    if (consoleErrors.length > 0) {
      consoleErrors.forEach(err => console.log('ERROR:', err));
    } else {
      console.log('No console errors detected');
    }
    
    console.log('\n=== All Console Messages ===');
    consoleMessages.forEach(msg => {
      console.log(`[${msg.type.toUpperCase()}] ${msg.text}`);
    });
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await browser.close();
  }
}

main();
