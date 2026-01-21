import axios from 'axios';
import Profile from '../models/Profile.js';

/**
 * Notify Agent
 * Sends real-time alerts via Meta WhatsApp Cloud API.
 */
export const sendWhatsAppAlert = async (userId, message) => {
  console.log(`[Notify] Sending WhatsApp to User ${userId}: ${message}`);

  try {
    const profile = await Profile.findOne({ userId });
    
    // Check if phone number is configured
    if (!profile || !profile.phoneNumber) {
      console.log(`[Notify] No phone number configured for user. Skipping alert.`);
      return;
    }

    const phoneNumber = profile.phoneNumber.replace(/\D/g, ''); // Sanitize to numbers only

    const url = `https://graph.facebook.com/v17.0/${process.env.WHATSAPP_PHONE_ID}/messages`;
    
    // This call will only work if env vars are set with valid Meta credentials
    if (!process.env.WHATSAPP_TOKEN) {
      console.log(`[Notify] Mock Success (Env not set): Sending to ${phoneNumber} -> ${message}`);
      return;
    }

    await axios.post(url, {
      messaging_product: "whatsapp",
      to: phoneNumber,
      type: "template",
      template: {
        name: "job_alert",
        language: { code: "en_US" },
        components: [
          {
            type: "body",
            parameters: [{ type: "text", text: message }]
          }
        ]
      }
    }, {
      headers: {
        Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
        "Content-Type": "application/json"
      }
    });

    console.log(`[Notify] Alert sent successfully!`);
  } catch (error) {
    // Don't crash the queue if WhatsApp fails
    console.error(`[Notify] Error: ${error.response?.data?.error?.message || error.message}`);
  }
};