import React from 'react';
import { 
  LayoutDashboard, 
  Bot, 
  Briefcase, 
  FileText, 
  Settings, 
  LogOut,
  Bell
} from 'lucide-react';
import { Tab, AuthUser } from '../types';

interface LayoutProps {
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;
  children: React.ReactNode;
  user?: AuthUser; // Added user prop
}

export const Layout: React.FC<LayoutProps> = ({ activeTab, setActiveTab, children, user }) => {
  const navItems = [
    { id: Tab.DASHBOARD, label: 'Dashboard', icon: LayoutDashboard },
    { id: Tab.AGENTS, label: 'Agent Fleet', icon: Bot },
    { id: Tab.JOBS, label: 'Job Tracker', icon: Briefcase },
    { id: Tab.CV_STUDIO, label: 'CV Studio', icon: FileText },
    { id: Tab.SETTINGS, label: 'Integrations', icon: Settings },
  ];

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col z-10">
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <h1 className="font-bold text-xl tracking-tight text-white">J.O.B.S. <span className="text-blue-500">AI</span></h1>
          </div>
          <p className="text-xs text-slate-500 mt-2">Autonomous Career Platform</p>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-all duration-200 ${
                  isActive 
                    ? 'bg-blue-600/10 text-blue-400 border border-blue-600/20' 
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-blue-400' : 'text-slate-500'}`} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <button 
            onClick={() => window.location.reload()}
            className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-slate-400 hover:text-red-400 w-full rounded-lg hover:bg-red-500/5 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        {/* Header */}
        <header className="h-16 border-b border-slate-800 bg-slate-900/50 backdrop-blur-md flex items-center justify-between px-8 z-10">
          <div className="flex items-center gap-2 text-slate-400 text-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            System Online: 6 Agents Active
          </div>
          <div className="flex items-center gap-6">
            <button className="relative text-slate-400 hover:text-white transition-colors">
              <Bell className="w-5 h-5" />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-slate-900"></span>
            </button>
            <div className="flex items-center gap-3 pl-6 border-l border-slate-800">
              <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 overflow-hidden flex items-center justify-center text-xs font-bold bg-gradient-to-br from-blue-500 to-purple-500">
                {user?.avatar ? (
                   <img src={user.avatar} alt="User" className="w-full h-full object-cover" />
                ) : (
                   <span>{user?.name?.charAt(0) || 'U'}</span>
                )}
              </div>
              <div className="text-sm">
                <p className="text-white font-medium">{user?.name || 'Guest User'}</p>
                <p className="text-slate-500 text-xs">Premium Plan</p>
              </div>
            </div>
          </div>
        </header>

        {/* Viewport */}
        <div className="flex-1 overflow-auto p-8 relative">
           {children}
        </div>
      </main>
    </div>
  );
};