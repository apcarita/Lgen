/**
 * Database utilities for SQLite connections
 */

import Database from 'better-sqlite3';
import { config } from './config';
import * as path from 'path';
import * as fs from 'fs';

export interface Statute {
  id?: number;
  chapter: string;
  section: string;
  citation: string;
  statute_text: string;
  embedding?: Buffer;
  title?: string;
  url?: string;
}

export interface Client {
  id?: number;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Case {
  id?: number;
  client_id: number;
  title: string;
  type: string;
  status: string;
  created_at?: string;
  updated_at?: string;
}

/**
 * Initialize the MA Laws database
 */
export function initLawsDatabase(): Database.Database {
  // Ensure data directory exists
  const dataDir = path.dirname(config.lawsDbPath);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const db = new Database(config.lawsDbPath);
  
  // Enable WAL mode for better concurrency
  db.pragma('journal_mode = WAL');
  
  // Create statutes table
  db.exec(`
    CREATE TABLE IF NOT EXISTS statutes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      chapter TEXT NOT NULL,
      section TEXT NOT NULL,
      citation TEXT UNIQUE NOT NULL,
      statute_text TEXT NOT NULL,
      embedding BLOB,
      title TEXT,
      url TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    
    CREATE INDEX IF NOT EXISTS idx_statutes_chapter ON statutes(chapter);
    CREATE INDEX IF NOT EXISTS idx_statutes_citation ON statutes(citation);
  `);
  
  return db;
}

/**
 * Initialize the Clients database
 */
export function initClientsDatabase(): Database.Database {
  const dataDir = path.dirname(config.clientsDbPath);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const db = new Database(config.clientsDbPath);
  
  db.pragma('journal_mode = WAL');
  
  db.exec(`
    CREATE TABLE IF NOT EXISTS clients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      address TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    
    CREATE TABLE IF NOT EXISTS cases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      type TEXT NOT NULL,
      status TEXT DEFAULT 'active',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (client_id) REFERENCES clients(id)
    );
    
    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      case_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      file_path TEXT NOT NULL,
      type TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (case_id) REFERENCES cases(id)
    );
    
    CREATE INDEX IF NOT EXISTS idx_cases_client ON cases(client_id);
    CREATE INDEX IF NOT EXISTS idx_documents_case ON documents(case_id);
  `);
  
  return db;
}

/**
 * Get or create a singleton database connection for laws
 */
let lawsDbInstance: Database.Database | null = null;

export function getLawsDb(): Database.Database {
  if (!lawsDbInstance) {
    lawsDbInstance = initLawsDatabase();
  }
  return lawsDbInstance;
}

/**
 * Get or create a singleton database connection for clients
 */
let clientsDbInstance: Database.Database | null = null;

export function getClientsDb(): Database.Database {
  if (!clientsDbInstance) {
    clientsDbInstance = initClientsDatabase();
  }
  return clientsDbInstance;
}

/**
 * Close all database connections
 */
export function closeAllDatabases(): void {
  if (lawsDbInstance) {
    lawsDbInstance.close();
    lawsDbInstance = null;
  }
  if (clientsDbInstance) {
    clientsDbInstance.close();
    clientsDbInstance = null;
  }
}

