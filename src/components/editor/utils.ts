/**
 * Editor utility functions
 */

export interface DocumentSettings {
  fontFamily: string;
  fontSize: string;
  lineSpacing: string;
  header: string;
  footer: string;
}

export const DEFAULT_SETTINGS: DocumentSettings = {
  fontFamily: 'Arial',
  fontSize: '11pt',
  lineSpacing: '1.5',
  header: '',
  footer: '',
};

// Page dimensions (Letter size at 96 DPI)
export const PAGE_WIDTH = 816; // 8.5 inches
export const PAGE_HEIGHT = 1056; // 11 inches
export const PAGE_MARGIN_SIDE = 96; // 1 inch side margins
export const PAGE_MARGIN_VERT = 56; // ~0.6 inch top/bottom content padding
export const HEADER_HEIGHT = 40;
export const FOOTER_HEIGHT = 40;
// Content height: 1056 - 40 (header) - 40 (footer) - 56*2 (vert padding) = 864px
export const CONTENT_HEIGHT = PAGE_HEIGHT - HEADER_HEIGHT - FOOTER_HEIGHT - (PAGE_MARGIN_VERT * 2);

export const PAGE_BREAK_MARKER = '<!-- pagebreak -->';

export function parseFrontmatter(text: string): {
  settings: DocumentSettings;
  pages: string[];
} {
  const frontmatterRegex = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/;
  const match = text.match(frontmatterRegex);

  let settings: Partial<DocumentSettings> = {};
  let content = text;

  if (match) {
    const [, frontmatterStr, markdownContent] = match;
    content = markdownContent;

    frontmatterStr.split('\n').forEach((line) => {
      const colonIndex = line.indexOf(':');
      if (colonIndex > -1) {
        const key = line.slice(0, colonIndex).trim();
        const value = line.slice(colonIndex + 1).trim();
        if (key === 'fontFamily' || key === 'fontSize' || key === 'lineSpacing' || key === 'header' || key === 'footer') {
          settings[key] = value;
        }
      }
    });
  }

  // Split content by page breaks
  const pages = content.split(PAGE_BREAK_MARKER).map(p => p.trim()).filter(p => p.length > 0);
  
  // Ensure at least one empty page
  if (pages.length === 0) {
    pages.push('');
  }

  return {
    settings: {
      fontFamily: settings.fontFamily || DEFAULT_SETTINGS.fontFamily,
      fontSize: settings.fontSize || DEFAULT_SETTINGS.fontSize,
      lineSpacing: settings.lineSpacing || DEFAULT_SETTINGS.lineSpacing,
      header: settings.header || DEFAULT_SETTINGS.header,
      footer: settings.footer || DEFAULT_SETTINGS.footer,
    },
    pages,
  };
}

export function buildDocument(settings: DocumentSettings, pages: string[]): string {
  const frontmatter = `---
fontFamily: ${settings.fontFamily}
fontSize: ${settings.fontSize}
lineSpacing: ${settings.lineSpacing}
header: ${settings.header}
footer: ${settings.footer}
---

`;
  const content = pages.filter(p => p.trim().length > 0).join(`\n\n${PAGE_BREAK_MARKER}\n\n`);
  return frontmatter + content;
}

export const theme = {
  paragraph: 'editor-paragraph',
  heading: {
    h1: 'editor-heading-h1',
    h2: 'editor-heading-h2',
    h3: 'editor-heading-h3',
  },
  list: {
    ul: 'editor-list-ul',
    ol: 'editor-list-ol',
    listitem: 'editor-listitem',
  },
  table: 'editor-table',
  tableCell: 'editor-table-cell',
  text: {
    bold: 'editor-text-bold',
    italic: 'editor-text-italic',
    underline: 'editor-text-underline',
  },
};
