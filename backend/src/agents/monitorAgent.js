import { google } from 'googleapis';
import { GoogleGenAI, Type } from "@google/genai";
import Integration from '../models/Integration.js';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Helper to pause execution (Rate Limit protection)
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Monitor Agent
 * 1. Fetches REAL emails from Gmail using stored OAuth tokens.
 * 2. Uses Gemini to classify them.
 * 3. Auto-refreshes tokens and saves them.
 */
export const scanEmail = async (userId) => {
  console.log(`[Monitor] 🔍 Accessing Inbox for User ${userId}...`);

  try {
    // 1. Get Stored Tokens
    const integration = await Integration.findOne({ userId, provider: 'google' });
    if (!integration) {
      console.log('[Monitor] No Google integration found for this user.');
      return;
    }

    // 2. Setup Google Client
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET
    );
    
    oauth2Client.setCredentials({
      access_token: integration.accessToken,
      refresh_token: integration.refreshToken // Crucial for long-running agents
    });

    // CRITICAL: Listen for token updates and save them!
    oauth2Client.on('tokens', async (tokens) => {
      console.log('[Monitor] 🔄 OAuth Token Refresh detected. Saving to DB...');
      if (tokens.refresh_token) {
        integration.refreshToken = tokens.refresh_token;
      }
      if (tokens.access_token) {
        integration.accessToken = tokens.access_token;
      }
      integration.expiresAt = new Date(tokens.expiry_date);
      await integration.save();
    });

    const gmail = google.gmail({ version: 'v1', auth: oauth2Client });

    // 3. Search for recent relevant emails (Last 24 hours)
    // Query: Unread emails containing keywords like "interview", "application", "offer"
    const res = await gmail.users.messages.list({
      userId: 'me',
      q: 'is:unread newer_than:1d (subject:interview OR subject:application OR subject:update OR subject:offer)',
      maxResults: 10 // Safety limit
    });

    const messages = res.data.messages || [];
    console.log(`[Monitor] Found ${messages.length} potential emails.`);

    const results = [];

    for (const msg of messages) {
      await sleep(1000); // Rate limiting

      // Fetch full email content
      const emailData = await gmail.users.messages.get({
        userId: 'me',
        id: msg.id
      });

      const headers = emailData.data.payload.headers;
      const subject = headers.find(h => h.name === 'Subject')?.value || 'No Subject';
      const sender = headers.find(h => h.name === 'From')?.value || 'Unknown';
      const bodySnippet = emailData.data.snippet; 

      console.log(`[Monitor] Analyzing: "${subject}" from ${sender}`);

      // 4. AI Classification
      const prompt = `
        Classify this recruiting email.
        Subject: "${subject}"
        Sender: "${sender}"
        Snippet: "${bodySnippet}"
        
        Categories: INTERVIEW_INVITE, REJECTION, OFFER, APPLICATION_RECEIVED, SPAM.
        Return JSON only.
      `;

      const aiResponse = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: { 
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              category: { type: Type.STRING, enum: ["INTERVIEW_INVITE", "REJECTION", "OFFER", "APPLICATION_RECEIVED", "SPAM"] },
              confidence: { type: Type.NUMBER }
            }
          }
        }
      });

      const classification = JSON.parse(aiResponse.text);
      console.log(`[Monitor] AI Verdict: ${classification.category}`);

      if (classification.category === 'INTERVIEW_INVITE') {
        results.push({ type: 'interview', snippet: bodySnippet });
        // Trigger generic alert, the queue worker can handle specific notifications later if needed
      }
      
      // Optional: Mark as read to avoid re-processing
      // await gmail.users.messages.modify({ userId: 'me', id: msg.id, requestBody: { removeLabelIds: ['UNREAD'] } });
    }

    return results;

  } catch (error) {
    console.error(`[Monitor] Error: ${error.message}`);
    throw error;
  }
};