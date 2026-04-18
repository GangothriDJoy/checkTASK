import { useState, useEffect } from 'react';
import './App.css';
import type { CheckItem } from './types';
import UploadZone from './components/UploadZone';
import Checklist from './components/Checklist';
import { generateChecklistFromFile } from './utils/gemini';

function App() {
  const [checklist, setChecklist] = useState<CheckItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [hasData, setHasData] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  
  // API Key State
  const [apiKey, setApiKey] = useState(localStorage.getItem('gemini_api_key') || '');
  const [showSettings, setShowSettings] = useState(!localStorage.getItem('gemini_api_key'));

  useEffect(() => {
    const saved = localStorage.getItem('syllabus_checklist');
    if (saved) {
      setChecklist(JSON.parse(saved));
      setHasData(true);
    }
  }, []);

  const saveApiKey = (key: string) => {
    setApiKey(key);
    localStorage.setItem('gemini_api_key', key);
    setShowSettings(false);
  };

  const handleFileUpload = async (file: File) => {
    if (!apiKey) {
      setShowSettings(true);
      setErrorMsg('Please configure your Gemini API Key first.');
      return;
    }

    setIsProcessing(true);
    setErrorMsg('');
    try {
      const data = await generateChecklistFromFile(apiKey, file);
      setChecklist(data);
      setHasData(true);
      localStorage.setItem('syllabus_checklist', JSON.stringify(data));
    } catch (err: any) {
      setErrorMsg(err.message || 'Error parsing document.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCheckChange = (updatedList: CheckItem[]) => {
    setChecklist(updatedList);
    localStorage.setItem('syllabus_checklist', JSON.stringify(updatedList));
  };
  
  const handleReset = () => {
    setChecklist([]);
    setHasData(false);
    localStorage.removeItem('syllabus_checklist');
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="logo-area">
          <div className="logo-mark"></div>
          <h1 className="gradient-text">Structura</h1>
        </div>
        
        <div className="header-actions">
          {hasData && (
            <button className="reset-btn glass-panel" onClick={handleReset}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                <path d="M3 3v5h5" />
              </svg>
              Restart
            </button>
          )}
          <button className="settings-btn glass-panel" onClick={() => setShowSettings(true)}>
             <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
          </button>
        </div>
      </header>

      {/* Settings Modal */}
      {showSettings && (
        <div className="modal-overlay">
          <div className="settings-modal glass-panel animate-scale-in">
            <h2>Configuration</h2>
            <p className="subtitle" style={{marginBottom: '1.5rem', fontSize: '1rem'}}>Structura uses Google's Gemini Flash AI to instantly parse your documents directly in your browser. Your API key is safe and stored locally.</p>
            <div className="input-group">
              <label>Gemini API Key</label>
              <input 
                type="password" 
                placeholder="AIzaSy..." 
                value={apiKey} 
                onChange={(e) => setApiKey(e.target.value)} 
              />
            </div>
            <div className="modal-actions">
              <button className="primary-btn" onClick={() => saveApiKey(apiKey)}>Save & Close</button>
              {localStorage.getItem('gemini_api_key') && (
                 <button className="text-btn" onClick={() => setShowSettings(false)}>Cancel</button>
              )}
            </div>
            <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="help-link">Get a free API key</a>
          </div>
        </div>
      )}

      <main className="app-content">
        {!hasData && !isProcessing && (
          <div className="upload-view animate-fade-in">
            <h2 className="title">Intelligent Syllabus Parsing</h2>
            <p className="subtitle">Upload your course syllabus document to instantly generate a trackable study checklist powered by AI.</p>
            
            {errorMsg && <div className="error-banner animate-fade-in">{errorMsg}</div>}
            
            <UploadZone onUpload={handleFileUpload} />
          </div>
        )}

        {isProcessing && (
          <div className="processing-view glass-panel animate-scale-in">
            <div className="loader-ring"></div>
            <h3 className="gradient-text">Analyzing Document</h3>
            <p>Our engine is breaking down your syllabus into hierarchical modules, topics, and subtopics...</p>
          </div>
        )}

        {hasData && !isProcessing && (
          <div className="checklist-view animate-fade-in">
            <div className="checklist-header">
              <h2>Your Study Plan</h2>
            </div>
            <Checklist items={checklist} onChange={handleCheckChange} />
          </div>
        )}
      </main>
      
      <div className="background-decorations">
        <div className="glow-blob blob-1"></div>
        <div className="glow-blob blob-2"></div>
      </div>
    </div>
  );
}

export default App;
