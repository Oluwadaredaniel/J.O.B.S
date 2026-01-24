import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { User, Globe, Mail, Save, Loader2, Check, Zap, AlertTriangle, Link as LinkIcon, Phone, Key, ShieldAlert } from 'lucide-react';

interface SettingsViewProps {
  token: string;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ token }) => {
  const [profile, setProfile] = useState<any>(null);
  const [integrations, setIntegrations] = useState({ linkedin: false, google: false });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Vault State
  const [cookieInput, setCookieInput] = useState('');
  const [vaultProvider, setVaultProvider] = useState('linkedin');
  const [vaultLoading, setVaultLoading] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    experienceYears: 0,
    location: '',
    portfolioUrl: '',
    phoneNumber: ''
  });
  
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

  const handleVaultSave = async () => {
    if (!cookieInput) return;
    setVaultLoading(true);
    try {
        await api.saveSession(token, vaultProvider, cookieInput);
        alert(`${vaultProvider.toUpperCase()} Session Updated. Agents will now use these credentials.`);
        setCookieInput('');
        // Refresh status
        const intData = await api.getIntegrations(token);
        setIntegrations(intData);
    } catch (e: any) {
        alert("Failed to save session: " + e.message);
    } finally {
        setVaultLoading(false);
    }
  };

  if (loading) return <div className="text-center py-10 text-slate-500">Loading settings...</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-10">
      <div>
        <h2 className="text-2xl font-bold text-slate-100">System Settings</h2>
        <p className="text-slate-500 text-sm">Manage your agent profile and authentication vault.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* LEFT COL: PROFILE */}
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                <User className="w-5 h-5 text-blue-400" />
                Professional Profile
                </h3>
                
                <div className="space-y-4">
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
                    <label className="text-xs font-medium text-slate-500 flex items-center gap-2">
                    <LinkIcon className="w-3 h-3" />
                    PORTFOLIO URL <span className="text-emerald-500 text-[10px]">(Crucial)</span>
                    </label>
                    <input 
                    type="url"
                    value={formData.portfolioUrl}
                    onChange={(e) => setFormData({...formData, portfolioUrl: e.target.value})}
                    className="w-full bg-slate-950 border border-emerald-900/50 focus:border-emerald-500 rounded-lg px-3 py-2 text-emerald-300 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                    placeholder="https://your-portfolio.com"
                    />
                </div>

                <div className="space-y-2">
                    <label className="text-xs font-medium text-slate-500">LOCATION</label>
                    <input 
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({...formData, location: e.target.value})}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:ring-2 focus:ring-blue-500/50 outline-none"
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
                    Save Profile
                </button>
                </div>
            </div>

            {/* AUTO PILOT */}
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
                        <p className="text-xs text-slate-400">Agents apply automatically to high-match roles.</p>
                    </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                    type="checkbox" 
                    checked={autoPilot.enabled}
                    onChange={(e) => setAutoPilot({...autoPilot, enabled: e.target.checked})}
                    className="sr-only peer" 
                    />
                    <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:bg-blue-600 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
                </label>
                </div>
            </div>
          </div>

          {/* RIGHT COL: CREDENTIALS VAULT */}
          <div className="space-y-6">
             <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-10">
                    <Key className="w-32 h-32 text-slate-500" />
                </div>
                
                <h3 className="text-lg font-semibold text-white mb-2 flex items-center gap-2 relative z-10">
                    <Key className="w-5 h-5 text-amber-400" />
                    Session Vault (God Mode)
                </h3>
                <p className="text-xs text-slate-400 mb-6 relative z-10">
                    To automate LinkedIn & Indeed, agents need <strong>Session Cookies</strong> (bypassing 2FA). 
                    Use a browser extension like <em>EditThisCookie</em> to export your cookies as JSON.
                </p>

                <div className="space-y-4 relative z-10">
                    <div className="flex gap-2 p-1 bg-slate-950 rounded-lg border border-slate-800">
                        <button 
                            onClick={() => setVaultProvider('linkedin')}
                            className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors ${vaultProvider === 'linkedin' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
                        >
                            LinkedIn
                        </button>
                        <button 
                            onClick={() => setVaultProvider('google')}
                            className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors ${vaultProvider === 'google' ? 'bg-red-600 text-white' : 'text-slate-400 hover:text-white'}`}
                        >
                            Google / SSO
                        </button>
                    </div>

                    <div className="bg-slate-950 rounded-lg border border-slate-800 p-4">
                        <div className="flex justify-between items-center mb-2">
                             <label className="text-xs font-mono text-slate-500 uppercase">Paste Cookie JSON / String</label>
                             {integrations[vaultProvider as keyof typeof integrations] && (
                                 <span className="text-[10px] text-emerald-400 flex items-center gap-1 bg-emerald-500/10 px-2 py-0.5 rounded">
                                     <Check className="w-3 h-3" /> Active Session
                                 </span>
                             )}
                        </div>
                        <textarea 
                            value={cookieInput}
                            onChange={(e) => setCookieInput(e.target.value)}
                            className="w-full h-32 bg-slate-900 border border-slate-700 rounded-lg p-3 text-[10px] font-mono text-slate-300 focus:border-amber-500 focus:outline-none resize-none"
                            placeholder={vaultProvider === 'linkedin' ? `[{"domain": ".linkedin.com", "name": "li_at", "value": "..."}]` : `[{"domain": ".google.com", "name": "SID", "value": "..."}]`}
                        />
                    </div>

                    <div className="bg-amber-500/10 border border-amber-500/20 p-3 rounded-lg flex gap-3">
                        <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
                        <p className="text-[10px] text-amber-200/80 leading-relaxed">
                            <strong>Security Warning:</strong> These cookies grant full access to your account. 
                            They are stored in the database. In a real production app, ensure the DB is encrypted at rest.
                        </p>
                    </div>

                    <button 
                        onClick={handleVaultSave}
                        disabled={vaultLoading}
                        className="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 py-2.5 rounded-lg text-sm font-medium transition-colors flex justify-center items-center gap-2"
                    >
                        {vaultLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        Inject Session
                    </button>
                </div>
             </div>
          </div>
      </div>
    </div>
  );
};