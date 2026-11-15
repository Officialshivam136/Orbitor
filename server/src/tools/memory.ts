// Project Orbit — User-Controlled Memory Tool Implementation
// Implements PRD Section 4 (P1 Memory Controls), Section 6 (FR-09)

import { ToolRegistry, ToolDefinition } from './registry.js';
import { store } from '../db/store.js';
import { MemoryItem } from '../types/index.js';
import { v4 as uuidv4 } from 'uuid';

export const memoryListTool: ToolDefinition = {
  name: 'memory_list',
  description: 'List user-visible preferences, contacts, and constraints.',
  risk_level: 'LOW',
  requires_approval: false,
  timeout_ms: 2000,
  retry_count: 1,
  parameters: {
    type: 'object',
    properties: {
      category: {
        type: 'string',
        description: 'Optional category filter',
        enum: ['PREFERENCE', 'CONTACT', 'CONSTRAINT', 'NOTE']
      }
    },
    required: []
  },
  execute: async (params, context) => {
    let memories = store.getMemories(context.userId);
    if (params.category) {
      memories = memories.filter(m => m.category === params.category);
    }
    return {
      success: true,
      data: {
        count: memories.length,
        memories
      }
    };
  }
};

export const memoryStoreTool: ToolDefinition = {
  name: 'memory_store',
  description: 'Stores a user fact or preference with explicit consent.',
  risk_level: 'LOW',
  requires_approval: false,
  timeout_ms: 2000,
  retry_count: 1,
  parameters: {
    type: 'object',
    properties: {
      key: { type: 'string', description: 'Fact key, e.g. "preferred_airline"' },
      value: { type: 'string', description: 'Fact value' },
      category: {
        type: 'string',
        description: 'Category',
        enum: ['PREFERENCE', 'CONTACT', 'CONSTRAINT', 'NOTE']
      }
    },
    required: ['key', 'value', 'category']
  },
  execute: async (params, context) => {
    const memory: MemoryItem = {
      id: `mem_${uuidv4().substring(0, 8)}`,
      user_id: context.userId,
      category: params.category || 'PREFERENCE',
      key: params.key,
      value: params.value,
      source: 'USER_EXPLICIT',
      consent: true,
      created_at: new Date().toISOString()
    };
    store.saveMemory(memory);
    return {
      success: true,
      data: {
        memoryId: memory.id,
        key: memory.key,
        value: memory.value,
        message: `Saved preference: ${memory.key} = ${memory.value}`
      }
    };
  }
};

export const memoryDeleteTool: ToolDefinition = {
  name: 'memory_delete',
  description: 'Deletes a specific memory item by ID.',
  risk_level: 'LOW',
  requires_approval: false,
  timeout_ms: 2000,
  retry_count: 1,
  parameters: {
    type: 'object',
    properties: {
      memoryId: { type: 'string', description: 'ID of the memory to delete' }
    },
    required: ['memoryId']
  },
  execute: async (params) => {
    const deleted = store.deleteMemory(params.memoryId);
    return {
      success: deleted,
      data: {
        memoryId: params.memoryId,
        deleted
      },
      error: deleted ? undefined : 'Memory item not found.'
    };
  }
};

ToolRegistry.register(memoryListTool);
ToolRegistry.register(memoryStoreTool);
ToolRegistry.register(memoryDeleteTool);
