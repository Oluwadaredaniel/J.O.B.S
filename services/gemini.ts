// DEPRECATED
// All AI logic has been moved to backend/src/agents/* and backend/src/routes/ai.routes.js
// This ensures API keys are not exposed to the client.

export const analyzeJobMatch = async () => {
  console.warn("Client-side AI calls are disabled. Use the backend API.");
  return "Error: Client-side AI disabled.";
};

export const improveCVBullet = async () => {
  console.warn("Client-side AI calls are disabled. Use the backend API.");
  return "Error: Client-side AI disabled.";
};