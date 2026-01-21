import Profile from '../models/Profile.js';
import { agentQueue } from '../queues/agentQueue.js';

/**
 * Daily Runner
 * This script is designed to run via cron (e.g., every morning at 8 AM).
 * It iterates through all active users and schedules their agents.
 */
export const runDailyTasks = async () => {
  console.log('--- 🌅 STARTING DAILY AGENT CYCLE 🌅 ---');
  
  try {
    // 1. Fetch all profiles
    const profiles = await Profile.find({});
    console.log(`Found ${profiles.length} active profiles.`);

    for (const profile of profiles) {
      console.log(`Scheduling agents for User ${profile.userId}...`);

      // 2. Schedule Scout Agent (Find new jobs)
      await agentQueue.add('SCOUT', {
        userId: profile.userId,
        preferences: profile.preferences || { role: profile.title, location: 'Remote' }
      });

      // 3. Schedule Monitor Agent (Check emails for updates)
      if (profile.integrations.gmail) {
        await agentQueue.add('MONITOR', {
          userId: profile.userId
        });
      }
    }

    console.log('--- DAILY CYCLE SCHEDULED SUCCESSFULLY ---');

  } catch (error) {
    console.error('Daily Runner Error:', error);
  }
};

// Simple interval for demo purposes (Run every 24 hours in prod, here we expose function)
// In server.js, we can trigger this or set a setInterval.