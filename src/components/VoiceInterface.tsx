/**
 * Voice Interface Component
 * Displays voice agent status and allows text input for testing
 */

import React, { useState } from 'react';
import './VoiceInterface.css';

interface VoiceInterfaceProps {
  isActive: boolean;
  onTextInput: (text: string) => void;
  conversationHistory: Array<{ role: string; content: string }>;
}

export const VoiceInterface: React.FC<VoiceInterfaceProps> = ({
  isActive,
  onTextInput,
  conversationHistory,
}) => {
  const [textInput, setTextInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (textInput.trim()) {
      onTextInput(textInput.trim());
      setTextInput('');
    }
  };

  return (
    <div className="voice-interface">
      <div className="voice-header">
        <h3>AGENT INTERFACE</h3>
      </div>
      <div className="conversation-history">
        {conversationHistory.length === 0 ? (
          <div className="empty-state">
            <p>No conversation yet. Start by saying or typing a command.</p>
            <p className="hint">Try: "Create a new will for John Smith"</p>
          </div>
        ) : (
          conversationHistory.map((msg, idx) => (
            <div key={idx} className={`message ${msg.role}`}>
              <div className="message-header">
                <strong>{msg.role === 'user' ? 'You' : 'Agent'}</strong>
              </div>
              <div className="message-content">{msg.content}</div>
            </div>
          ))
        )}
      </div>

      <form onSubmit={handleSubmit} className="input-form">
        <input
          type="text"
          value={textInput}
          onChange={(e) => setTextInput(e.target.value)}
          placeholder="Type a command (voice interface coming soon)..."
          className="text-input"
          disabled={!isActive}
        />
        <button type="submit" disabled={!textInput.trim() || !isActive} className="submit-btn">
          Send
        </button>
      </form>

      <div className={`status-indicator ${isActive ? 'active' : 'inactive'}`}>
        <span className="status-dot"></span>
        {isActive ? 'Agent Active' : 'Agent Inactive'}
      </div>
    </div>
  );
};

