import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import os from 'os';

/**
 * Generates a professional PDF from Markdown/Text content on the fly.
 * This runs on the server, removing the need for the user to manually export files.
 */
export const generateResumePDF = async (userId, cvContent, userProfile) => {
  // Use Chromium for PDF generation
  const browser = await chromium.launch({ 
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'] // Safer for containers
  });
  const page = await browser.newPage();

  // Create a professional HTML template for the CV
  // We inject the CV content into a clean, minimal design
  const htmlContent = `
    <html>
      <head>
        <style>
          body { font-family: 'Helvetica', 'Arial', sans-serif; padding: 40px; color: #333; line-height: 1.5; }
          h1 { color: #2c3e50; border-bottom: 2px solid #2c3e50; padding-bottom: 10px; }
          .header { text-align: center; margin-bottom: 30px; }
          .contact { font-size: 12px; color: #666; margin-top: 5px; }
          .section-title { font-size: 14px; font-weight: bold; text-transform: uppercase; border-bottom: 1px solid #ccc; margin-top: 20px; margin-bottom: 10px; color: #444; }
          .content { white-space: pre-wrap; font-size: 12px; }
          a { color: #3b82f6; text-decoration: none; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>${userProfile.name || 'Candidate'}</h1>
          <div class="contact">
            ${userProfile.email} | ${userProfile.location || 'Remote'}
            ${userProfile.portfolioUrl ? `| <a href="${userProfile.portfolioUrl}">${userProfile.portfolioUrl}</a>` : ''}
          </div>
        </div>
        
        <div class="content">
          ${cvContent}
        </div>
      </body>
    </html>
  `;

  await page.setContent(htmlContent);

  // ROBUST PATH HANDLING: Use system temp dir to avoid permission issues
  const tempDir = os.tmpdir();
  const filePath = path.join(tempDir, `resume_${userId}_${Date.now()}.pdf`);

  // Generate PDF
  await page.pdf({
    path: filePath,
    format: 'A4',
    margin: {
      top: '20mm',
      left: '20mm',
      right: '20mm',
      bottom: '20mm'
    }
  });

  await browser.close();
  
  console.log(`[PDF Factory] Generated Resume at system temp path: ${filePath}`);
  return filePath;
};