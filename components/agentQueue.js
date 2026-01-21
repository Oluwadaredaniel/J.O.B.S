import { Queue, Worker } from 'bullmq';
import { scoutJobs } from '../agents/scoutAgent.js';
import { analyzeJob } from '../agents/analystAgent.js';
import { tailorCV, writeCoverLetter } from '../agents/writerAgent.js';
import { autoApply } from '../agents/applyAgent.js';
import { sendWhatsAppAlert } from '../agents/notifyAgent.js';
import { scanEmail } from '../agents/monitorAgent.js';
import { sendFollowUp } from '../agents/mailAgent.js';
import Profile from '../models/Profile.js';

// Connection to Redis
const connection = {
  url: process.env.REDIS_URL || 'redis://localhost:6379'
};

export const agentQueue = new Queue('agent-tasks', { connection });

// Helper: Human-like delay
const randomDelay = (min = 2000, max = 10000) => new Promise(resolve => setTimeout(resolve, Math.random() * (max - min) + min));

// Worker
const worker = new Worker('agent-tasks', async (job) => {
  console.log(`[Worker] Processing job ${job.id} of type ${job.name}`);

  try {
    switch (job.name) {
      case 'SCOUT':
        const foundJobs = await scoutJobs(job.data.userId, job.data.preferences);
        
        // Auto-Pilot Chain: SCOUT -> ANALYZE
        const profile = await Profile.findOne({ userId: job.data.userId });
        if (profile?.autoPilot?.enabled && foundJobs.length > 0) {
          console.log(`[AutoPilot] 🤖 Scheduling Analysis for ${foundJobs.length} new jobs...`);
          for (const newJob of foundJobs) {
            await randomDelay(1000, 3000); 
            await agentQueue.add('ANALYZE', {
              jobId: newJob._id,
              userProfile: {
                skills: profile.skills,
                experienceYears: profile.experienceYears,
                bio: profile.cvContent.substring(0, 500)
              },
              userId: job.data.userId 
            });
          }
        }
        return foundJobs;
      
      case 'ANALYZE':
        const analysis = await analyzeJob(job.data.jobId, job.data.userProfile);
        
        // Auto-Pilot Chain: ANALYZE -> WRITE_CV (Tailor CV first)
        const userProfileForAnalyze = await Profile.findOne({ userId: job.data.userId });
        if (userProfileForAnalyze?.autoPilot?.enabled) {
          const minScore = userProfileForAnalyze.autoPilot.minMatchScore || 80;
          
          if (analysis.matchScore >= minScore) {
             console.log(`[AutoPilot] 🤖 High Match (${analysis.matchScore}%). Starting Tailoring Sequence...`);
             await agentQueue.add('WRITE_CV', {
               userId: job.data.userId,
               jobId: job.data.jobId,
               triggerNext: true // Triggers Cover Letter next
             });
          }
        }
        return analysis;

      case 'WRITE_CV':
        // Auto-Pilot Chain: WRITE_CV -> WRITE_COVER_LETTER
        const cvResult = await tailorCV(job.data.userId, job.data.jobId, job.data.triggerNext);
        
        if (cvResult.triggerNext) {
             console.log(`[AutoPilot] 🤖 CV Tailored. Scheduling Cover Letter...`);
             await agentQueue.add('WRITE_COVER_LETTER', {
               userId: job.data.userId,
               jobId: job.data.jobId,
               triggerApply: true // Triggers Apply next
             });
        }
        return cvResult;
        
      case 'WRITE_COVER_LETTER':
        // Auto-Pilot Chain: WRITE_COVER_LETTER -> APPLY
        const clResult = await writeCoverLetter(job.data.userId, job.data.jobId, job.data.triggerApply);
        
        if (clResult.triggerApply) {
          console.log(`[AutoPilot] 🤖 Cover Letter ready. Proceeding to Apply...`);
          await randomDelay(10000, 30000); // Longer delay before applying for realism
          await agentQueue.add('APPLY', {
            userId: job.data.userId,
            jobId: job.data.jobId
          });
        }
        return clResult;

      case 'APPLY':
        // Now fully server-side autonomous with PDF generation
        return await autoApply(job.data.userId, job.data.jobId);

      case 'MONITOR':
        return await scanEmail(job.data.userId);

      case 'NOTIFY':
        return await sendWhatsAppAlert(job.data.userId, job.data.message);

      case 'MAIL':
        return await sendFollowUp(job.data.userId, job.data.jobId);

      default:
        console.log(`Unknown job type: ${job.name}`);
        return null;
    }
  } catch (err) {
    console.error(`[Worker] Job ${job.id} failed: ${err.message}`);
    throw err;
  }
}, { connection });