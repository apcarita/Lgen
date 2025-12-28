/**
 * File Explorer Component
 * Browse and open markdown files from the filesystem
 */

import React from 'react';
import { invoke } from '@tauri-apps/api/core';
import './FileExplorer.css';

interface FileEntry {
  name: string;
  path: string;
  is_dir: boolean;
  is_markdown: boolean;
}

interface FileExplorerProps {
  currentFile: string | null;
  onFileSelect: (path: string) => void;
}

export const FileExplorer: React.FC<FileExplorerProps> = ({
  currentFile,
  onFileSelect,
}) => {
  const [currentDir, setCurrentDir] = React.useState<string | null>(null);
  const [files, setFiles] = React.useState<FileEntry[]>([]);

  const selectDirectory = async () => {
    try {
      const dir = await invoke<string>('select_directory');
      setCurrentDir(dir);
      await loadDirectory(dir);
    } catch (error) {
      console.error('Error selecting directory:', error);
    }
  };

  const loadDirectory = async (path: string) => {
    try {
      const entries = await invoke<FileEntry[]>('list_directory', { path });
      setFiles(entries);
    } catch (error) {
      console.error('Error loading directory:', error);
    }
  };

  const handleFileClick = async (file: FileEntry) => {
    if (file.is_dir) {
      setCurrentDir(file.path);
      await loadDirectory(file.path);
    } else if (file.is_markdown) {
      onFileSelect(file.path);
    }
  };

  return (
    <div className="file-explorer">
      <h3>FILES</h3>
      
      <button onClick={selectDirectory} className="open-folder-btn">
        📁 Open Folder
      </button>

      {currentDir && (
        <div className="current-directory">
          {currentDir.split('/').pop() || currentDir}
        </div>
      )}

      <div className="files-list">
        {files.length === 0 ? (
          <div className="empty-state">
            <p>No folder open</p>
            <p className="hint">Click "Open Folder" to browse files</p>
          </div>
        ) : (
          files.map((file, idx) => (
            <div
              key={idx}
              className={`file-item ${file.path === currentFile ? 'selected' : ''}`}
              onClick={() => handleFileClick(file)}
            >
              <span className="file-icon">
                {file.is_dir ? '📁' : '📄'}
              </span>
              <span className="file-name">{file.name}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

