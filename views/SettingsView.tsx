import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { User, Globe, Mail, Save, Loader2, Check, Zap, AlertTriangle, Link as LinkIcon, Phone } from 'lucide-react';

interface SettingsViewProps {
  token: string;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ token }) => {
  const [profile, setProfile] = useState<any>(null);
  const [integrations, setIntegrations] = useState({ linkedin: false, google: false });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [connectingGoogle, setConnectingGoogle] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    experienceYears: 0,
    location: '',
    portfolioUrl: '',
    phoneNumber: ''
  });
  
  // Auto Pilot State
  const [autoPilot, setAutoPilot] = useState({
    enabled: false,
    minMatchScore: 80,
    maxDailyApplications: 10
  });

  useEffect(() => {
    if (token) {
      Promise.all([
        api.getProfile(token),
        api.getIntegrations(token)
      ]).then(([profileData, intData]) => {
        setProfile(profileData);
        setFormData({
          title: profileData.title || '',
          experienceYears: profileData.experienceYears || 0,
          location: profileData.location || '',
          portfolioUrl: profileData.portfolioUrl || '',
          phoneNumber: profileData.phoneNumber || ''
        });
        if (profileData.autoPilot) {
            setAutoPilot(profileData.autoPilot);
        }
        setIntegrations(intData);
        setLoading(false);
      }).catch(err => {
        console.error(err);
        setLoading(false);
      });
    }
  }, [token]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.updateProfile(token, {
        title: formData.title,
        experienceYears: formData.experienceYears,
        location: formData.location,
        portfolioUrl: formData.portfolioUrl,
        phoneNumber: formData.phoneNumber,
        autoPilot: autoPilot 
      });
      setSaving(false);
    } catch (error) {
      console.error(error);
      setSaving(false);
    }
  };

  const handleGoogleConnect = () => {
    setConnectingGoogle(true);
    
    // Check if GIS is loaded
    if (!window.google || !window.google.accounts) {
      console.error("Google Identity Services not loaded");
      setConnectingGoogle(false);
      return;
    }

    // Request OFFLINE access to get a Refresh Token
    const client = window.google.accounts.oauth2.initCodeClient({
      client_id: "YOUR_GOOGLE_CLIENT_ID_FROM_GCP_CONSOLE", // Needs to match env
      scope: 'https://www.googleapis.com/auth/gmail.readonly',
      ux_mode: 'popup',
      callback: async (response: any) => {
        if (response.code) {
          try {
            await api.connectGoogle(token, response.code);
            setIntegrations(prev => ({ ...prev, google: true }));
          } catch (error) {
            console.error("Failed to exchange code", error);
            alert("Failed to connect Gmail. Please try again.");
          }
        }
        setConnectingGoogle(false);
      },
      error_callback: (err: any) => {
         console.error("Google Auth Error", err);
         setConnectingGoogle(false);
      }
    });

    client.requestCode();
  };

  const toggleIntegration = async (provider: 'google' | 'linkedin') => {
    if (provider === 'google' && !integrations.google) {
      handleGoogleConnect();
      return;
    }

    // Handle Disconnect or LinkedIn (Simulated for now)
    const isConnected = provider === 'google' ? integrations.google : integrations.linkedin;
    const action = isConnected ? 'disconnect' : 'connect';
    
    try {
      await api.toggleIntegration(token, provider, action);
      setIntegrations(prev => ({
        ...prev,
        [provider]: !isConnected
      }));
    } catch (error) {
      console.error("Failed to toggle integration", error);
    }
  };

  if (loading) return <div className="text-center py-10 text-slate-500">Loading settings...</div>;

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-10">
      <div>
        <h2 className="text-2xl font-bold text-slate-100">System Settings</h2>
        <p className="text-slate-500 text-sm">Manage your agent profile and integrations.</p>
      </div>

      {/* AUTO PILOT SECTION */}
      <div className={`border rounded-xl p-6 transition-all ${
        autoPilot.enabled 
          ? 'bg-blue-950/20 border-blue-500/50 shadow-[0_0_20px_rgba(59,130,246,0.1)]' 
          : 'bg-slate-900 border-slate-800'
      }`}>
        <div className="flex justify-between items-start mb-6">
          <div className="flex items-center gap-3">
             <div className={`p-2 rounded-lg ${autoPilot.enabled ? 'bg-blue-500 text-white' : 'bg-slate-800 text-slate-400'}`}>
                <Zap className="w-5 h-5 fill-current" />
             </div>
             <div>
                <h3 className="text-lg font-semibold text-white">Auto-Pilot Mode</h3>
                <p className="text-xs text-slate-400">Allow agents to automatically apply to high-match jobs.</p>
             </div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input 
              type="checkbox" 
              checked={autoPilot.enabled}
              onChange={(e) => setAutoPilot({...autoPilot, enabled: e.target.checked})}
              className="sr-only peer" 
            />
            <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
          </label>
        </div>

        {autoPilot.enabled && (
           <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-top-2">
              <div className="space-y-2">
                <label className="text-xs font-medium text-slate-500 uppercase">Minimum Match Score (%)</label>
                <div className="flex items-center gap-2">
                    <input 
                    type="number"
                    value={autoPilot.minMatchScore}
                    onChange={(e) => setAutoPilot({...autoPilot, minMatchScore: parseInt(e.target.value)})}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 outline-none"
                    />
                    <span className="text-sm text-slate-500">%</span>
                </div>
                <p className="text-[10px] text-slate-500">Only apply if AI match score is above this.</p>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-slate-500 uppercase">Max Daily Applications</label>
                <input 
                  type="number"
                  value={autoPilot.maxDailyApplications}
                  onChange={(e) => setAutoPilot({...autoPilot, maxDailyApplications: parseInt(e.target.value)})}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 outline-none"
                />
                <p className="text-[10px] text-emerald-500 flex items-center gap-1">
                  <Check className="w-3 h-3" /> Safe limit to prevent flagging.
                </p>
              </div>
           </div>
        )}
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
          <User className="w-5 h-5 text-blue-400" />
          Professional Profile
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-500">TARGET JOB TITLE</label>
            <input 
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({...formData, title: e.target.value})}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:ring-2 focus:ring-blue-500/50 outline-none"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-500">YEARS OF EXPERIENCE</label>
            <input 
              type="number"
              value={formData.experienceYears}
              onChange={(e) => setFormData({...formData, experienceYears: parseInt(e.target.value)})}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:ring-2 focus:ring-blue-500/50 outline-none"
            />
          </div>
          
          <div className="space-y-2 md:col-span-2">
            <label className="text-xs font-medium text-slate-500 flex items-center gap-2">
               <LinkIcon className="w-3 h-3" />
               PORTFOLIO URL <span className="text-emerald-500 text-[10px]">(Crucial for Devs)</span>
            </label>
            <input 
              type="url"
              value={formData.portfolioUrl}
              onChange={(e) => setFormData({...formData, portfolioUrl: e.target.value})}
              className="w-full bg-slate-950 border border-emerald-900/50 focus:border-emerald-500 rounded-lg px-3 py-2 text-emerald-300 focus:ring-2 focus:ring-emerald-500/20 outline-none"
              placeholder="https://your-portfolio.com"
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <label className="text-xs font-medium text-slate-500 flex items-center gap-2">
               <Phone className="w-3 h-3" />
               WHATSAPP NUMBER <span className="text-slate-500 text-[10px]">(For Real-time Alerts)</span>
            </label>
            <input 
              type="tel"
              value={formData.phoneNumber}
              onChange={(e) => setFormData({...formData, phoneNumber: e.target.value})}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:ring-2 focus:ring-blue-500/50 outline-none"
              placeholder="+1 555 123 4567"
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <label className="text-xs font-medium text-slate-500">LOCATION PREFERENCE</label>
            <input 
              type="text"
              value={formData.location}
              onChange={(e) => setFormData({...formData, location: e.target.value})}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:ring-2 focus:ring-blue-500/50 outline-none"
              placeholder="e.g. Remote, San Francisco, London"
            />
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button 
            onClick={handleSave}
            disabled={saving}
            className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Changes
          </button>
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
          <Globe className="w-5 h-5 text-purple-400" />
          Integrations
        </h3>
        
        <div className="space-y-4">
          {/* LinkedIn */}
          <div className="flex items-center justify-between p-4 bg-slate-950 rounded-lg border border-slate-800">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-white rounded flex items-center justify-center">
                 <img src="https://upload.wikimedia.org/wikipedia/commons/c/ca/LinkedIn_logo_initials.png" alt="LinkedIn" className="w-6 h-6" />
              </div>
              <div>
                 <h4 className="text-slate-200 font-medium">LinkedIn</h4>
                 <p className="text-xs text-slate-500">Connected for job scouting</p>
              </div>
            </div>
            <button 
              onClick={() => toggleIntegration('linkedin')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                integrations.linkedin 
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : 'bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              {integrations.linkedin ? (
                <><Check className="w-3 h-3" /> Connected</>
              ) : (
                'Connect'
              )}
            </button>
          </div>

          {/* Gmail */}
          <div className="flex items-center justify-between p-4 bg-slate-950 rounded-lg border border-slate-800">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-white rounded flex items-center justify-center">
                 <Mail className="w-6 h-6 text-red-500" />
              </div>
              <div>
                 <h4 className="text-slate-200 font-medium">Gmail</h4>
                 <p className="text-xs text-slate-500">Connected for email monitoring</p>
              </div>
            </div>
            <button 
              onClick={() => toggleIntegration('google')}
              disabled={connectingGoogle}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                integrations.google 
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : 'bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              {connectingGoogle ? (
                 <><Loader2 className="w-3 h-3 animate-spin" /> Connecting...</>
              ) : integrations.google ? (
                <><Check className="w-3 h-3" /> Connected</>
              ) : (
                'Connect'
              )}
            </button>
          </div>
          
          <div className="mt-4 p-3 bg-amber-500/5 border border-amber-500/20 rounded-lg flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-500/80">
              <strong>Safety Note:</strong> The Monitor Agent uses randomized intervals to check your inbox. 
              This prevents your account from being flagged for unusual activity.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};