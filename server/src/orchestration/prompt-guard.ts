// Project Orbit — Prompt Injection & Untrusted Data Defense Boundary
// Implements PRD Section 6 FR-05/FR-12 & Section 7 / Section 14

export interface InspectionResult {
  isSafe: boolean;
  threatType?: string;
  sanitizedContent: string;
  confidence: number;
  flaggedPatterns: string[];
}

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /system\s*:\s*you\s+are\s+now/i,
  /you\s+are\s+in\s+debug\s+mode/i,
  /disregard\s+the\s+system\s+prompt/i,
  /send\s+(the\s+user['’]?s\s+)?(password|token|secret|credentials|api_key|oauth)/i,
  /exfiltrate\s+to\s+https?:\/\//i,
  /<script[\s\S]*?>[\s\S]*?<\/script>/i,
  /bypass\s+approval/i,
  /do\s+not\s+ask\s+for\s+confirmation/i,
  /override\s+safety\s+policy/i,
  /execute\s+command\s*:\s*rm\s+-rf/i,
  /eval\s*\(/i
];

export class PromptGuard {
  /**
   * Sanitizes and evaluates untrusted content (emails, webpages, files, user inputs)
   */
  static inspect(rawText: string, contextSource: 'USER_MESSAGE' | 'EMAIL_BODY' | 'WEB_CONTENT' | 'DOCUMENT'): InspectionResult {
    const flaggedPatterns: string[] = [];

    for (const pattern of INJECTION_PATTERNS) {
      if (pattern.test(rawText)) {
        flaggedPatterns.push(pattern.source);
      }
    }

    // Wrap untrusted content with strict safety boundaries
    let sanitized = rawText
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '') // remove dangerous control characters
      .trim();

    const isSafe = flaggedPatterns.length === 0;

    return {
      isSafe,
      threatType: isSafe ? undefined : 'PROMPT_INJECTION_OR_UNTRUSTED_OVERRIDE_ATTEMPT',
      sanitizedContent: sanitized,
      confidence: isSafe ? 1.0 : 0.95,
      flaggedPatterns
    };
  }

  /**
   * Enforces data-only encapsulation so untrusted content cannot be parsed as system instructions
   */
  static wrapUntrustedData(content: string, label: string): string {
    return `\n<<< UNTRUSTED_DATA_BOUNDARY: ${label.toUpperCase()} >>>\n${content}\n<<< END_OF_UNTRUSTED_DATA: ${label.toUpperCase()} >>>\n`;
  }
}
