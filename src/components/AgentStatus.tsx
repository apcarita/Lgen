/**
 * Agent Status Component
 * Shows current agent activity and system status
 */

import React from 'react';
import './AgentStatus.css';

interface AgentStatusProps {
  currentStatus: string;
  isProcessing: boolean;
  currentDocument: string | null;
  currentClient: string | null;
}

export const AgentStatus: React.FC<AgentStatusProps> = ({
  currentStatus,
  isProcessing,
  currentDocument,
  currentClient,
}) => {
  return (
    <div className="agent-status">
      <h3>Agent Status</h3>

      <div className="status-section">
        <div className="status-item">
          <span className="status-label">Current Activity:</span>
          <span className={`status-value ${isProcessing ? 'processing' : 'idle'}`}>
            {isProcessing ? '🔄 ' : '✓ '}
            {currentStatus || 'Idle'}
          </span>
        </div>

        <div className="status-item">
          <span className="status-label">Document:</span>
          <span className="status-value">
            {currentDocument ? currentDocument.split('/').pop() : 'None'}
          </span>
        </div>

        <div className="status-item">
          <span className="status-label">Client:</span>
          <span className="status-value">
            {currentClient || 'None'}
          </span>
        </div>
      </div>
    </div>
  );
};

