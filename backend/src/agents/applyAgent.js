import { chromium } from 'playwright';
import fs from 'fs';
import Job from '../models/Job.js';
import Profile from '../models/Profile.js';
import User from '../models/User.js'; // Need User model for email/name
import { generateResumePDF } from '../utils/pdfGenerator.js';

/**
 * Smart Form Filler Helper
 */
async function smartFill(page, labelRegex, value) {
  if (!value) return;
  try {
    const inputByLabel = page.getByLabel(labelRegex).first();
    if (await inputByLabel.isVisible()) {
      await inputByLabel.fill(value);
      return;
    }
  } catch (e) {}
  try {
    const inputByPlaceholder = page.getByPlaceholder(labelRegex).first();
    if (await inputByPlaceholder.isVisible()) {
      await inputByPlaceholder.fill(value);
      return;
    }
  } catch (e) {}
}

/**
 * Apply Agent
 * Now fully autonomous with Server-Side PDF generation.
 */
export const autoApply = async (userId, jobId) => {
  // PRODUCTION SETTING: Headless true for server environments
  const browser = await chromium.launch({ headless: true }); 
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
    viewport: { width: 1280, height: 720 },
    acceptDownloads: true
  });
  const page = await context.newPage();
  
  let resumePath = null;

  try {
    const job = await Job.findById(jobId);
    const profile = await Profile.findOne({ userId });
    const user = await User.findById(userId);

    if (!job || !profile || !user) throw new Error('Job, Profile, or User data missing');

    // ---------------------------------------------------------
    // STEP 0: GENERATE PDF ON THE FLY
    // Use Tailored CV if available, otherwise Master CV
    // ---------------------------------------------------------
    const contentToUse = job.tailoredCv && job.tailoredCv.length > 50 
        ? job.tailoredCv 
        : profile.cvContent;

    const resumeType = job.tailoredCv && job.tailoredCv.length > 50 ? "TAILORED" : "MASTER";
    console.log(`[Apply] 📄 Generating fresh PDF (${resumeType}) for ${user.name}...`);
    
    resumePath = await generateResumePDF(userId, contentToUse, {
      name: user.name,
      email: user.email,
      location: profile.location,
      portfolioUrl: profile.portfolioUrl
    });

    // ---------------------------------------------------------
    // STEP 1: NAVIGATION
    // ---------------------------------------------------------
    console.log(`[Apply] Navigating to ${job.url}`);
    await page.goto(job.url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(2000);

    // ---------------------------------------------------------
    // STEP 2: SMART FILL
    // ---------------------------------------------------------
    console.log('[Apply] Filling forms...');
    
    // Name
    const nameParts = user.name.split(' ');
    await smartFill(page, /First Name|Given Name/i, nameParts[0]);
    await smartFill(page, /Last Name|Family Name/i, nameParts.slice(1).join(' '));
    await smartFill(page, /Email/i, user.email);
    
    if (profile.portfolioUrl) {
       await smartFill(page, /Website|Portfolio|URL/i, profile.portfolioUrl);
    }
    
    if (profile.integrations.linkedin) {
        // Assume user might have stored linkedin URL in profile, if not construct generic
        await smartFill(page, /LinkedIn/i, `linkedin.com/in/${user.name.replace(/\s/g, '').toLowerCase()}`);
    }

    // ---------------------------------------------------------
    // STEP 3: UPLOAD THE GENERATED PDF
    // ---------------------------------------------------------
    const fileInput = page.locator('input[type="file"]').first();
    if (await fileInput.isVisible()) {
       console.log(`[Apply] 📤 Uploading generated resume: ${resumePath}`);
       await fileInput.setInputFiles(resumePath);
       // Wait for upload to process (often there's a progress bar)
       await page.waitForTimeout(3000);
    } else {
       console.warn('[Apply] No file upload input found on this form.');
    }

    // ---------------------------------------------------------
    // STEP 4: SUBMISSION (FULL AUTONOMY ENABLED)
    // ---------------------------------------------------------
    const submitBtn = page.locator('button:has-text("Submit"), button:has-text("Apply")').last();
    if (await submitBtn.isVisible()) {
        console.log('[Apply] Submit button found. EXECUTING SUBMISSION.');
        
        // HIGHLIGHT for debugging visual (if screenshotting)
        await submitBtn.evaluate(node => node.style.border = '5px solid #10b981');
        
        // REAL CLICK
        await submitBtn.click();
        
        // Wait for confirmation
        await page.waitForTimeout(5000);
    } else {
        console.warn('[Apply] Submit button not found. Maybe multi-step form?');
    }

    return { success: true, status: 'application_attempted' };

  } catch (error) {
    console.error(`[Apply] Failed: ${error.message}`);
    await page.screenshot({ path: `error-${jobId}.png` });
    throw error;
  } finally {
    // ---------------------------------------------------------
    // CLEANUP: Delete the temp PDF so server doesn't fill up
    // ---------------------------------------------------------
    if (resumePath && fs.existsSync(resumePath)) {
        fs.unlinkSync(resumePath);
        console.log('[Apply] Cleaned up temp resume file.');
    }
    await browser.close();
  }
};