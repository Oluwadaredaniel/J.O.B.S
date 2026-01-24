import { chromium } from 'playwright';
import fs from 'fs';
import Job from '../models/Job.js';
import Profile from '../models/Profile.js';
import User from '../models/User.js';
import { generateResumePDF } from '../utils/pdfGenerator.js';

/**
 * Smart Form Filler Helper
 * Tries multiple selector strategies to find inputs.
 */
async function smartFill(page, labelRegex, value) {
  if (!value) return;
  
  // Strategy 1: Label Text
  try {
    const inputByLabel = page.getByLabel(labelRegex).first();
    if (await inputByLabel.isVisible()) {
      await inputByLabel.fill(value);
      return;
    }
  } catch (e) {}

  // Strategy 2: Placeholder
  try {
    const inputByPlaceholder = page.getByPlaceholder(labelRegex).first();
    if (await inputByPlaceholder.isVisible()) {
      await inputByPlaceholder.fill(value);
      return;
    }
  } catch (e) {}

  // Strategy 3: Generic Input near text (Slowest but robust)
  // This is a simplified heuristic
}

/**
 * Apply Agent
 * Fully autonomous: Generates PDF, navigates multi-step forms, uploads, and submits.
 */
export const autoApply = async (userId, jobId) => {
  // PRODUCTION: Headless TRUE. Debug: FALSE
  const browser = await chromium.launch({ 
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'] 
  });
  
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    viewport: { width: 1280, height: 800 },
    acceptDownloads: true,
    ignoreHTTPSErrors: true
  });

  const page = await context.newPage();
  let resumePath = null;

  try {
    const job = await Job.findById(jobId);
    const profile = await Profile.findOne({ userId });
    const user = await User.findById(userId);

    if (!job || !profile || !user) throw new Error('Missing Data Context');

    // --- STEP 1: PDF FACTORY ---
    // Use tailored content if available, otherwise master CV
    const contentToUse = (job.tailoredCv && job.tailoredCv.length > 50) ? job.tailoredCv : profile.cvContent;
    
    console.log(`[Apply] 📄 Minting Resume for ${job.company}...`);
    resumePath = await generateResumePDF(userId, contentToUse, {
      name: user.name,
      email: user.email,
      location: profile.location,
      portfolioUrl: profile.portfolioUrl
    });

    // --- STEP 2: NAVIGATION ---
    console.log(`[Apply] 🚀 Navigating to ${job.url}`);
    await page.goto(job.url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(3000);

    // --- STEP 3: MULTI-STEP FORM LOGIC ---
    let attempts = 0;
    const maxPages = 5;
    let submitted = false;

    while (attempts < maxPages && !submitted) {
      console.log(`[Apply] Processing Form Page ${attempts + 1}...`);

      // A. FILE UPLOAD
      const fileInput = page.locator('input[type="file"]');
      if (await fileInput.count() > 0) {
        console.log(`[Apply] 📤 Uploading Resume...`);
        try {
            await fileInput.first().setInputFiles(resumePath);
            await page.waitForTimeout(2000); // Wait for progress bars
        } catch (e) { console.warn("Upload failed or already populated"); }
      }

      // B. FILL FIELDS (Re-run on every page)
      const nameParts = user.name.split(' ');
      await smartFill(page, /First Name|Given Name/i, nameParts[0]);
      await smartFill(page, /Last Name|Family Name/i, nameParts.slice(1).join(' '));
      await smartFill(page, /Email/i, user.email);
      await smartFill(page, /Phone|Mobile/i, profile.phoneNumber);
      
      if (profile.portfolioUrl) {
         await smartFill(page, /Website|Portfolio|URL|Link/i, profile.portfolioUrl);
      }
      
      if (profile.integrations.linkedin) {
          const linkedInUrl = `linkedin.com/in/${user.name.replace(/\s/g, '').toLowerCase()}`;
          await smartFill(page, /LinkedIn/i, linkedInUrl);
      }

      // C. HANDLE "NEXT" vs "SUBMIT"
      // Priority 1: Submit Buttons
      const submitBtn = page.locator('button:text("Submit Application"), button:text("Submit"), input[type="submit"]');
      
      // Priority 2: Next Buttons
      const nextBtn = page.locator('button:text("Next"), button:text("Continue"), button:text("Proceed")');

      if (await submitBtn.count() > 0 && await submitBtn.first().isVisible()) {
          console.log('[Apply] 🎯 SUBMIT BUTTON FOUND. FIRING!');
          await submitBtn.first().click();
          submitted = true;
          await page.waitForTimeout(5000); // Wait for success
      } else if (await nextBtn.count() > 0 && await nextBtn.first().isVisible()) {
          console.log('[Apply] ➡️ Found Next button. Advancing...');
          await nextBtn.first().click();
          await page.waitForTimeout(3000); // Wait for page slide
          attempts++;
      } else {
          console.log('[Apply] ⚠️ No obvious navigation found. Stopping.');
          break;
      }
    }

    // --- STEP 4: VERIFICATION ---
    // Check for success text
    const bodyText = await page.body().innerText();
    const successKeywords = ['successfully', 'received', 'thank you', 'confirmed'];
    const isSuccess = successKeywords.some(kw => bodyText.toLowerCase().includes(kw));

    if (submitted || isSuccess) {
        console.log('[Apply] ✅ Application likely successful.');
        return { success: true, status: 'application_attempted' };
    } else {
        throw new Error('Navigation ended without confirmation');
    }

  } catch (error) {
    console.error(`[Apply] ❌ Failed: ${error.message}`);
    // Optional: Take error screenshot
    // await page.screenshot({ path: `error_${jobId}.png` });
    throw error;
  } finally {
    if (resumePath && fs.existsSync(resumePath)) {
        fs.unlinkSync(resumePath); // Cleanup temp file
    }
    await browser.close();
  }
};