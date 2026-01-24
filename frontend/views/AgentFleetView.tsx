import React, { useEffect, useState } from 'react';
import { AgentCard } from '../components/AgentCard';
import { AgentStatus } from '../types';
import { api } from '../services/api';
import { Terminal, Play, RefreshCw, AlertOctagon } from 'lucide-react';

interface AgentFleetViewProps {
  token: string;
}

export const AgentFleetView: React.FC<AgentFleetViewProps> = ({ token }) => {
  const [agents, setAgents] = useState<AgentStatus[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isScouting, setIsScouting] = useState(false);

  // Initial Configuration for the Fleet
  const baseFleet: AgentStatus[] = [
    { id: 'scout', name: 'Scout-01', type: 'scout', status: 'idle', lastActive: 'Waiting', tasksCompleted: 0 },
    { id: 'analyst', name: 'Analyst-Alpha', type: 'analyst', status: 'idle', lastActive: 'Waiting', tasksCompleted: 0 },
    { id: 'writer', name: 'Writer-Pro', type: 'writer', status: 'idle', lastActive: 'Waiting', tasksCompleted: 0 },
    { id: 'apply', name: 'Applier-Bot', type: 'apply', status: 'idle', lastActive: 'Waiting', tasksCompleted: 0 },
    { id: 'monitor', name: 'Mail-Sentinel', type: 'monitor', status: 'idle', lastActive: 'Waiting', tasksCompleted: 0 },
    { id: 'notify', name: 'Alert-Link', type: 'notify', status: 'idle', lastActive: 'Waiting', tasksCompleted: 0 },
  ];

  const fetchFleetStatus = async () => {
    try {
      // We derive agent status from the stats endpoint which aggregates DB activity
      const stats = await api.getStats(token);
      const integrations = await api.getIntegrations(token);
      const profile = await api.getProfile(token);

      // Map backend data to visual agent status
      const updatedAgents = baseFleet.map(agent => {
         let status: AgentStatus['status'] = 'idle';
         let tasks = 0;
         let lastActive = '--';

         if (agent.type === 'scout') {
             // If we have logs in the last minute, it's working
             const activeLog = stats.logs.find((l: any) => l.agent === 'SCOUT' && l.message.includes('Found'));
             status = activeLog ? 'working' : integrations.linkedin ? 'idle' : 'error';
             tasks = stats.totalJobs;
             lastActive = activeLog ? activeLog.timestamp : 'Recently';
         }
         if (agent.type === 'analyst') {
             const activeLog = stats.logs.find((l: any) => l.agent === 'ANALYST');
             status = activeLog ? 'working' : 'idle';
             tasks = stats.totalJobs;
             lastActive = activeLog ? activeLog.timestamp : 'Recently';
         }
         if (agent.type === 'writer') {
            const activeLog = stats.logs.find((l: any) => l.agent === 'WRITER');
            status = activeLog ? 'working' : 'idle';
            tasks = stats.applied; // Correlates to CVs written
            lastActive = activeLog ? activeLog.timestamp : 'Recently';
         }
         if (agent.type === 'apply') {
            const activeLog = stats.logs.find((l: any) => l.agent === 'APPLY');
            status = activeLog ? 'working' : profile.autoPilot?.enabled ? 'waiting' : 'idle';
            tasks = stats.applied;
            lastActive = activeLog ? activeLog.timestamp : 'Recently';
         }
         if (agent.type === 'monitor') {
            status = integrations.google ? 'idle' : 'error';
            tasks = stats.interviews;
         }

         return { ...agent, status, tasksCompleted: tasks, lastActive };
      });

      setAgents(updatedAgents);
      setLogs(stats.logs || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFleetStatus();
    const interval = setInterval(fetchFleetStatus, 3000); // Live update every 3s
    return () => clearInterval(interval);
  }, [token]);

  const handleManualScout = async () => {
      setIsScouting(true);
      try {
          await api.triggerScout(token, { role: "Software Engineer", location: "Remote" });
          // Force immediate refresh
          setTimeout(fetchFleetStatus, 500);
      } catch (e) {
          alert("Failed to deploy scout");
      } finally {
          setIsScouting(false);
      }
  };

  if (loading) return <div className="text-center py-20 text-slate-500">Connecting to Agent Network...</div>;

  return (
    <div className="space-y-8 h-full flex flex-col">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-100">Agent Fleet Command</h2>
          <p className="text-slate-500 text-sm">Real-time status of your autonomous workers.</p>
        </div>
        <div className="flex gap-3">
             <button 
                onClick={handleManualScout}
                disabled={isScouting}
                className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-all shadow-lg shadow-blue-900/20"
             >
                {isScouting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                Force Scout Run
             </button>
        </div>
      </div>

      {/* Grid View of Agents */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {agents.map(agent => (
           <AgentCard key={agent.id} agent={agent} />
        ))}
      </div>

      {/* Live Terminal */}
      <div className="flex-1 bg-slate-950 border border-slate-800 rounded-xl overflow-hidden flex flex-col shadow-inner">
         <div className="bg-slate-900 px-4 py-2 border-b border-slate-800 flex items-center gap-2">
            <Terminal className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-mono text-slate-300">SYSTEM_LOGS</span>
            <div className="ml-auto flex gap-1.5">
                <div className="w-2 h-2 rounded-full bg-slate-700"></div>
                <div className="w-2 h-2 rounded-full bg-slate-700"></div>
            </div>
         </div>
         <div className="flex-1 p-4 overflow-y-auto font-mono text-xs space-y-2 custom-scrollbar">
            {logs.length === 0 ? (
                <div className="text-slate-600 italic">Waiting for agent activity...</div>
            ) : (
                logs.map((log, i) => (
                    <div key={i} className="flex gap-3 text-slate-300 border-l-2 border-slate-800 pl-3 py-1">
                        <span className="text-slate-500 shrink-0 select-none">[{log.timestamp}]</span>
                        <span className={`font-bold ${
                             log.agent === 'SCOUT' ? 'text-blue-400' :
                             log.agent === 'APPLY' ? 'text-purple-400' :
                             log.agent === 'ANALYST' ? 'text-amber-400' : 'text-emerald-400'
                        }`}>{log.agent}:</span>
                        <span className={log.level === 'error' ? 'text-red-400' : 'text-slate-300'}>{log.message}</span>
                    </div>
                ))
            )}
         </div>
      </div>
    </div>
  );
};