import React from 'react';
import { AgentStatus } from '../types';
import { Activity, Power, Clock, AlertTriangle } from 'lucide-react';

interface AgentCardProps {
  agent: AgentStatus;
}

export const AgentCard: React.FC<AgentCardProps> = ({ agent }) => {
  const getStatusColor = (status: AgentStatus['status']) => {
    switch (status) {
      case 'working': return 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10';
      case 'idle': return 'text-blue-400 border-blue-500/30 bg-blue-500/10';
      case 'waiting': return 'text-amber-400 border-amber-500/30 bg-amber-500/10';
      case 'error': return 'text-red-400 border-red-500/30 bg-red-500/10';
    }
  };

  const getIcon = (type: string) => {
    // Icons could be specific per type, reusing generic for now
    return <Activity className="w-5 h-5" />;
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 hover:border-slate-700 transition-all shadow-lg">
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${getStatusColor(agent.status)}`}>
            {getIcon(agent.type)}
          </div>
          <div>
            <h3 className="font-semibold text-slate-200">{agent.name}</h3>
            <p className="text-xs text-slate-500 uppercase tracking-wider font-medium">{agent.type}</p>
          </div>
        </div>
        <div className={`px-2 py-1 rounded text-xs font-medium border ${getStatusColor(agent.status)}`}>
          {agent.status.toUpperCase()}
        </div>
      </div>
      
      <div className="grid grid-cols-2 gap-4 mt-6">
        <div className="bg-slate-950/50 p-3 rounded-lg border border-slate-800/50">
          <div className="flex items-center gap-2 text-slate-500 text-xs mb-1">
            <Clock className="w-3 h-3" />
            Last Active
          </div>
          <p className="text-sm font-mono text-slate-300">{agent.lastActive}</p>
        </div>
        <div className="bg-slate-950/50 p-3 rounded-lg border border-slate-800/50">
          <div className="flex items-center gap-2 text-slate-500 text-xs mb-1">
            <Power className="w-3 h-3" />
            Tasks Done
          </div>
          <p className="text-sm font-mono text-slate-300">{agent.tasksCompleted}</p>
        </div>
      </div>
    </div>
  );
};