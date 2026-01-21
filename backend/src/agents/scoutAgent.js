import { chromium } from 'playwright';
import Job from '../models/Job.js';

/**
 * Scout Agent
 * Uses Playwright to browse job boards.
 * UPDATED: Added stealth headers and random mouse movements.
 */
export const scoutJobs = async (userId, preferences) => {
  console.log('[Scout] Launching stealth browser...');
  
  // Real Chrome arguments to avoid bot detection
  const browser = await chromium.launch({ 
    headless: true, // Keep headless for server, but use stealth args
    args: [
      '--disable-blink-features=AutomationControlled',
      '--no-sandbox',
      '--disable-setuid-sandbox'
    ]
  });
  
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    viewport: { width: 1920, height: 1080 },
    locale: 'en-US',
    timezoneId: 'America/New_York'
  });

  const page = await context.newPage();

  // Add init script to mask webdriver
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', {
      get: () => undefined,
    });
  });

  const foundJobs = [];

  try {
    // GLOBAL & ENTRY LEVEL LOGIC
    // If no location provided, default to worldwide/remote
    const locationPart = preferences.location 
        ? preferences.location 
        : "Remote OR Worldwide OR Global";
    
    // Force "Entry Level" into query to help the 17yo candidate
    const rolePart = `${preferences.role} Entry Level`;

    const query = `${rolePart} jobs ${locationPart}`;
    const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}&ibp=htl;jobs`;
    
    console.log(`[Scout] Global Search: ${searchUrl}`);
    await page.goto(searchUrl, { waitUntil: 'networkidle' });

    // Human behavior simulation
    await page.mouse.move(100, 100);
    await page.waitForTimeout(1000 + Math.random() * 2000);

    // Selector for Google Jobs cards (This class name changes often, robust systems use text search)
    // We look for list items that likely contain job info
    const jobCards = await page.locator('li').all(); 

    console.log(`[Scout] Found ${jobCards.length} potential elements. Filtering...`);

    let count = 0;
    for (const card of jobCards) {
      if (count >= 5) break;

      const text = await card.innerText();
      if (!text.includes('Apply') && !text.includes('ago')) continue; // Basic filter

      // Extraction (Heuristic)
      const lines = text.split('\n');
      const title = lines[0]; 
      const company = lines[1] || "Unknown Company";
      
      // Check duplicate
      const exists = await Job.findOne({ userId, title, company });
      if (!exists) {
        const job = await Job.create({
          userId,
          title,
          company,
          description: "Details available on click...", // Deep scraping requires clicking each card
          source: 'Google Jobs',
          location: preferences.location || "Global/Remote", // Default label
          url: page.url(),
          status: 'scouted'
        });
        foundJobs.push(job);
        console.log(`[Scout] + Added: ${title} at ${company}`);
        count++;
      }
    }

  } catch (error) {
    console.error('[Scout] Error during scouting:', error);
  } finally {
    await browser.close();
  }

  return foundJobs;
};