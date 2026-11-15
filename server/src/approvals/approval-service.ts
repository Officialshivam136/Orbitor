// Project Orbit — Approval Service with Cryptographic Binding & Replay Protection
// Implements PRD Section 6 FR-06, Section 7, Section 10, Section 13

import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { store } from '../db/store.js';
import { Approval, ActionPreview, ApprovalDecision, ChannelType } from '../types/index.js';

export class ApprovalService {
  /**
   * Deterministically canonicalizes an object to guarantee identical SHA-256 hashes
   */
  static canonicalize(obj: any): string {
    if (obj === null || typeof obj !== 'object') {
      return JSON.stringify(obj);
    }
    if (Array.isArray(obj)) {
      return '[' + obj.map(item => this.canonicalize(item)).join(',') + ']';
    }
    const keys = Object.keys(obj).sort();
    return '{' + keys.map(k => `${JSON.stringify(k)}:${this.canonicalize(obj[k])}`).join(',') + '}';
  }

  /**
   * Computes the SHA-256 hash of canonical payload + recipient + task ID
   */
  static computePayloadHash(canonicalPayload: Record<string, any>, recipientOrTarget: string, taskId: string): string {
    const raw = `${this.canonicalize(canonicalPayload)}|${recipientOrTarget}|${taskId}`;
    return crypto.createHash('sha256').update(raw).digest('hex');
  }

  /**
   * Creates an immutable Approval record awaiting user consent
   */
  static createApproval(params: {
    taskId: string;
    taskStepId: string;
    userId: string;
    actionPreview: ActionPreview;
    canonicalPayload: Record<string, any>;
    expiryMinutes?: number;
  }): Approval {
    const nonce = crypto.randomBytes(16).toString('hex');
    const recipient = params.actionPreview.recipient_or_target || 'N/A';
    const payloadHash = this.computePayloadHash(params.canonicalPayload, recipient, params.taskId);

    const expiresAt = new Date(Date.now() + (params.expiryMinutes || 15) * 60 * 1000).toISOString();

    const approval: Approval = {
      id: `appr_${uuidv4().substring(0, 8)}`,
      task_id: params.taskId,
      task_step_id: params.taskStepId,
      user_id: params.userId,
      payload_hash: payloadHash,
      action_preview: params.actionPreview,
      canonical_payload: params.canonicalPayload,
      nonce,
      expires_at: expiresAt,
      decision: 'PENDING',
      used: false
    };

    store.saveApproval(approval);

    store.addAuditEvent({
      id: `aud_${uuidv4().substring(0, 8)}`,
      user_id: params.userId,
      task_id: params.taskId,
      actor: 'APPROVAL_GATEWAY',
      action: 'APPROVAL_REQUESTED',
      approval_id: approval.id,
      status: 'SUCCESS',
      payload_summary: `Approval requested for ${approval.action_preview.action_type}: ${approval.action_preview.title}. Hash: ${payloadHash.substring(0, 12)}...`,
      timestamp: new Date().toISOString()
    });

    return approval;
  }

