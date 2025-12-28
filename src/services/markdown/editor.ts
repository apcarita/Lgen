/**
 * Markdown Editor Service
 * Provides Cursor-style precision editing for legal documents
 */

import * as fs from 'fs/promises';
import * as path from 'path';

export class MarkdownEditor {
  /**
   * Read a markdown document
   */
  async readDocument(filePath: string): Promise<string> {
    try {
      return await fs.readFile(filePath, 'utf-8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new Error(`Document not found: ${filePath}`);
      }
      throw error;
    }
  }

  /**
   * Create a new markdown document from template
   */
  async createDocument(
    filePath: string,
    templateName: string,
    variables: Record<string, string>
  ): Promise<void> {
    const templatePath = path.join('./data/templates/markdown', `${templateName}.md`);
    
    let content: string;
    try {
      content = await fs.readFile(templatePath, 'utf-8');
    } catch (error) {
      // If template doesn't exist, create basic structure
      content = this.getDefaultTemplate(templateName);
    }

    // Replace variables
    for (const [key, value] of Object.entries(variables)) {
      const placeholder = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
      content = content.replace(placeholder, value);
    }

    // Ensure directory exists
    const dir = path.dirname(filePath);
    await fs.mkdir(dir, { recursive: true });

    await fs.writeFile(filePath, content, 'utf-8');
  }

  /**
   * Search and replace text in document (Cursor-style)
   * Requires exact match for precision
   */
  async searchReplace(
    filePath: string,
    oldText: string,
    newText: string
  ): Promise<void> {
    let content = await this.readDocument(filePath);

    if (!content.includes(oldText)) {
      throw new Error(
        `Text not found in document. Cannot perform replacement.\nSearching for:\n${oldText}`
      );
    }

    // Replace first occurrence only (like Cursor)
    const index = content.indexOf(oldText);
    content = content.substring(0, index) + newText + content.substring(index + oldText.length);

    await fs.writeFile(filePath, content, 'utf-8');
  }

  /**
   * Insert content after a specific anchor (heading or text)
   */
  async insertAfter(
    filePath: string,
    anchor: string,
    newContent: string
  ): Promise<void> {
    let content = await this.readDocument(filePath);
    const index = content.indexOf(anchor);

    if (index === -1) {
      throw new Error(`Anchor not found in document: ${anchor}`);
    }

    const insertIndex = index + anchor.length;
    content =
      content.slice(0, insertIndex) +
      '\n\n' +
      newContent +
      content.slice(insertIndex);

    await fs.writeFile(filePath, content, 'utf-8');
  }

  /**
   * Insert content before a specific anchor
   */
  async insertBefore(
    filePath: string,
    anchor: string,
    newContent: string
  ): Promise<void> {
    let content = await this.readDocument(filePath);
    const index = content.indexOf(anchor);

    if (index === -1) {
      throw new Error(`Anchor not found in document: ${anchor}`);
    }

    content =
      content.slice(0, index) +
      newContent +
      '\n\n' +
      content.slice(index);

    await fs.writeFile(filePath, content, 'utf-8');
  }

  /**
   * Insert a new section at a specific position
   */
  async insertSection(
    filePath: string,
    title: string,
    content: string,
    position: number
  ): Promise<void> {
    let doc = await this.readDocument(filePath);
    const lines = doc.split('\n');

    const newSection = `## ${title}\n\n${content}\n`;

    if (position < 0 || position > lines.length) {
      position = lines.length;
    }

    lines.splice(position, 0, newSection);
    doc = lines.join('\n');

    await fs.writeFile(filePath, doc, 'utf-8');
  }

  /**
   * Delete a section by heading
   */
  async deleteSection(filePath: string, heading: string): Promise<void> {
    let content = await this.readDocument(filePath);
    const headingPattern = new RegExp(`^#{1,6}\\s+${heading}\\s*$`, 'gm');
    const match = headingPattern.exec(content);

    if (!match) {
      throw new Error(`Section heading not found: ${heading}`);
    }

    const startIndex = match.index;
    
    // Find the next heading or end of document
    const nextHeadingPattern = /^#{1,6}\s+/gm;
    nextHeadingPattern.lastIndex = startIndex + match[0].length;
    const nextMatch = nextHeadingPattern.exec(content);

    const endIndex = nextMatch ? nextMatch.index : content.length;

    content = content.slice(0, startIndex) + content.slice(endIndex);

    await fs.writeFile(filePath, content, 'utf-8');
  }

  /**
   * Append content to the end of the document
   */
  async appendContent(filePath: string, content: string): Promise<void> {
    let doc = await this.readDocument(filePath);
    doc += '\n\n' + content;
    await fs.writeFile(filePath, doc, 'utf-8');
  }

  /**
   * Get default template for a document type
   */
  private getDefaultTemplate(templateName: string): string {
    const templates: Record<string, string> = {
      will: `---
title: Last Will and Testament
client: {{client_name}}
case_id: {{case_id}}
created: {{date}}
status: draft
---

# Last Will and Testament of {{client_name}}

I, **{{client_name}}**, of {{client_address}}, being of sound mind and memory, do hereby make, publish and declare this to be my Last Will and Testament.

## Article I: Revocation

I hereby revoke all prior wills and codicils.

## Article II: Family

{{family_description}}

## Article III: Executor

I appoint {{executor_name}} as Executor of this Will.

**Legal basis**: Massachusetts General Laws Chapter 190B, Section 3-203

## Article IV: Bequests

[TO BE COMPLETED]

---
*Generated by LawAI on {{date}}*
`,
      deed: `---
title: Deed
property: {{property_address}}
created: {{date}}
status: draft
---

# Deed

## Property Description

{{property_description}}

## Grantor

{{grantor_name}}

## Grantee

{{grantee_name}}

## Consideration

{{consideration}}

---
*Generated by LawAI on {{date}}*
`,
      contract: `---
title: Contract
parties: {{parties}}
created: {{date}}
status: draft
---

# Contract

## Parties

{{parties_description}}

## Terms

[TO BE COMPLETED]

---
*Generated by LawAI on {{date}}*
`,
    };

    return templates[templateName] || `# {{title}}\n\n[TO BE COMPLETED]\n`;
  }

  /**
   * List all documents in a directory
   */
  async listDocuments(directory: string): Promise<string[]> {
    try {
      const files = await fs.readdir(directory);
      return files.filter(file => file.endsWith('.md'));
    } catch (error) {
      return [];
    }
  }
}

