
// DYNAMIC CONFIGURATION
const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
const API_URL = (import.meta as any).env.VITE_API_URL || (isLocal 
  ? 'http://localhost:5000/api' 
  : 'https://jobs-ai-backend.onrender.com/api'); 

const getHeaders = (token: string) => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${token}`
});

export const api = {
  // Auth
  login: async (email: string, password: string) => {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) throw new Error('Login failed');
    return res.json();
  },

  register: async (name: string, email: string, password: string) => {
    const res = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
    if (!res.ok) throw new Error('Registration failed');
    return res.json();
  },

  googleAuth: async (credential: string) => {
    const res = await fetch(`${API_URL}/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential }),
    });
    if (!res.ok) throw new Error('Google Auth failed');
    return res.json();
  },

  // Profile
  getProfile: async (token: string) => {
    const res = await fetch(`${API_URL}/profile`, {
      headers: getHeaders(token),
    });
    return res.json();
  },

  updateProfile: async (token: string, data: any) => {
    const res = await fetch(`${API_URL}/profile`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify(data),
    });
    return res.json();
  },

  // Jobs & Stats
  getJobs: async (token: string) => {
    const res = await fetch(`${API_URL}/jobs`, {
      headers: getHeaders(token),
    });
    return res.json();
  },

  getStats: async (token: string) => {
    const res = await fetch(`${API_URL}/jobs/stats`, {
      headers: getHeaders(token),
    });
    return res.json();
  },

  triggerScout: async (token: string, preferences: any) => {
    const res = await fetch(`${API_URL}/jobs/scout`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify(preferences),
    });
    return res.json();
  },

  analyzeCv: async (token: string, jobId: string) => {
    const res = await fetch(`${API_URL}/jobs/${jobId}/analyze`, {
      method: 'POST',
      headers: getHeaders(token),
    });
    return res.json();
  },

  generateCoverLetter: async (token: string, jobId: string) => {
    const res = await fetch(`${API_URL}/jobs/${jobId}/generate-cover-letter`, {
      method: 'POST',
      headers: getHeaders(token),
    });
    return res.json();
  },

  triggerFollowUp: async (token: string, jobId: string) => {
    const res = await fetch(`${API_URL}/jobs/${jobId}/follow-up`, {
      method: 'POST',
      headers: getHeaders(token),
    });
    return res.json();
  },

  triggerApply: async (token: string, jobId: string) => {
    const res = await fetch(`${API_URL}/jobs/${jobId}/apply`, {
      method: 'POST',
      headers: getHeaders(token),
    });
    return res.json();
  },

  improveContent: async (token: string, content: string, context: string) => {
    const res = await fetch(`${API_URL}/ai/improve-content`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify({ content, context }),
    });
    return res.json();
  },

  // Integrations
  getIntegrations: async (token: string) => {
    const res = await fetch(`${API_URL}/integrations`, {
      headers: getHeaders(token),
    });
    return res.json();
  },

  // THE GOD MODE FUNCTION
  saveSession: async (token: string, provider: string, cookieString: string) => {
    const res = await fetch(`${API_URL}/integrations/session`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify({ provider, cookieString }),
    });
    if (!res.ok) throw new Error('Failed to save session');
    return res.json();
  },

  toggleIntegration: async (token: string, provider: string, action: 'connect' | 'disconnect') => {
    const res = await fetch(`${API_URL}/integrations/${action}`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify({ provider }),
    });
    return res.json();
  },

  connectGoogle: async (token: string, code: string) => {
    const res = await fetch(`${API_URL}/integrations/connect`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify({ provider: 'google', code }),
    });
    if (!res.ok) throw new Error('Failed to connect Google');
    return res.json();
  }
};