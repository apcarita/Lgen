/**
 * Main Application
 * Markdown Editor with AI Assistant
 */

import { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { DocumentEditor } from './components/DocumentEditor';
import { VoiceInterface } from './components/VoiceInterface';
import { AgentStatus } from './components/AgentStatus';
import { FileExplorer } from './components/FileExplorer';
import './App.css';

function App() {
  const [documentContent, setDocumentContent] = useState('');
  const [currentDocument, setCurrentDocument] = useState<string | null>(null);
  const [conversationHistory, setConversationHistory] = useState<any[]>([]);
  const [agentStatus, setAgentStatus] = useState('Ready');
  const [isProcessing, setIsProcessing] = useState(false);

  // Handle file selection from explorer
  const handleFileSelect = async (path: string) => {
    try {
      const content = await invoke<string>('read_file', { path });
      setDocumentContent(content);
      setCurrentDocument(path);
      setAgentStatus(`Opened: ${path.split('/').pop()}`);
    } catch (error) {
      console.error('Error loading file:', error);
      setAgentStatus('Error loading file');
    }
  };

  // Handle text input from voice interface
  const handleTextInput = async (text: string) => {
    setConversationHistory((prev) => [
      ...prev,
      { role: 'user', content: text },
    ]);

    setIsProcessing(true);
    setAgentStatus('Processing request...');

    try {
      const result = await invoke<{ response: string }>('process_instruction', {
        instruction: text,
        documentPath: currentDocument,
      });

      setConversationHistory((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: result.response || 'Done',
        },
      ]);
      setAgentStatus('Done');
    } catch (error) {
      console.error('Error processing request:', error);
      setConversationHistory((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `Error: ${(error as Error).message}`,
        },
      ]);
      setAgentStatus('Error');
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle document export (placeholder)
  const handleExport = async () => {
    if (!currentDocument) {
      alert('No document to export');
      return;
    }
    alert('Export feature coming soon!');
  };

  return (
    <div className="app">
      <div className="app-content">
        <div className="left-panel">
          <FileExplorer
            currentFile={currentDocument}
            onFileSelect={handleFileSelect}
          />
        </div>

        <div className="main-panel">
          <DocumentEditor
            documentPath={currentDocument}
            content={documentContent}
            onExport={handleExport}
          />
        </div>

        <div className="right-panel">
          <AgentStatus
            currentStatus={agentStatus}
            isProcessing={isProcessing}
            currentDocument={currentDocument}
            currentClient={null}
          />
          <VoiceInterface
            isActive={!isProcessing}
            onTextInput={handleTextInput}
            conversationHistory={conversationHistory}
          />
        </div>
      </div>
    </div>
  );
}

export default App;
