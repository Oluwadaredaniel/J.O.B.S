import React, { useState, useEffect, useRef } from 'react';
import { FileText, Wand2, Download, Save, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from '../services/api';

interface CVStudioProps {
  token?: string;
}

export const CVStudio: React.FC<CVStudioProps> = ({ token }) => {
  const [cvContent, setCvContent] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [isImproving, setIsImproving] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [suggestion, setSuggestion] = useState("");
  const [loadingProfile, setLoadingProfile] = useState(true);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Load Profile on Mount
  useEffect(() => {
    if (token) {
      api.getProfile(token).then(data => {
        setCvContent(data.cvContent || '');
        setTargetRole(data.title || 'Senior Engineer');
        setLoadingProfile(false);
      }).catch(err => {
        console.error("Failed to load profile", err);
        setLoadingProfile(false);
      });
    } else {
        setLoadingProfile(false);
    }
  }, [token]);

  const handleSave = async () => {
    if (!token) return;
    setIsSaving(true);
    try {
      await api.updateProfile(token, { cvContent, targetRole });
      setTimeout(() => setIsSaving(false), 1000);
    } catch (e) {
      console.error(e);
      setIsSaving(false);
    }
  };

  const handleAIImprove = async () => {
    if (!token) return;
    
    // 1. Get Selected Text
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = cvContent.substring(start, end);

    if (!selectedText || selectedText.trim().length === 0) {
        alert("Please highlight specific text in your CV to improve.");
        return;
    }

    setIsImproving(true);
    setSuggestion(""); // Clear previous
    
    try {
      const result = await api.improveContent(token, selectedText, targetRole);
      setSuggestion(result.suggestion);
    } catch (e) {
      console.error(e);
      setSuggestion("Error generating AI suggestion.");
    } finally {
      setIsImproving(false);
    }
  };

  if (!token) return <div className="p-10 text-center text-slate-500">Please log in to access the Studio.</div>;
  if (loadingProfile) return <div className="p-10 text-center text-slate-500">Loading your Master CV...</div>;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-[calc(100vh-140px)]">
      {/* Editor */}
      <div className="flex flex-col bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-800 bg-slate-950/50 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-400" />
            <span className="text-sm font-medium text-slate-200">Master CV.md</span>
          </div>
          <button 
            onClick={handleSave}
            disabled={isSaving}
            className={`flex items-center gap-2 text-sm transition-colors ${isSaving ? 'text-emerald-400' : 'text-slate-400 hover:text-white'}`}
          >
            {isSaving ? <CheckCircle2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {isSaving ? 'Saved' : 'Save'}
          </button>
        </div>
        <textarea
          ref={textareaRef}
          value={cvContent}
          onChange={(e) => setCvContent(e.target.value)}
          className="flex-1 bg-slate-900 p-6 text-slate-300 font-mono text-sm resize-none focus:outline-none selection:bg-blue-500/30"
          spellCheck={false}
          placeholder="# Resume\n\nExperience\n- Did cool stuff..."
        />
      </div>

      {/* AI Assistant */}
      <div className="flex flex-col gap-6">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Wand2 className="w-5 h-5 text-purple-400" />
            Gemini Writer Agent
          </h3>
          
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">TARGET ROLE CONTEXT</label>
              <input 
                type="text" 
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:border-purple-500 focus:outline-none"
              />
            </div>
            
            <button 
              onClick={handleAIImprove}
              disabled={isImproving}
              className="w-full bg-purple-600 hover:bg-purple-500 text-white py-2 rounded-lg text-sm font-medium transition-colors flex justify-center items-center gap-2 disabled:opacity-50"
            >
              {isImproving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Improve Selected Text'}
            </button>
            <div className="flex items-start gap-2 bg-purple-500/10 p-3 rounded-lg">
                <AlertCircle className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                <p className="text-xs text-purple-300">
                   Highlight a bullet point in your CV on the left, then click Improve. Gemini will rewrite it for the target role.
                </p>
            </div>
          </div>
        </div>

        {suggestion && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex-1 flex flex-col animate-in fade-in slide-in-from-bottom-4">
            <h4 className="text-sm font-semibold text-slate-400 mb-3 uppercase tracking-wider">AI Suggestions</h4>
            <div className="flex-1 bg-slate-950 rounded-lg p-4 border border-slate-800 overflow-y-auto">
              <pre className="text-xs text-slate-300 whitespace-pre-wrap font-mono leading-relaxed">
                {suggestion}
              </pre>
            </div>
            <button 
              className="mt-4 w-full border border-slate-700 hover:bg-slate-800 text-slate-300 py-2 rounded-lg text-sm transition-colors"
              onClick={() => setSuggestion("")}
            >
              Dismiss
            </button>
          </div>
        )}
      </div>
    </div>
  );
};