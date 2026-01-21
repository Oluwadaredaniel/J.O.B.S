import { GoogleGenAI } from "@google/genai";
import Profile from '../models/Profile.js';
import Job from '../models/Job.js';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Writer Agent
 * Rewrites a CV to specifically target a job description.
 */
export const tailorCV = async (userId, jobId, triggerNext = false) => {
  try {
    const profile = await Profile.findOne({ userId });
    const job = await Job.findById(jobId);

    if (!profile || !job) throw new Error('Profile or Job not found');

    console.log(`[Writer] Tailoring CV for ${job.title} at ${job.company}...`);

    const prompt = `
      Act as an expert CV Writer.
      Rewrite the candidate's CV experience bullets to align with the Job Description.
      
      JOB DESCRIPTION:
      ${job.description}

      CANDIDATE CV CONTENT:
      ${profile.cvContent}

      CANDIDATE PORTFOLIO: ${profile.portfolioUrl || "N/A"}

      INSTRUCTIONS:
      1. Identify the top 3 requirements from the JD.
      2. Rewrite candidate's experience to highlight these specific skills.
      3. Use strong action verbs.
      4. IF A PORTFOLIO URL IS PROVIDED, MAKE SURE TO MENTION "Portfolio: ${profile.portfolioUrl}" PROMINENTLY.
      5. Return the result in Markdown format. Keep the structure clean.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });

    const tailoredContent = response.text;

    // SAVE TO JOB MODEL
    job.tailoredCv = tailoredContent;
    await job.save();

    console.log(`[Writer] Tailored CV saved to Job ${job._id}.`);
    
    // Return object to help queue logic
    return { success: true, content: tailoredContent, triggerNext };

  } catch (error) {
    console.error('[Writer] Error:', error);
    throw error;
  }
};

/**
 * Cover Letter Generator
 * Uses Gemini to write a persuasive, tailored cover letter.
 */
export const writeCoverLetter = async (userId, jobId, triggerApply = false) => {
  try {
    const profile = await Profile.findOne({ userId });
    const job = await Job.findById(jobId);

    if (!profile || !job) throw new Error('Profile or Job not found');

    console.log(`[Writer] Generating Cover Letter for ${job.company}...`);

    const prompt = `
      Write a professional and persuasive cover letter for this job application.

      JOB DETAILS:
      Role: ${job.title}
      Company: ${job.company}
      Description: ${job.description}
      Key Focus Area: ${job.analysis?.coverLetterFocus || "General Fit"}

      CANDIDATE DETAILS:
      Name: ${profile.userId.toString()} (Placeholder Name)
      Current Title: ${profile.title}
      Experience: ${profile.experienceYears} years
      Skills: ${profile.skills.join(', ')}
      Portfolio URL: ${profile.portfolioUrl || ""}

      INSTRUCTIONS:
      - Tone: Professional, confident, and enthusiastic.
      - Structure: Hook (Introduction), Body (Skills mapping), Closing (Call to action).
      - CRITICAL: You MUST mention the candidate's portfolio (${profile.portfolioUrl}) as proof of their skills in the body paragraph if the URL is provided.
      - Length: Concise (approx 250 words).
      - Format: Plain text, ready to email.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });

    const coverLetter = response.text;

    // Save to Job model
    job.coverLetter = coverLetter;
    await job.save();

    console.log(`[Writer] Cover Letter saved.`);
    return { success: true, content: coverLetter, triggerApply };

  } catch (error) {
    console.error('[Writer] Cover Letter Error:', error);
    throw error;
  }
};