  /**
   * Evaluates user decision (Approve / Deny) with strict validation:
   * 1. Check if approval exists
   * 2. Check user ownership
   * 3. Check replay: if already used or decided
   * 4. Check expiration
   * 5. Verify payload hash integrity
   */
  static processDecision(params: {
    approvalId: string;
    userId: string;
    decision: 'APPROVE' | 'DENY';
    channel: ChannelType;
    payloadToVerify?: Record<string, any>;
  }): {
    success: boolean;
    approval?: Approval;
    error?: string;
    errorCode?: 'NOT_FOUND' | 'UNAUTHORIZED' | 'ALREADY_DECIDED' | 'REPLAY_ATTEMPT' | 'EXPIRED' | 'HASH_MISMATCH';
  } {
    const approval = store.getApproval(params.approvalId);
    if (!approval) {
      return { success: false, error: 'Approval not found.', errorCode: 'NOT_FOUND' };
    }

    if (approval.user_id !== params.userId) {
      store.addAuditEvent({
        id: `aud_${uuidv4().substring(0, 8)}`,
        user_id: params.userId,
        task_id: approval.task_id,
        actor: 'APPROVAL_GATEWAY',
        action: 'UNAUTHORIZED_APPROVAL_ATTEMPT',
        approval_id: approval.id,
        status: 'BLOCKED',
        security_flag: 'CROSS_USER_APPROVAL_VIOLATION',
        payload_summary: `User ${params.userId} attempted to decide approval belonging to ${approval.user_id}`,
        timestamp: new Date().toISOString()
      });
      return { success: false, error: 'Cross-user approval unauthorized.', errorCode: 'UNAUTHORIZED' };
    }

    // Check expiration
    if (new Date(approval.expires_at) < new Date()) {
      approval.decision = 'EXPIRED';
      store.saveApproval(approval);

      store.addAuditEvent({
        id: `aud_${uuidv4().substring(0, 8)}`,
        user_id: params.userId,
        task_id: approval.task_id,
        actor: 'APPROVAL_GATEWAY',
        action: 'APPROVAL_EXPIRED',
        approval_id: approval.id,
        status: 'WARNING',
        payload_summary: `Approval ${approval.id} expired at ${approval.expires_at}`,
        timestamp: new Date().toISOString()
      });

      return { success: false, error: 'This approval request has expired. Please initiate the request again.', errorCode: 'EXPIRED' };
    }

    // Check replay protection
    if (approval.used || approval.decision !== 'PENDING') {
      store.addAuditEvent({
        id: `aud_${uuidv4().substring(0, 8)}`,
        user_id: params.userId,
        task_id: approval.task_id,
        actor: 'APPROVAL_GATEWAY',
        action: 'REPLAY_ATTACK_PREVENTED',
        approval_id: approval.id,
        status: 'BLOCKED',
        security_flag: 'APPROVAL_REPLAY_ATTEMPT',
        payload_summary: `Blocked replay attempt on approval ${approval.id} (already decision: ${approval.decision}, used: ${approval.used})`,
        timestamp: new Date().toISOString()
      });

      return {
        success: false,
        error: 'Approval already processed or nonce already used (Replay Protected).',
        errorCode: 'REPLAY_ATTEMPT'
      };
    }

    // Verify payload hash integrity if payload is passed
    if (params.payloadToVerify) {
      const recipient = approval.action_preview.recipient_or_target || 'N/A';
      const recalculatedHash = this.computePayloadHash(params.payloadToVerify, recipient, approval.task_id);
      if (recalculatedHash !== approval.payload_hash) {
        store.addAuditEvent({
          id: `aud_${uuidv4().substring(0, 8)}`,
          user_id: params.userId,
          task_id: approval.task_id,
          actor: 'APPROVAL_GATEWAY',
          action: 'PAYLOAD_TAMPER_DETECTED',
          approval_id: approval.id,
          status: 'BLOCKED',
          security_flag: 'PAYLOAD_HASH_MISMATCH',
          payload_summary: `Payload hash mismatch! Original: ${approval.payload_hash.substring(0, 8)}..., New: ${recalculatedHash.substring(0, 8)}...`,
          timestamp: new Date().toISOString()
        });

        return {
          success: false,
          error: 'Action payload was altered after review. Approval invalidated.',
          errorCode: 'HASH_MISMATCH'
        };
      }
    }

    // Record decision and mark used
    const now = new Date().toISOString();
    approval.decision = params.decision === 'APPROVE' ? 'APPROVED' : 'DENIED';
    approval.decision_at = now;
    approval.decided_by_channel = params.channel;
    approval.used = true;
    approval.used_at = now;

    store.saveApproval(approval);

    store.addAuditEvent({
      id: `aud_${uuidv4().substring(0, 8)}`,
      user_id: params.userId,
      task_id: approval.task_id,
      actor: 'USER',
      action: approval.decision === 'APPROVED' ? 'APPROVAL_GRANTED' : 'APPROVAL_DENIED',
      approval_id: approval.id,
      status: 'SUCCESS',
      payload_summary: `User decided ${approval.decision} via ${params.channel} for action ${approval.action_preview.action_type}`,
      timestamp: now
    });

    return { success: true, approval };
  }
}
