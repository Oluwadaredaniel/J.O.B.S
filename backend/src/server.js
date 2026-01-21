import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/db.js';

// Route Imports
import authRoutes from './routes/auth.routes.js';
import jobRoutes from './routes/jobs.routes.js';
import profileRoutes from './routes/profile.routes.js';
import aiRoutes from './routes/ai.routes.js';
import integrationRoutes from './routes/integration.routes.js';

// Cron
import { runDailyTasks } from './cron/dailyRunner.js';

dotenv.config();

// Connect to MongoDB
connectDB();

const app = express();

// Middleware
// CORS Configuration: Allow localhost and the Production Frontend URL
const allowedOrigins = [
  'http://localhost:3000', 
  'http://localhost:5173', 
  process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) !== -1 || !process.env.FRONTEND_URL) {
      callback(null, true);
    } else {
      // In production, we might want to restrict this, but for now we log it
      console.log(`[CORS] Request from origin: ${origin}`);
      callback(null, true); 
    }
  },
  credentials: true
}));

app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/integrations', integrationRoutes);

// Health Check / Root
app.get('/', (req, res) => {
  res.status(200).send('J.O.B.S. AI Backend is operational. Agents are ready.');
});

// Error Handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Server Error', error: err.message });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  
  // Start the "Daily" Runner on a timer
  console.log('Initializing Agent Scheduler...');
  setInterval(() => {
    runDailyTasks();
  }, 1000 * 60 * 60); // Runs every hour
});