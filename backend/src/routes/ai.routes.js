import express from 'express';
import { GoogleGenAI } from "@google/genai";
import jwt from 'jsonwebtoken';

const router = express.Router();
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = { _id: decoded.id };
      next();
    } catch (error) {
      res.status(401).json({ message: 'Not authorized' });
    }
  } else {
    res.status(401).json({ message: 'Not authorized' });
  }
};

// @route   POST /api/ai/improve-content
// @desc    Rewrite text using Gemini
router.post('/improve-content', protect, async (req, res) => {
  const { content, context } = req.body;

  try {
    const prompt = `
      Act as a professional Resume Writer.
      Rewrite the following resume bullet point to be more impactful, quantified, and action-oriented.
      Target Role Context: ${context}

      Original: "${content}"

      Provide 3 distinct variations (Conservative, High Impact, Concise) separated by newlines.
      Do not include intro text, just the bullets.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });

    res.json({ suggestion: response.text });
  } catch (error) {
    console.error("AI Error:", error);
    res.status(500).json({ message: "AI generation failed" });
  }
});

export default router;