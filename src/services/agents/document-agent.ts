/**
 * Document Reasoning Agent using Gemini 3 Flash
 * Provides Cursor-style editing with legal knowledge
 */

import { GoogleGenerativeAI, FunctionDeclaration } from '@google/generative-ai';
import { MarkdownEditor } from '../markdown/editor';
import { LegalRAG } from '../rag/engine';
import { config } from '../../lib/config';

export interface ProcessResult {
  success: boolean;
  finalResponse?: string;
  updatedDocument?: string;
  error?: string;
}

export class DocumentAgent {
  private gemini: GoogleGenerativeAI;
  private editor: MarkdownEditor;
  private rag: LegalRAG | null = null;
  private model: any;

  constructor() {
    this.gemini = new GoogleGenerativeAI(config.geminiApiKey);
    this.editor = new MarkdownEditor();
    
    // Initialize RAG if available (may not be ready yet)
    try {
      this.rag = new LegalRAG();
    } catch (error) {
      console.warn('RAG system not yet initialized, will work without legal database');
    }

    // Note: gemini-3-flash-preview might not exist yet
    // Using gemini-1.5-flash as fallback
    this.model = this.gemini.getGenerativeModel({
      model: 'gemini-1.5-flash',
      tools: [{ functionDeclarations: this.getTools() }],
    });
  }

  /**
   * Define the function calling tools available to Gemini
   */
  private getTools(): FunctionDeclaration[] {
    return [
      {
        name: 'search_replace',
        description: 'Replace exact text in markdown document. Requires exact match including whitespace.',
        parameters: {
          type: 'OBJECT' as any,
          properties: {
            old_text: {
              type: 'STRING' as any,
              description: 'Exact text to find (include surrounding context for uniqueness)',
            },
            new_text: {
              type: 'STRING' as any,
              description: 'Replacement text',
            },
          },
          required: ['old_text', 'new_text'],
        },
      },
      {
        name: 'insert_after',
        description: 'Insert content after a specific heading or text',
        parameters: {
          type: 'OBJECT' as any,
          properties: {
            anchor: {
              type: 'STRING' as any,
              description: 'Heading or text to insert after',
            },
            content: {
              type: 'STRING' as any,
              description: 'Markdown content to insert',
            },
          },
          required: ['anchor', 'content'],
        },
      },
      {
        name: 'insert_before',
        description: 'Insert content before a specific heading or text',
        parameters: {
          type: 'OBJECT' as any,
          properties: {
            anchor: {
              type: 'STRING' as any,
              description: 'Heading or text to insert before',
            },
            content: {
              type: 'STRING' as any,
              description: 'Markdown content to insert',
            },
          },
          required: ['anchor', 'content'],
        },
      },
      {
        name: 'append_content',
        description: 'Append content to the end of the document',
        parameters: {
          type: 'OBJECT' as any,
          properties: {
            content: {
              type: 'STRING' as any,
              description: 'Content to append',
            },
          },
          required: ['content'],
        },
      },
      {
        name: 'query_law',
        description: 'Research Massachusetts law on a specific topic using the legal knowledge base',
        parameters: {
          type: 'OBJECT' as any,
          properties: {
            topic: {
              type: 'STRING' as any,
              description: 'Legal topic to research (e.g., "will attestation requirements")',
            },
          },
          required: ['topic'],
        },
      },
    ];
  }

