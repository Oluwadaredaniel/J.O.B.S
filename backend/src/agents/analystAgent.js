import { GoogleGenAI, Type } from "@google/genai";
import Job from '../models/Job.js';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Analyst Agent
 * Analyzes a job description against a user's profile using Gemini 3.
 * Returns a match score and structured analysis.
 */
export const analyzeJob = async (jobId, userProfile) => {
  try {
    const job = await Job.findById(jobId);
    if (!job) throw new Error('Job not found');

    console.log(`[Analyst] Analyzing job: ${job.title} at ${job.company}`);

    // LAX / ENTRY LEVEL PROMPT
    const prompt = `
      You are a Career Coach helping a young (17yo) entry-level candidate.
      Evaluate if this job is a reasonable opportunity for them to apply to.
      
      CANDIDATE PROFILE:
      Skills: ${userProfile.skills.join(', ')}
      Experience: ${userProfile.experienceYears} years (Entry Level)
      Bio: ${userProfile.bio}

      JOB DESCRIPTION:
      ${job.description}

      INSTRUCTIONS:
      1. Be LENIENT on "years of experience" requirements. If the job asks for 1-3 years, treat it as a match if they have the skills.
      2. Focus on POTENTIAL and SKILL MATCH over corporate history.
      3. If the role is "Senior" or "Lead", give a low score (0-20).
      4. If the role is "Junior", "Associate", "Entry Level", or "Intern", boost the score.
      
      Output JSON only.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            matchScore: { type: Type.NUMBER, description: "0-100 score. Be generous for entry level." },
            missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            strength: { type: Type.STRING, description: "Why they might get this job despite age" },
            coverLetterFocus: { type: Type.STRING, description: "What to emphasize (e.g. portfolio, passion)" }
          },
          required: ["matchScore", "missingSkills", "strength", "coverLetterFocus"]
        }
      }
    });

    const analysis = JSON.parse(response.text);

    // Update Job in DB
    job.matchScore = analysis.matchScore;
    job.analysis = {
      missingSkills: analysis.missingSkills,
      strength: analysis.strength,
      coverLetterFocus: analysis.coverLetterFocus
    };
    job.status = 'analyzing'; // Transition state
    await job.save();

    console.log(`[Analyst] Analysis complete. Score: ${analysis.matchScore}`);
    return analysis;

  } catch (error) {
    console.error('[Analyst] Error:', error);
    throw error;
  }
};