/**
 * Client Manager Component
 * Simple interface for managing clients and cases
 */

import React, { useState } from 'react';
import './ClientManager.css';

interface Client {
  id: number;
  name: string;
  email?: string;
  phone?: string;
}

interface ClientManagerProps {
  clients: Client[];
  onSelectClient: (clientId: number) => void;
  selectedClientId: number | null;
}

export const ClientManager: React.FC<ClientManagerProps> = ({
  clients,
  onSelectClient,
  selectedClientId,
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredClients = clients.filter(
    (client) =>
      client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="client-manager">
      <h3>Clients</h3>

      <input
        type="text"
        placeholder="Search clients..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="search-input"
      />

      <div className="clients-list">
        {filteredClients.length === 0 ? (
          <div className="empty-state">
            <p>No clients found</p>
          </div>
        ) : (
          filteredClients.map((client) => (
            <div
              key={client.id}
              className={`client-item ${selectedClientId === client.id ? 'selected' : ''}`}
              onClick={() => onSelectClient(client.id)}
            >
              <div className="client-name">{client.name}</div>
              {client.email && <div className="client-email">{client.email}</div>}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