  /**
   * Process a user instruction to edit a document
   */
  async processInstruction(
    instruction: string,
    documentPath: string,
    clientContext: any,
    onStatus?: (status: string) => void
  ): Promise<ProcessResult> {
    try {
      // Read current document
      const currentDoc = await this.editor.readDocument(documentPath);

      // Build system prompt
      const systemPrompt = `You are a Massachusetts legal document editor with expertise in real estate and inheritance law.

Current document:
\`\`\`markdown
${currentDoc}
\`\`\`

Client context: ${JSON.stringify(clientContext, null, 2)}

Your task: ${instruction}

Think step by step:
1. Identify what needs to be added, changed, or researched
2. If you need legal information, use query_law() to research MA statutes
3. Use the editing tools (search_replace, insert_after, etc.) to make precise changes
4. Always cite specific MA statutes when adding legal content
5. Be precise with exact text matches for search_replace

Remember: You must use query_law() before citing any statute to ensure accuracy.`;

      // Start chat with Gemini
      const chat = this.model.startChat({
        history: [],
      });

      onStatus?.('Agent is analyzing the request...');

      // Send initial message
      let result = await chat.sendMessage(systemPrompt);

      // Process function calls iteratively
      let iterationCount = 0;
      const maxIterations = 10;

      while (
        result.response.functionCalls &&
        result.response.functionCalls().length > 0 &&
        iterationCount < maxIterations
      ) {
        iterationCount++;
        const functionCalls = result.response.functionCalls();
        
        onStatus?.(`Agent is working: ${functionCalls[0].name}...`);

        const functionResponses = [];
        
        for (const call of functionCalls) {
          const response = await this.executeFunction(call, documentPath);
          functionResponses.push(response);
        }

        // Send function results back to Gemini
        result = await chat.sendMessage(functionResponses);
      }

      if (iterationCount >= maxIterations) {
        console.warn('Max iterations reached');
      }

      onStatus?.('Document updated successfully');

      return {
        success: true,
        finalResponse: result.response.text(),
        updatedDocument: await this.editor.readDocument(documentPath),
      };
    } catch (error) {
      console.error('Document agent error:', error);
      return {
        success: false,
        error: (error as Error).message,
      };
    }
  }

  /**
   * Execute a function call from Gemini
   */
  private async executeFunction(
    call: any,
    documentPath: string
  ): Promise<any> {
    try {
      switch (call.name) {
        case 'search_replace':
          await this.editor.searchReplace(
            documentPath,
            call.args.old_text,
            call.args.new_text
          );
          return {
            name: call.name,
            response: {
              success: true,
              operation: 'search_replace',
              message: 'Text replaced successfully',
            },
          };

        case 'insert_after':
          await this.editor.insertAfter(
            documentPath,
            call.args.anchor,
            call.args.content
          );
          return {
            name: call.name,
            response: {
              success: true,
              operation: 'insert_after',
              message: 'Content inserted successfully',
            },
          };

        case 'insert_before':
          await this.editor.insertBefore(
            documentPath,
            call.args.anchor,
            call.args.content
          );
          return {
            name: call.name,
            response: {
              success: true,
              operation: 'insert_before',
              message: 'Content inserted successfully',
            },
          };

        case 'append_content':
          await this.editor.appendContent(documentPath, call.args.content);
          return {
            name: call.name,
            response: {
              success: true,
              operation: 'append_content',
              message: 'Content appended successfully',
            },
          };

        case 'query_law':
          if (!this.rag) {
            return {
              name: call.name,
              response: {
                success: false,
                error: 'Legal knowledge base not yet initialized',
                statutes: [],
              },
            };
          }

          const statutes = await this.rag.query(call.args.topic);
          return {
            name: call.name,
            response: {
              success: true,
              statutes: statutes.map((s) => ({
                citation: s.citation,
                text: s.statute_text.substring(0, 500), // Truncate for context window
              })),
              message: `Found ${statutes.length} relevant statutes`,
            },
          };

        default:
          return {
            name: call.name,
            response: {
              success: false,
              error: 'Unknown function',
            },
          };
      }
    } catch (error) {
      return {
        name: call.name,
        response: {
          success: false,
          error: (error as Error).message,
        },
      };
    }
  }

  /**
   * Create a new document from a template
   */
  async createDocument(
    templateName: string,
    variables: Record<string, string>,
    outputPath: string
  ): Promise<void> {
    await this.editor.createDocument(outputPath, templateName, variables);
  }

  /**
   * Get document content
   */
  async getDocument(filePath: string): Promise<string> {
    return this.editor.readDocument(filePath);
  }
}

