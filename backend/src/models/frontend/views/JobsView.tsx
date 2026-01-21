import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Job } from '../types';
import { Search, MapPin, DollarSign, ExternalLink, RefreshCw, BrainCircuit, Mail, FileText, Send } from 'lucide-react';

interface JobsViewProps {
  token: string;
}

export const JobsView: React.FC<JobsViewProps> = ({ token }) => {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [scouting, setScouting] = useState(false);
  const [mailing, setMailing] = useState<string | null>(null);
  const [writing, setWriting] = useState<string | null>(null);
  const [applying, setApplying] = useState<string | null>(null);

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
  }, [token]);

  const handleScout = async () => {
    setScouting(true);
    try {
      await api.triggerScout(token, { role: "Software Engineer", location: "Remote" });
      setTimeout(fetchJobs, 2000); 
    } catch (error) {
      console.error(error);
    } finally {
      setScouting(false);
    }
  };

  const handleAnalyze = async (jobId: string) => {
    try {
      await api.analyzeCv(token, jobId);
      fetchJobs();
    } catch (error) {
      console.error(error);
    }
  };

  const handleGenerateCoverLetter = async (jobId: string) => {
    setWriting(jobId);
    try {
      await api.generateCoverLetter(token, jobId);
      alert("Writer Agent dispatched! Cover Letter will be ready shortly.");
    } catch (error) {
      console.error(error);
      alert("Failed to start writer.");
    } finally {
      setWriting(null);
      fetchJobs();
    }
  };

  const handleFollowUp = async (jobId: string) => {
    setMailing(jobId);
    try {
      await api.triggerFollowUp(token, jobId);
      alert("Mail Agent dispatched! The recruiter will be contacted shortly.");
    } catch (error) {
      console.error(error);
      alert("Failed to send follow-up.");
    } finally {
      setMailing(null);
    }
  };

  const handleApply = async (jobId: string) => {
    setApplying(jobId);
    try {
      await api.triggerApply(token, jobId);
      alert("Apply Agent dispatched! It will generate a PDF and submit.");
      setTimeout(fetchJobs, 1000);
    } catch (error) {
      console.error(error);
      alert("Failed to start application.");
    } finally {
      setApplying(null);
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
          {scouting ? 'Scouting...' : 'Run Scout Agent'}
        </button>
      </div>

      {loading ? (
        <div className="text-center py-20 text-slate-500">Loading pipeline...</div>
      ) : jobs.length === 0 ? (
        <div className="text-center py-20 bg-slate-900 rounded-xl border border-slate-800">
          <Search className="w-12 h-12 text-slate-600 mx-auto mb-4" />
          <h3 className="text-slate-300 font-medium">No jobs found yet</h3>
          <p className="text-slate-500 mt-2">Run the scout agent to find opportunities.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {jobs.map((job: any) => (
            <div key={job._id} className="bg-slate-900 border border-slate-800 rounded-xl p-6 hover:border-slate-700 transition-all group">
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
                    onClick={() => handleAnalyze(job._id)}
                    disabled={job.status === 'analyzing' || job.status === 'applied'}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-purple-500/10 text-purple-400 hover:bg-purple-500/20 text-xs font-medium transition-colors border border-purple-500/20"
                  >
                    <BrainCircuit className="w-3.5 h-3.5" />
                    {job.status === 'analyzing' ? 'Analyzing...' : 'AI Analyze'}
                  </button>
                  
                  <button 
                    onClick={() => handleGenerateCoverLetter(job._id)}
                    disabled={writing === job._id || !!job.coverLetter || job.status === 'applied'}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-pink-500/10 text-pink-400 hover:bg-pink-500/20 text-xs font-medium transition-colors border border-pink-500/20"
                  >
                    <FileText className={`w-3.5 h-3.5 ${writing === job._id ? 'animate-pulse' : ''}`} />
                    {writing === job._id ? 'Writing...' : job.coverLetter ? 'CL Ready' : 'Write CL'}
                  </button>
                  
                  {/* AUTO APPLY BUTTON */}
                  <button 
                    onClick={() => handleApply(job._id)}
                    disabled={applying === job._id || job.status === 'applied'}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 text-xs font-medium transition-colors border border-emerald-500/20"
                  >
                    <Send className={`w-3.5 h-3.5 ${applying === job._id ? 'animate-pulse' : ''}`} />
                    {applying === job._id ? 'Applying...' : job.status === 'applied' ? 'Applied' : 'Auto Apply'}
                  </button>

                  <button 
                    onClick={() => handleFollowUp(job._id)}
                    disabled={mailing === job._id}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs font-medium transition-colors"
                  >
                     <Mail className={`w-3.5 h-3.5 ${mailing === job._id ? 'animate-pulse' : ''}`} />
                    {mailing === job._id ? 'Sending...' : 'Follow Up'}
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