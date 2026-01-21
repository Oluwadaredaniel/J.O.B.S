import React, { useState } from 'react';
import { Layout } from './components/Layout';
import { Dashboard } from './views/Dashboard';
import { Login } from './views/Login';
import { JobsView } from './views/JobsView';
import { CVStudio } from './views/CVStudio';
import { SettingsView } from './views/SettingsView';
import { Tab, AuthUser } from './types';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [token, setToken] = useState('');
  const [user, setUser] = useState<AuthUser | undefined>(undefined);
  const [activeTab, setActiveTab] = useState<Tab>(Tab.DASHBOARD);
  
  // Handlers
  const handleLogin = (authToken: string, userData: any) => {
    setToken(authToken);
    setUser(userData);
    setIsAuthenticated(true);
  };

  // Render Logic
  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <Layout activeTab={activeTab} setActiveTab={setActiveTab} user={user}>
      {activeTab === Tab.DASHBOARD && (
        <Dashboard token={token} />
      )}
      
      {activeTab === Tab.AGENTS && (
        <div className="text-center py-20">
          <h2 className="text-2xl font-bold text-slate-200">Agent Fleet Management</h2>
          <p className="text-slate-500 mt-2">Configure and monitor your AI workers here.</p>
          <div className="mt-10 p-6 bg-slate-900 border border-slate-800 rounded-xl inline-block text-left">
              <p className="text-sm text-slate-400 mb-4">
                  For advanced fleet management, use the <strong>Dashboard</strong> to see live status 
                  or <strong>Integrations</strong> to connect external tools.
              </p>
              <button 
                onClick={() => setActiveTab(Tab.SETTINGS)}
                className="text-blue-400 hover:text-blue-300 text-sm font-medium"
              >
                  Go to Integration Settings →
              </button>
          </div>
        </div>
      )}

      {activeTab === Tab.JOBS && (
        <JobsView token={token} />
      )}

      {activeTab === Tab.CV_STUDIO && (
        <CVStudio token={token} />
      )}

      {activeTab === Tab.SETTINGS && (
        <SettingsView token={token} />
      )}
    </Layout>
  );
}

export default App;