/**
 * Editor Toolbar - Formatting controls and settings
 */

import { useEffect, useState, useCallback } from 'react';
import {
  $getSelection,
  $createParagraphNode,
  FORMAT_TEXT_COMMAND,
  FORMAT_ELEMENT_COMMAND,
  LexicalEditor,
} from 'lexical';
import { $setBlocksType } from '@lexical/selection';
import { $createHeadingNode } from '@lexical/rich-text';
import {
  INSERT_UNORDERED_LIST_COMMAND,
  INSERT_ORDERED_LIST_COMMAND,
} from '@lexical/list';
import { DocumentSettings } from './utils';

interface ToolbarProps {
  settings: DocumentSettings;
  onSettingsChange: (key: keyof DocumentSettings, value: string) => void;
  activeEditor?: LexicalEditor | null;
}

export function Toolbar({ settings, onSettingsChange, activeEditor }: ToolbarProps) {
  const [activeFormats, setActiveFormats] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!activeEditor) return;

    return activeEditor.registerUpdateListener(() => {
      activeEditor.getEditorState().read(() => {
        const selection = $getSelection();
        const formats = new Set<string>();

        if (selection) {
          const nodes = selection.getNodes();
          nodes.forEach((node: any) => {
            if (node.hasFormat && typeof node.hasFormat === 'function') {
              if (node.hasFormat('bold')) formats.add('bold');
              if (node.hasFormat('italic')) formats.add('italic');
              if (node.hasFormat('underline')) formats.add('underline');
            }
          });
        }

        setActiveFormats(formats);
      });
    });
  }, [activeEditor]);

  const formatText = useCallback((format: 'bold' | 'italic' | 'underline') => {
    if (activeEditor) {
      activeEditor.dispatchCommand(FORMAT_TEXT_COMMAND, format);
    }
  }, [activeEditor]);

  const formatAlign = useCallback((alignment: 'left' | 'center' | 'right' | 'justify') => {
    if (activeEditor) {
      activeEditor.dispatchCommand(FORMAT_ELEMENT_COMMAND, alignment);
    }
  }, [activeEditor]);

  const insertList = useCallback((type: 'bullet' | 'number') => {
    if (activeEditor) {
      activeEditor.dispatchCommand(
        type === 'bullet'
          ? INSERT_UNORDERED_LIST_COMMAND
          : INSERT_ORDERED_LIST_COMMAND,
        undefined
      );
    }
  }, [activeEditor]);

  const setHeading = useCallback((level: 'h1' | 'h2' | 'h3' | null) => {
    if (!activeEditor) return;
    
    activeEditor.update(() => {
      const selection = $getSelection();
      if (selection) {
        if (level === null) {
          $setBlocksType(selection, () => $createParagraphNode());
        } else {
          $setBlocksType(selection, () => $createHeadingNode(level));
        }
      }
    });
  }, [activeEditor]);

  return (
    <div className="editor-toolbar">
      <div className="toolbar-section toolbar-title">
        <span className="document-name">Document</span>
        <span className="auto-save-indicator">Auto-saved</span>
      </div>

      <div className="toolbar-section">
        <select
          value={settings.fontFamily}
          onChange={(e) => onSettingsChange('fontFamily', e.target.value)}
          className="font-select"
        >
          <option value="Arial">Arial</option>
          <option value="Times New Roman">Times New Roman</option>
          <option value="Courier New">Courier New</option>
          <option value="Georgia">Georgia</option>
          <option value="Verdana">Verdana</option>
        </select>

        <select
          value={settings.fontSize}
          onChange={(e) => onSettingsChange('fontSize', e.target.value)}
          className="size-select"
        >
          <option value="8pt">8</option>
          <option value="9pt">9</option>
          <option value="10pt">10</option>
          <option value="11pt">11</option>
          <option value="12pt">12</option>
          <option value="14pt">14</option>
          <option value="16pt">16</option>
          <option value="18pt">18</option>
          <option value="24pt">24</option>
        </select>
      </div>

      <div className="toolbar-section">
        <button
          onClick={() => formatText('bold')}
          className={activeFormats.has('bold') ? 'is-active' : ''}
          title="Bold (Ctrl+B)"
          disabled={!activeEditor}
        >
          <strong>B</strong>
        </button>
        <button
          onClick={() => formatText('italic')}
          className={activeFormats.has('italic') ? 'is-active' : ''}
          title="Italic (Ctrl+I)"
          disabled={!activeEditor}
        >
          <em>I</em>
        </button>
        <button
          onClick={() => formatText('underline')}
          className={activeFormats.has('underline') ? 'is-active' : ''}
          title="Underline (Ctrl+U)"
          disabled={!activeEditor}
        >
          <u>U</u>
        </button>
      </div>

      <div className="toolbar-section">
        <select
          onChange={(e) => {
            const value = e.target.value;
            if (value === '') setHeading(null);
            else setHeading(value as 'h1' | 'h2' | 'h3');
            e.target.value = '';
          }}
          className="heading-select"
          defaultValue=""
          disabled={!activeEditor}
        >
          <option value="">Normal</option>
          <option value="h1">Heading 1</option>
          <option value="h2">Heading 2</option>
          <option value="h3">Heading 3</option>
        </select>
      </div>

      <div className="toolbar-section">
        <button onClick={() => formatAlign('left')} title="Align Left" disabled={!activeEditor}>
          {'<'}
        </button>
        <button onClick={() => formatAlign('center')} title="Align Center" disabled={!activeEditor}>
          =
        </button>
        <button onClick={() => formatAlign('right')} title="Align Right" disabled={!activeEditor}>
          {'>'}
        </button>
        <button onClick={() => formatAlign('justify')} title="Justify" disabled={!activeEditor}>
          {'<>'}
        </button>
      </div>

      <div className="toolbar-section">
        <button onClick={() => insertList('bullet')} title="Bullet List" disabled={!activeEditor}>
          *
        </button>
        <button onClick={() => insertList('number')} title="Numbered List" disabled={!activeEditor}>
          1.
        </button>
      </div>

      <div className="toolbar-section">
        <select
          value={settings.lineSpacing}
          onChange={(e) => onSettingsChange('lineSpacing', e.target.value)}
          className="spacing-select"
        >
          <option value="1.0">Single</option>
          <option value="1.15">1.15</option>
          <option value="1.5">1.5</option>
          <option value="2.0">Double</option>
        </select>
      </div>
    </div>
  );
}
