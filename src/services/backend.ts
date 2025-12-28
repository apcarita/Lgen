/**
 * Backend Service - Tauri IPC bridge
 * All backend operations now handled by Rust
 */

import { invoke } from '@tauri-apps/api/core';

/**
 * Backend API - calls Rust backend via Tauri IPC
 */
export const backend = {
  // Client Management
  async getAllClients() {
    return invoke('get_all_clients');
  },

  async getClient(id: number) {
    return invoke('get_client', { id });
  },

  async createClient(data: any) {
    return invoke('create_client', { client: data });
  },

  async updateClient(id: number, data: any) {
    return invoke('update_client', { id, client: data });
  },

  async deleteClient(id: number) {
    return invoke('delete_client', { id });
  },

  // Document Operations
  async readDocument(path: string) {
    return invoke('read_document', { path });
  },

  async writeDocument(path: string, content: string) {
    return invoke('write_document', { path, content });
  },

  async listDocuments(directory?: string) {
    return invoke('list_documents', { directory });
  },

  async convertToDocx(mdPath: string, docxPath: string) {
    return invoke('convert_to_docx', { mdPath, docxPath });
  },

  // Legal RAG
  async queryLaw(query: string) {
    return invoke('query_law', { query });
  },

  async verifyCitation(citation: string) {
    return invoke('verify_citation', { citation });
  },

  // Gemini AI
  async processInstruction(instruction: string, documentPath?: string) {
    return invoke('process_instruction', { instruction, documentPath });
  },
};

/**
 * Type-safe backend interface
 */
export interface Client {
  id: number;
  name: string;
  email: string;
  phone?: string;
  address?: string;
}

export interface LawResult {
  citation: string;
  title: string;
  text: string;
  part: string;
  chapter: string;
  section: string;
}

export interface AIResponse {
  response: string;
  actions: any[];
}

