import { chromium } from 'playwright';
import Job from '../models/Job.js';
import Integration from '../models/Integration.js';

/**
 * Scout Agent - Advanced Stealth Mode
 * Uses Session Injection to browse LinkedIn/Google Jobs as the user.
 */
export const scoutJobs = async (userId, preferences) => {
  console.log(`[Scout] 🕵️‍♂️ Initializing Stealth Ops for User ${userId}...`);
  
  // 1. Retrieve the Session
  const linkedInSession = await Integration.findOne({ userId, provider: 'linkedin' });
  
  if (!linkedInSession || !linkedInSession.sessionCookies || linkedInSession.sessionCookies.length === 0) {
    console.warn(`[Scout] ❌ ABORT: No LinkedIn Session Cookies found.`);
    return [];
  }

  const browser = await chromium.launch({ 
    headless: true,
    args: [
      '--disable-blink-features=AutomationControlled',
      '--no-sandbox', 
      '--disable-setuid-sandbox',
    ]
  });

  const context = await browser.newContext({
    userAgent: linkedInSession.userAgent || 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    viewport: { width: 1440, height: 900 },
  });

  // 2. Inject Cookies
  await context.addCookies(linkedInSession.sessionCookies);

  const page = await context.newPage();
  const foundJobs = [];

  try {
    const keywords = encodeURIComponent(preferences.role || "Software Engineer");
    const location = encodeURIComponent(preferences.location || "Remote");
    const targetUrl = `https://www.linkedin.com/jobs/search/?keywords=${keywords}&location=${location}&f_AL=true&origin=JOB_SEARCH_PAGE_SEARCH_BUTTON`;

    console.log(`[Scout] Navigating to feed...`);
    await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });

    // Check Login State
    const loginButton = page.locator('a.nav__button-secondary'); // "Sign in" button class usually
    if (await loginButton.count() > 0) {
        console.error('[Scout] ⚠️ Cookie Invalid: Redirected to guest page.');
        linkedInSession.status = 'expired';
        await linkedInSession.save();
        return [];
    }

    // Scroll to populate feed
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
    await page.waitForTimeout(2000);

    // Get Job Cards - Try multiple selectors as LI changes them often
    let jobCards = await page.locator('.job-card-container').all();
    if (jobCards.length === 0) {
        // Fallback for different LI layout
        jobCards = await page.locator('li.occludable-update').all();
    }
    
    console.log(`[Scout] Found ${jobCards.length} potential cards.`);

    let count = 0;
    for (const card of jobCards) {
      if (count >= 5) break; 

      try {
          await card.scrollIntoViewIfNeeded();
          await card.click();
          await page.waitForTimeout(2000); // Wait for detail panel

          // Extract Data using Text Locators (More robust than classes)
          // We look for the Header inside the details pane
          const detailsPane = page.locator('.jobs-search__job-details--container, .job-view-layout');
          
          let title = await detailsPane.locator('h2').first().innerText().catch(() => 'Unknown Role');
          let company = await detailsPane.locator('.job-details-jobs-unified-top-card__company-name, .jobs-unified-top-card__company-name').first().innerText().catch(() => 'Unknown Company');
          
          const currentUrl = page.url();

          // Deduplication
          const exists = await Job.findOne({ userId, title, company });
          
          if (!exists && title !== 'Unknown Role') {
              // Get Description
              const description = await detailsPane.locator('#job-details, .jobs-description__content').innerText().catch(() => '');

              if (description) {
                  await Job.create({
                      userId,
                      title: title.replace('\n', ' ').trim(),
                      company: company.replace('\n', ' ').trim(),
                      description: description.substring(0, 5000), // Mongo limit safety
                      source: 'LinkedIn',
                      location: preferences.location,
                      url: currentUrl,
                      status: 'scouted'
                  });
                  console.log(`[Scout] 🎯 Captured: ${title} @ ${company}`);
                  foundJobs.push({ title, company });
                  count++;
              }
          }
      } catch (e) {
          // console.error('Card scrape error', e.message);
          continue;
      }
    }

  } catch (error) {
    console.error('[Scout] Critical:', error.message);
  } finally {
    await browser.close();
  }

  return foundJobs;
};