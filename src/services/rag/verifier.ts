/**
 * Citation Verifier
 * Ensures all legal citations are valid and exist in the database
 */

import { getLawsDb } from '../../lib/db';

export interface CitationValidationResult {
  citation: string;
  valid: boolean;
  normalized: string;
  found?: {
    chapter: string;
    section: string;
    text: string;
  };
}

export class CitationVerifier {
  /**
   * Parse and validate a single citation
   */
  static verifyCitation(citation: string): CitationValidationResult {
    const normalized = this.normalizeCitation(citation);
    const db = getLawsDb();

    const result = db
      .prepare('SELECT chapter, section, statute_text FROM statutes WHERE citation = ?')
      .get(normalized) as { chapter: string; section: string; statute_text: string } | undefined;

    return {
      citation,
      valid: result !== undefined,
      normalized,
      found: result
        ? {
            chapter: result.chapter,
            section: result.section,
            text: result.statute_text.substring(0, 200),
          }
        : undefined,
    };
  }

  /**
   * Extract and verify all citations from text
   */
  static verifyAllCitations(text: string): CitationValidationResult[] {
    const citations = this.extractCitations(text);
    return citations.map((citation) => this.verifyCitation(citation));
  }

  /**
   * Check if text contains any invalid citations
   */
  static hasInvalidCitations(text: string): boolean {
    const results = this.verifyAllCitations(text);
    return results.some((r) => !r.valid);
  }

  /**
   * Get all invalid citations from text
   */
  static getInvalidCitations(text: string): string[] {
    const results = this.verifyAllCitations(text);
    return results.filter((r) => !r.valid).map((r) => r.citation);
  }

  /**
   * Extract citation patterns from text
   */
  private static extractCitations(text: string): string[] {
    const patterns = [
      // "MGL Chapter 190B, Section 2-101"
      /MGL\s+Chapter\s+(\d+[A-Z]?),\s*Section\s+([\d-]+)/gi,
      // "Chapter 190B, Section 2-101"
      /Chapter\s+(\d+[A-Z]?),\s*Section\s+([\d-]+)/gi,
      // "M.G.L. c. 190B, § 2-101"
      /M\.?G\.?L\.?\s+c\.?\s*(\d+[A-Z]?),?\s*§\s*([\d-]+)/gi,
      // "c. 190B, § 2-101"
      /c\.?\s*(\d+[A-Z]?),?\s*§\s*([\d-]+)/gi,
    ];

    const citations = new Set<string>();

    for (const pattern of patterns) {
      let match;
      // Reset lastIndex for each pattern
      pattern.lastIndex = 0;
      
      while ((match = pattern.exec(text)) !== null) {
        const chapter = match[1];
        const section = match[2];
        citations.add(`Chapter ${chapter}, Section ${section}`);
      }
    }

    return Array.from(citations);
  }

  /**
   * Normalize citation to standard format
   */
  private static normalizeCitation(citation: string): string {
    // Try to extract chapter and section
    const patterns = [
      /(?:MGL\s+)?Chapter\s+(\d+[A-Z]?),\s*Section\s+([\d-]+)/i,
      /M\.?G\.?L\.?\s+c\.?\s*(\d+[A-Z]?),?\s*§\s*([\d-]+)/i,
      /c\.?\s*(\d+[A-Z]?),?\s*§\s*([\d-]+)/i,
    ];

    for (const pattern of patterns) {
      const match = citation.match(pattern);
      if (match) {
        return `Chapter ${match[1]}, Section ${match[2]}`;
      }
    }

    return citation;
  }

  /**
   * Parse citation into chapter and section
   */
  static parseCitation(citation: string): {
    chapter: string;
    section: string;
  } | null {
    const normalized = this.normalizeCitation(citation);
    const match = normalized.match(/Chapter\s+(\d+[A-Z]?),\s*Section\s+([\d-]+)/i);

    if (match) {
      return {
        chapter: match[1],
        section: match[2],
      };
    }

    return null;
  }

  /**
   * Validate that Gemini's response contains only valid citations
   */
  static async validateGeminiResponse(
    responseText: string
  ): Promise<{
    valid: boolean;
    invalidCitations: string[];
    allCitations: CitationValidationResult[];
  }> {
    const allCitations = this.verifyAllCitations(responseText);
    const invalidCitations = allCitations.filter((c) => !c.valid).map((c) => c.citation);

    return {
      valid: invalidCitations.length === 0,
      invalidCitations,
      allCitations,
    };
  }
}

