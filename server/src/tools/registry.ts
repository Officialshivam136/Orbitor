// Project Orbit — Typed Tool Registry
// Implements PRD Section 6 FR-05, Section 8, Section 10

import { RiskLevel } from '../types/index.js';

export interface ToolDefinition {
  name: string;
  description: string;
  risk_level: RiskLevel;
  required_scope?: string;
  requires_approval: boolean;
  timeout_ms: number;
  retry_count: number;
  parameters: {
    type: 'object';
    properties: Record<string, {
      type: string;
      description: string;
      enum?: string[];
    }>;
    required: string[];
  };
  execute: (params: any, context: { userId: string; correlationId: string; taskId: string }) => Promise<{
    success: boolean;
    data?: any;
    error?: string;
    provider_reference?: string;
  }>;
}

export class ToolRegistry {
  private static tools: Map<string, ToolDefinition> = new Map();

  static register(tool: ToolDefinition) {
    this.tools.set(tool.name, tool);
  }

  static get(name: string): ToolDefinition | undefined {
    return this.tools.get(name);
  }

  static getAll(): ToolDefinition[] {
    return Array.from(this.tools.values());
  }

  static getSchemasForLLM() {
    return Array.from(this.tools.values()).map(t => ({
      name: t.name,
      description: `[Risk: ${t.risk_level}, Needs Approval: ${t.requires_approval}] ${t.description}`,
      parameters: t.parameters
    }));
  }
}
