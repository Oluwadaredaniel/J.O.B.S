import React, { useEffect, useState } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
} from 'recharts';
import { AgentCard } from '../components/AgentCard';
import { AgentStatus, LogEntry } from '../types';
import { api } from '../services/api';
import { Loader2 } from 'lucide-react';

interface DashboardProps {
  token: string;
}

export const Dashboard: React.FC<DashboardProps> = ({ token }) => {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // Real Integration Status for Agent Fleet View
  const [agentStatus, setAgentStatus] = useState<AgentStatus[]>([
    { id: '1', name: 'Scout-01', type: 'scout', status: 'idle', lastActive: 'Never', tasksCompleted: 0 },
    { id: '2', name: 'Analyst-Alpha', type: 'analyst', status: 'idle', lastActive: 'Never', tasksCompleted: 0 },
    { id: '3', name: 'Writer-Pro', type: 'writer', status: 'idle', lastActive: 'Never', tasksCompleted: 0 },
    { id: '4', name: 'Applier-Bot', type: 'apply', status: 'idle', lastActive: 'Never', tasksCompleted: 0 },
    { id: '5', name: 'Mail-Sentinel', type: 'monitor', status: 'idle', lastActive: 'Never', tasksCompleted: 0 },
    { id: '6', name: 'Alert-Link', type: 'notify', status: 'idle', lastActive: 'Never', tasksCompleted: 0 },
  ]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsData, integrations, profile] = await Promise.all([
          api.getStats(token),
          api.getIntegrations(token),
          api.getProfile(token)
        ]);
        
        setStats(statsData);

        // Derive Agent Status from Real Config & Live Stats
        setAgentStatus(prev => prev.map(agent => {
            const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            
            // Logic to determine if agent is "Working" vs "Idle"
            let status: AgentStatus['status'] = 'idle';
            let tasks = 0;

            if (agent.type === 'scout') {
                status = integrations.linkedin ? 'working' : 'idle';
                tasks = statsData.totalJobs;
            }
            if (agent.type === 'analyst') {
                status = statsData.totalJobs > 0 ? 'working' : 'idle';
                tasks = statsData.totalJobs;
            }
            if (agent.type === 'apply') {
                status = profile.autoPilot?.enabled ? 'working' : 'waiting';
                tasks = statsData.applied;
            }
            if (agent.type === 'monitor') {
                status = integrations.google ? 'working' : 'idle';
                tasks = statsData.interviews * 5; 
            }
            if (agent.type === 'notify') {
                status = profile.phoneNumber ? 'working' : 'idle';
                tasks = statsData.interviews + statsData.applied;
            }
            if (agent.type === 'writer') {
                 status = 'working'; // Always ready
                 tasks = statsData.applied;
            }

            return { 
                ...agent, 
                status, 
                tasksCompleted: tasks,
                // If tasks increased since last fetch, update lastActive (simplified logic for now)
                lastActive: status === 'working' ? 'Just now' : agent.lastActive
            };
        }));

      } catch (error) {
        console.error("Dashboard Load Failed", error);
      } finally {
        setLoading(false);
      }
    };

    if (token) {
        fetchData(); // Initial fetch
        // LIVE PULSE: Poll every 5 seconds to animate the command center
        const interval = setInterval(fetchData, 5000);
        return () => clearInterval(interval);
    }
  }, [token]);

  if (loading) return <div className="flex justify-center items-center h-full"><Loader2 className="w-8 h-8 animate-spin text-blue-500" /></div>;

  return (
    <div className="space-y-6">
      
      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-sm transition-all hover:border-slate-700">
          <h3 className="text-slate-500 text-sm font-medium mb-1">Total Pipeline</h3>
          <p className="text-3xl font-bold text-white">{stats?.totalJobs || 0}</p>
          <p className="text-slate-500 text-xs flex items-center mt-2">
            Scouted Opportunities
          </p>
        </div>
        <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-sm transition-all hover:border-slate-700">
          <h3 className="text-slate-500 text-sm font-medium mb-1">Applications Sent</h3>
          <p className="text-3xl font-bold text-white">{stats?.applied || 0}</p>
          <p className="text-emerald-500 text-xs flex items-center mt-2">
            Auto & Manual
          </p>
        </div>
        <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-sm transition-all hover:border-slate-700">
          <h3 className="text-slate-500 text-sm font-medium mb-1">Interviews</h3>
          <p className="text-3xl font-bold text-white">{stats?.interviews || 0}</p>
          <p className="text-emerald-500 text-xs flex items-center mt-2">
            Action Required
          </p>
        </div>
        <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-sm transition-all hover:border-slate-700">
          <h3 className="text-slate-500 text-sm font-medium mb-1">Avg AI Match</h3>
          <p className="text-3xl font-bold text-white">{stats?.efficiency || 0}%</p>
          <p className="text-blue-500 text-xs flex items-center mt-2">
            Efficiency Score
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[400px]">
        {/* Main Chart */}
        <div className="lg:col-span-2 bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-sm flex flex-col">
          <h3 className="text-slate-200 font-semibold mb-6 flex items-center gap-2">
             Activity <span className="text-xs text-slate-500 font-normal">(Last 7 Days)</span>
          </h3>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.activity || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="name" stroke="#64748b" tick={{fontSize: 12}} />
                <YAxis stroke="#64748b" tick={{fontSize: 12}} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f1f5f9' }}
                  itemStyle={{ color: '#f1f5f9' }}
                  cursor={{fill: '#1e293b'}}
                />
                <Bar dataKey="scouted" fill="#3b82f6" radius={[4, 4, 0, 0]} name="New Jobs" />
                <Bar dataKey="applications" fill="#10b981" radius={[4, 4, 0, 0]} name="Applied" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Live Logs Terminal (Real Data) */}
        <div className="bg-slate-950 rounded-xl border border-slate-800 flex flex-col shadow-inner overflow-hidden relative">
          <div className="p-3 border-b border-slate-800 bg-slate-900 flex justify-between items-center">
            <span className="text-xs font-mono text-slate-400 flex items-center gap-2">
               <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
               REALTIME_LOGS
            </span>
            <div className="flex gap-1.5">
              <div className="w-2 h-2 rounded-full bg-red-500/50"></div>
              <div className="w-2 h-2 rounded-full bg-amber-500/50"></div>
              <div className="w-2 h-2 rounded-full bg-emerald-500/50"></div>
            </div>
          </div>
          <div className="flex-1 p-4 font-mono text-xs overflow-y-auto space-y-3 custom-scrollbar">
            {stats?.logs && stats.logs.length > 0 ? stats.logs.map((log: any) => (
              <div key={log.id} className="flex gap-3 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <span className="text-slate-600 shrink-0">{log.timestamp}</span>
                <div className="flex-1">
                  <span className={`font-bold mr-2 ${
                    log.agent === 'SCOUT' ? 'text-blue-400' :
                    log.agent === 'APPLY' ? 'text-purple-400' :
                    log.agent === 'ANALYST' ? 'text-amber-400' : 'text-emerald-400'
                  }`}>
                    [{log.agent}]
                  </span>
                  <span className={log.level === 'error' ? 'text-red-400' : 'text-slate-300'}>
                    {log.message}
                  </span>
                </div>
              </div>
            )) : (
                <div className="text-slate-600 italic mt-4 text-center">
                    No recent activity logged.<br/>
                    Start the Scout Agent to see live data.
                </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Fleet Overview (Compact) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {agentStatus.map(agent => (
              <AgentCard key={agent.id} agent={agent} />
          ))}
      </div>
    </div>
  );
};