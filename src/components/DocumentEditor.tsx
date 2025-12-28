/**
 * Document Editor Component
 * Single continuous editor with visual page backgrounds
 */

import React from 'react';
import { SinglePageEditor } from './editor/SinglePageEditor';
import './DocumentEditor.css';

interface DocumentEditorProps {
  documentPath: string | null;
  content: string;
  onExport: () => void;
}

export const DocumentEditor: React.FC<DocumentEditorProps> = ({
  documentPath,
  content,
}) => {
  return (
    <div className="document-editor">
      <SinglePageEditor documentPath={documentPath} content={content} />
    </div>
  );
};
