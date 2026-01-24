import React, { useState } from 'react';
import { Layout } from './components/Layout';
import { Dashboard } from './views/Dashboard';
import { Login } from './views/Login';
import { JobsView } from './views/JobsView';
import { CVStudio } from './views/CVStudio';
import { SettingsView } from './views/SettingsView';
import { AgentFleetView } from './views/AgentFleetView';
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
        <AgentFleetView token={token} />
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