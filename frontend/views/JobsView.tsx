import React, { useEffect, useState, useRef } from 'react';
import { api } from '../services/api';
import { Job } from '../types';
import { Search, MapPin, DollarSign, ExternalLink, RefreshCw, BrainCircuit, Mail, FileText, Send, Loader2 } from 'lucide-react';

interface JobsViewProps {
  token: string;
}

export const JobsView: React.FC<JobsViewProps> = ({ token }) => {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [scouting, setScouting] = useState(false);
  const [activeActionId, setActiveActionId] = useState<string | null>(null);
  
  // Polling control
  const pollInterval = useRef<any>(null);

  const fetchJobs = async () => {
    try {
      const data = await api.getJobs(token);
      setJobs(data);
    } catch (error) {
      console.error("Failed to fetch jobs", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
    return () => stopPolling();
  }, [token]);

  const startPolling = () => {
      if (pollInterval.current) return;
      // Poll every 2 seconds for 30 seconds to catch agent updates
      let count = 0;
      pollInterval.current = setInterval(() => {
          fetchJobs();
          count++;
          if (count > 15) stopPolling(); // Stop after 30s
      }, 2000);
  };

  const stopPolling = () => {
      if (pollInterval.current) {
          clearInterval(pollInterval.current);
          pollInterval.current = null;
      }
  };

  const handleScout = async () => {
    setScouting(true);
    try {
      await api.triggerScout(token, { role: "Software Engineer", location: "Remote" });
      startPolling(); // Start watching for results
    } catch (error) {
      console.error(error);
    } finally {
      // Keep loading state true for a moment to show reaction, but rely on polling for data
      setTimeout(() => setScouting(false), 2000);
    }
  };

  const handleAction = async (jobId: string, action: () => Promise<any>, actionType: string) => {
    setActiveActionId(jobId);
    try {
        await action();
        startPolling(); // Watch for status changes (e.g. status -> 'applied')
    } catch (e) {
        alert(`Failed to ${actionType}`);
    } finally {
        setActiveActionId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-100">Job Pipeline</h2>
          <p className="text-slate-500 text-sm">Real-time opportunities scouted by agents</p>
        </div>
        <button 
          onClick={handleScout}
          disabled={scouting}
          className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${scouting ? 'animate-spin' : ''}`} />
          {scouting ? 'Scouting Active...' : 'Run Scout Agent'}
        </button>
      </div>

      {loading ? (
        <div className="text-center py-20 text-slate-500 flex flex-col items-center gap-4">
            <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
            <p>Syncing pipeline...</p>
        </div>
      ) : jobs.length === 0 ? (
        <div className="text-center py-20 bg-slate-900 rounded-xl border border-slate-800">
          <Search className="w-12 h-12 text-slate-600 mx-auto mb-4" />
          <h3 className="text-slate-300 font-medium">Pipeline Empty</h3>
          <p className="text-slate-500 mt-2">No active jobs found. Trigger the Scout Agent to find new leads.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {jobs.map((job: any) => (
            <div key={job._id} className="bg-slate-900 border border-slate-800 rounded-xl p-6 hover:border-slate-700 transition-all group relative">
              {activeActionId === job._id && (
                  <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-[1px] z-10 flex items-center justify-center rounded-xl">
                      <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                  </div>
              )}
              
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-lg font-semibold text-white group-hover:text-blue-400 transition-colors">
                    {job.title}
                  </h3>
                  <div className="flex items-center gap-2 text-slate-400 mt-1">
                    <span className="font-medium text-slate-300">{job.company}</span>
                    <span>•</span>
                    <span className="text-xs px-2 py-0.5 rounded bg-slate-800 border border-slate-700">
                      {job.source}
                    </span>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                   {job.matchScore > 0 && (
                     <div className={`px-3 py-1 rounded-full text-xs font-bold border ${
                       job.matchScore > 80 ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 
                       'bg-amber-500/10 text-amber-400 border-amber-500/20'
                     }`}>
                       {job.matchScore}% Match
                     </div>
                   )}
                   <span className={`text-xs font-medium px-2 py-0.5 rounded ${
                     job.status === 'applied' ? 'bg-emerald-500/10 text-emerald-400' : 'text-slate-600 bg-slate-950'
                   } capitalize`}>{job.status}</span>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-6 text-sm text-slate-500">
                {job.location && (
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4" /> {job.location}
                  </div>
                )}
                {job.salary && (
                  <div className="flex items-center gap-1.5">
                    <DollarSign className="w-4 h-4" /> {job.salary}
                  </div>
                )}
              </div>

              {job.coverLetter && (
                <div className="mt-4 p-3 bg-slate-950 rounded-lg border border-slate-800">
                  <p className="text-xs text-slate-400 font-mono line-clamp-2">{job.coverLetter}</p>
                </div>
              )}

              <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between">
                <div className="flex gap-2">
                  <button 
                    onClick={() => handleAction(job._id, () => api.analyzeCv(token, job._id), 'Analyze')}
                    disabled={job.status === 'analyzing' || job.status === 'applied'}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-purple-500/10 text-purple-400 hover:bg-purple-500/20 text-xs font-medium transition-colors border border-purple-500/20"
                  >
                    <BrainCircuit className="w-3.5 h-3.5" />
                    {job.status === 'analyzing' ? 'Analyzing...' : 'AI Analyze'}
                  </button>
                  
                  <button 
                    onClick={() => handleAction(job._id, () => api.generateCoverLetter(token, job._id), 'Write CL')}
                    disabled={!!job.coverLetter || job.status === 'applied'}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-pink-500/10 text-pink-400 hover:bg-pink-500/20 text-xs font-medium transition-colors border border-pink-500/20"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    {job.coverLetter ? 'CL Ready' : 'Write CL'}
                  </button>
                  
                  <button 
                    onClick={() => handleAction(job._id, () => api.triggerApply(token, job._id), 'Apply')}
                    disabled={job.status === 'applied'}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 text-xs font-medium transition-colors border border-emerald-500/20"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {job.status === 'applied' ? 'Applied' : 'Auto Apply'}
                  </button>

                  <button 
                    onClick={() => handleAction(job._id, () => api.triggerFollowUp(token, job._id), 'Follow Up')}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs font-medium transition-colors"
                  >
                     <Mail className="w-3.5 h-3.5" />
                    Follow Up
                  </button>
                </div>
                <a 
                  href={job.url} 
                  target="_blank" 
                  rel="noreferrer"
                  className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-white transition-colors"
                >
                  View Job <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};