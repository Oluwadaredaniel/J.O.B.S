import nodemailer from 'nodemailer';
import { google } from 'googleapis';
import { GoogleGenAI } from "@google/genai";
import Job from '../models/Job.js';
import Profile from '../models/Profile.js';
import Integration from '../models/Integration.js';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Helper to encode email for Gmail API
const makeBody = (to, from, subject, message) => {
    const str = [
      "Content-Type: text/plain; charset=\"UTF-8\"\n",
      "MIME-Version: 1.0\n",
      "Content-Transfer-Encoding: 7bit\n",
      "to: ", to, "\n",
      "from: ", from, "\n",
      "subject: ", subject, "\n\n",
      message
    ].join('');

    return Buffer.from(str).toString("base64").replace(/\+/g, '-').replace(/\//g, '_');
};

/**
 * Mail Agent
 * Generates and sends professional follow-up emails.
 * Uses REAL Gmail Integration if available.
 */
export const sendFollowUp = async (userId, jobId) => {
  console.log(`[Mail] Initiating follow-up sequence for Job ${jobId}...`);

  try {
    const job = await Job.findById(jobId);
    const profile = await Profile.findOne({ userId });
    
    if (!job) throw new Error('Job not found');

    // 1. Generate Email Content using AI
    console.log(`[Mail] Generating email content via Gemini...`);
    const prompt = `
      Write a professional, concise follow-up email to a recruiter.
      Context: applied 1 week ago.
      Job: ${job.title} at ${job.company}.
      Candidate: ${profile ? profile.title : 'Applicant'}.
      Tone: Polite, enthusiastic, professional.
      
      Output JSON: { "subject": "...", "body": "..." }
    `;

    const aiResponse = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: { responseMimeType: "application/json" }
    });

    const emailContent = JSON.parse(aiResponse.text);

    // 2. Check for Gmail Integration
    const integration = await Integration.findOne({ userId, provider: 'google' });

    if (integration) {
        console.log(`[Mail] Gmail Integration Found. Sending real email...`);
        
        const oauth2Client = new google.auth.OAuth2(
            process.env.GOOGLE_CLIENT_ID,
            process.env.GOOGLE_CLIENT_SECRET
        );
        
        oauth2Client.setCredentials({
            access_token: integration.accessToken,
            refresh_token: integration.refreshToken
        });

        // Refresh token listener to keep connection alive
        oauth2Client.on('tokens', async (tokens) => {
            if (tokens.refresh_token) integration.refreshToken = tokens.refresh_token;
            if (tokens.access_token) integration.accessToken = tokens.access_token;
            await integration.save();
        });

        const gmail = google.gmail({ version: 'v1', auth: oauth2Client });
        
        // Get user profile to find "from" email
        const userProfile = await gmail.users.getProfile({ userId: 'me' });
        const userEmail = userProfile.data.emailAddress;

        // In a real app, 'to' would be scraped from the Job. For safety/demo, we send to self.
        const raw = makeBody(userEmail, userEmail, emailContent.subject, emailContent.body);

        await gmail.users.messages.send({
            userId: 'me',
            requestBody: { raw }
        });

        console.log(`[Mail] 📧 Email SENT via Gmail API to ${userEmail} (Self-Test)`);
        return { success: true, method: 'gmail', subject: emailContent.subject };

    } else {
        // Fallback to Mock if no Gmail connected
        console.log(`[Mail] No Gmail Integration. Using Mock Transport.`);
        
        const transporter = nodemailer.createTransport({
            host: "smtp.ethereal.email",
            port: 587,
            secure: false, 
            auth: { user: "demo_user", pass: "demo_pass" },
        });

        const messageInfo = {
            from: '"JOBS AI Agent" <agent@jobs-ai.com>',
            to: "recruiter@example.com", 
            subject: emailContent.subject,
            text: emailContent.body,
        };

        // await transporter.sendMail(messageInfo); 
        console.log(`[Mail] (Mock) Email generated: ${emailContent.subject}`);
        return { success: true, method: 'mock', subject: emailContent.subject };
    }

  } catch (error) {
    console.error(`[Mail] Error: ${error.message}`);
    throw error;
  }
};