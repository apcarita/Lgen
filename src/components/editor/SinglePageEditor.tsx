/**
 * SinglePageEditor - One continuous editor with CSS-based page breaks
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { RichTextPlugin } from '@lexical/react/LexicalRichTextPlugin';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { HistoryPlugin } from '@lexical/react/LexicalHistoryPlugin';
import LexicalErrorBoundary from '@lexical/react/LexicalErrorBoundary';
import { ListPlugin } from '@lexical/react/LexicalListPlugin';
import { OnChangePlugin } from '@lexical/react/LexicalOnChangePlugin';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
  $convertToMarkdownString,
  $convertFromMarkdownString,
  TRANSFORMERS,
} from '@lexical/markdown';
import {
  $getRoot,
  $createParagraphNode,
  $createTextNode,
  EditorState,
} from 'lexical';
import { HeadingNode, QuoteNode } from '@lexical/rich-text';
import { ListNode, ListItemNode } from '@lexical/list';
import { LinkNode } from '@lexical/link';
import { CodeNode } from '@lexical/code';
import { invoke } from '@tauri-apps/api/core';
import { Toolbar } from './Toolbar';
import { DocumentSettings, DEFAULT_SETTINGS, parseFrontmatter, buildDocument, theme } from './utils';

// Page dimensions
const PAGE_HEIGHT = 1056; // 11 inches at 96 DPI

interface SinglePageEditorProps {
  documentPath: string | null;
  content: string;
}

// Plugin to load initial content
function LoadContentPlugin({ content }: { content: string }) {
  const [editor] = useLexicalComposerContext();
  const loadedRef = useRef(false);

  useEffect(() => {
    if (loadedRef.current || !content) return;
    loadedRef.current = true;

    const { pages } = parseFrontmatter(content);
    const markdown = pages.join('\n\n');

    editor.update(() => {
      const root = $getRoot();
      root.clear();
      if (markdown.trim()) {
        try {
          $convertFromMarkdownString(markdown, TRANSFORMERS);
        } catch {
          const p = $createParagraphNode();
          p.append($createTextNode(markdown));
          root.append(p);
        }
      } else {
        root.append($createParagraphNode());
      }
    });
  }, [content, editor]);

  return null;
}

// Plugin to handle auto-save
function AutoSavePlugin({
  documentPath,
  settings,
}: {
  documentPath: string | null;
  settings: DocumentSettings;
}) {
  const [editor] = useLexicalComposerContext();
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastContentRef = useRef<string>('');

  const handleChange = useCallback(
    (_editorState: EditorState) => {
      if (!documentPath) return;

      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }

      saveTimeoutRef.current = setTimeout(() => {
        editor.getEditorState().read(() => {
          const markdown = $convertToMarkdownString(TRANSFORMERS);
          const fullContent = buildDocument(settings, [markdown]);

          if (fullContent !== lastContentRef.current) {
            lastContentRef.current = fullContent;
            invoke('write_file', { path: documentPath, content: fullContent })
              .then(() => console.log('Saved'))
              .catch((err) => console.error('Save error:', err));
          }
        });
      }, 1500);
    },
    [documentPath, settings, editor]
  );

  return <OnChangePlugin onChange={handleChange} ignoreSelectionChange />;
}

// Plugin to calculate page breaks and apply CSS classes
function PageBreakPlugin({
  onPageCountChange,
}: {
  onPageCountChange: (count: number) => void;
}) {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    const updatePageBreaks = () => {
      const rootElement = editor.getRootElement();
      if (!rootElement) return;

      const children = Array.from(rootElement.children) as HTMLElement[];
      
      // Step 1: Remove ALL page break classes to get natural flow
      children.forEach(child => child.classList.remove('starts-new-page'));
      
      // Force a layout recalculation
      rootElement.offsetHeight;
      
      // Step 2: Now measure where things naturally fall and mark breaks
      const pageBreakIndices: number[] = [];
      const CONTENT_AREA_HEIGHT = 912; // 1056 - 72 header - 72 footer
      
      children.forEach((child, index) => {
        if (index === 0) return;
        
        const childTop = child.offsetTop;
        const childBottom = childTop + child.offsetHeight;
        
        // Which page are we on? (simple division)
        const pageNumber = Math.floor(childTop / PAGE_HEIGHT);
        const topOfCurrentPage = pageNumber * PAGE_HEIGHT;
        const bottomOfCurrentPage = topOfCurrentPage + PAGE_HEIGHT;
        
        // Position within the current page
        const posWithinPage = childTop - topOfCurrentPage;
        
        // If element starts in the footer area (last 72px) OR would extend past page
        if (posWithinPage > CONTENT_AREA_HEIGHT + 72 || childBottom > bottomOfCurrentPage) {
          pageBreakIndices.push(index);
        }
      });

      // Step 3: Apply page breaks
      pageBreakIndices.forEach(index => {
        children[index]?.classList.add('starts-new-page');
      });

      onPageCountChange(pageBreakIndices.length + 1);
    };

    let timeoutId: NodeJS.Timeout | null = null;
    return editor.registerUpdateListener(() => {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        requestAnimationFrame(updatePageBreaks);
      }, 300);
    });
  }, [editor, onPageCountChange]);

  return null;
}

// Toolbar wrapper
function ToolbarWrapper({
  settings,
  onSettingsChange,
}: {
  settings: DocumentSettings;
  onSettingsChange: (key: keyof DocumentSettings, value: string) => void;
}) {
  const [editor] = useLexicalComposerContext();
  return (
    <Toolbar
      settings={settings}
      onSettingsChange={onSettingsChange}
      activeEditor={editor}
    />
  );
}

export const SinglePageEditor: React.FC<SinglePageEditorProps> = ({
  documentPath,
  content,
}) => {
  const [settings, setSettings] = useState<DocumentSettings>(DEFAULT_SETTINGS);
  const [pageCount, setPageCount] = useState(1);
  const contentLoadedRef = useRef(false);

  useEffect(() => {
    if (!content || contentLoadedRef.current) return;
    contentLoadedRef.current = true;
    const { settings: loadedSettings } = parseFrontmatter(content);
    setSettings(loadedSettings);
  }, [content]);

  useEffect(() => {
    contentLoadedRef.current = false;
  }, [documentPath]);

  const handleSettingsChange = useCallback(
    (key: keyof DocumentSettings, value: string) => {
      setSettings((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const initialConfig = {
    namespace: 'Document',
    theme,
    onError: (error: Error) => console.error('Editor error:', error),
    nodes: [HeadingNode, ListNode, ListItemNode, QuoteNode, LinkNode, CodeNode],
  };

  // Calculate page positions - each page after the first includes the gap from CSS margin
  const CSS_PAGE_GAP = 164; // 72 footer + 20 visual gap + 72 header
  const pagePositions = Array.from({ length: pageCount }).map((_, i) => {
    if (i === 0) return 0;
    return i * (PAGE_HEIGHT + CSS_PAGE_GAP);
  });

  return (
    <div className="single-page-editor">
      <LexicalComposer initialConfig={initialConfig}>
        <ToolbarWrapper settings={settings} onSettingsChange={handleSettingsChange} />

        <div className="editor-scroll-area">
          <div className="editor-container" style={{ width: 816 }}>
            {/* Page backgrounds - positioned to match content flow */}
            <div className="pages-background">
              {pagePositions.map((top, i) => (
                <div
                  key={i}
                  className="page-background"
                  style={{
                    top,
                    height: PAGE_HEIGHT,
                  }}
                >
                  <div className="page-header-bg">
                    {settings.header || ''}
                  </div>
                  <div className="page-content-bg" />
                  <div className="page-footer-bg">
                    {settings.footer || `Page ${i + 1} of ${pageCount}`}
                  </div>
                </div>
              ))}
            </div>

            {/* Editor content */}
            <div className="editor-content-wrapper">
              <RichTextPlugin
                contentEditable={
                  <ContentEditable
                    className="editor-input"
                    style={{
                      fontFamily: settings.fontFamily,
                      fontSize: settings.fontSize,
                      lineHeight: settings.lineSpacing,
                    }}
                  />
                }
                placeholder={
                  <div className="editor-placeholder">Start typing...</div>
                }
                ErrorBoundary={LexicalErrorBoundary}
              />
            </div>
          </div>
        </div>

        <HistoryPlugin />
        <ListPlugin />
        <LoadContentPlugin content={content} />
        <AutoSavePlugin documentPath={documentPath} settings={settings} />
        <PageBreakPlugin onPageCountChange={setPageCount} />
      </LexicalComposer>
    </div>
  );
};
