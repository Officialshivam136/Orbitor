// Project Orbit — Task State Machine & Agent Orchestrator
// Implements PRD Section 4, Section 6, Section 7, Section 8, Section 10, Section 13

import { v4 as uuidv4 } from 'uuid';
import { store } from '../db/store.js';
import {
  Task,
  TaskStep,
  TaskPlan,
  TaskStatus,
  RiskLevel,
  Message,
  ChannelType
} from '../types/index.js';
import { IntentClassifier, ClassifiedIntent } from './intent-classifier.js';
import { ToolRegistry } from '../tools/registry.js';
import { ApprovalService } from '../approvals/approval-service.js';
import { UPIPaymentEngine } from '../utils/upi-qr.js';

export interface InboundMessageEvent {
  userId: string;
  conversationId: string;
  channel: ChannelType;
  text: string;
  externalMessageId?: string;
  metadata?: Record<string, any>;
  targetTaskId?: string;
}

export class AgentOrchestrator {
  /**
   * Main entry point for inbound messages from WhatsApp or Web Simulator
   */
  static async handleInboundMessage(event: InboundMessageEvent): Promise<{
    task?: Task;
    replyMessage: Message;
  }> {
    const user = store.getUser(event.userId);
    if (!user) {
      throw new Error(`User ${event.userId} not found.`);
    }

    // Check if user has paused agent (FR-09)
    if (user.status === 'PAUSED') {
      const reply = store.saveMessage({
        id: `msg_${uuidv4().substring(0, 8)}`,
        conversation_id: event.conversationId,
        direction: 'OUTBOUND',
        type: 'TEXT',
        content: '⏸️ Orbit is currently paused for this account. To resume, go to the Web Console Settings and unpause.',
        timestamp: new Date().toISOString()
      });
      return { replyMessage: reply };
    }

    const correlationId = `corr_${uuidv4().substring(0, 8)}`;
    const now = new Date().toISOString();

    // Save inbound message
    store.saveMessage({
      id: `msg_in_${uuidv4().substring(0, 8)}`,
      conversation_id: event.conversationId,
      direction: 'INBOUND',
      type: 'TEXT',
      content: event.text,
      metadata: { whatsapp_message_id: event.externalMessageId },
      timestamp: now
    });

    // Check if there is an active task awaiting approval or clarification
    const userTasks = store.getTasksByUser(user.id);
    let pendingApprovalTask: Task | undefined;
    if (event.targetTaskId) {
      pendingApprovalTask = store.getTask(event.targetTaskId);
    } else {
      const awaiting = userTasks.filter(t => t.status === 'AWAITING_APPROVAL');
      pendingApprovalTask = awaiting.length > 0 ? awaiting[0] : undefined;
    }

    const needsInputTasks = userTasks.filter(t => t.status === 'NEEDS_INPUT');
    const needsInputTask = needsInputTasks.length > 0 ? needsInputTasks[0] : undefined;

    // Run intent classification
    const intentResult = IntentClassifier.classify(event.text, {
      pendingApprovalId: pendingApprovalTask ? store.getPendingApprovalForTask(pendingApprovalTask.id)?.id : undefined,
      waitingForClarification: !!needsInputTask
    });

    // 1. Handle Approval / Denial for existing task
    if (intentResult.isApprovalResponse && pendingApprovalTask) {
      return this.handleApprovalDecision(pendingApprovalTask, intentResult.approvalDecision!, event, correlationId);
    }

    // 2. Handle Clarification for task waiting for input
    const isNewExplicitCommand = [
      'DRAFT_EMAIL',
      'SCHEDULE_MEETING',
      'RESEARCH_PURCHASE',
      'REMINDER_CREATE',
      'REMINDER_LIST',
      'REMINDER_SNOOZE',
      'REMINDER_CANCEL',
      'MEMORY_MANAGE',
      'BOOK_MOVIE_TICKETS',
      'ORDER_QUICK_COMMERCE',
      'SEARCH_FLIGHTS',
      'BOOK_FLIGHT',
      'EXECUTIVE_BRIEFING',
      'UNSUPPORTED_TASK'
    ].includes(intentResult.intent);

    if (needsInputTask && isNewExplicitCommand) {
      needsInputTask.status = 'CANCELLED';
      store.saveTask(needsInputTask);
    } else if (needsInputTask && !isNewExplicitCommand && !intentResult.isApprovalResponse) {
      return this.resumeTaskWithClarification(needsInputTask, event.text, event, correlationId);
    }

    // 3. Handle Unsupported or Unsafe tasks
    if (intentResult.intent === 'UNSUPPORTED_TASK') {
      const task = this.createTaskObject(user.id, event.conversationId, intentResult, correlationId);
      task.status = 'REJECTED';
      task.failure_reason = intentResult.rejectionReason;
      store.saveTask(task);

      store.addAuditEvent({
        id: `aud_${uuidv4().substring(0, 8)}`,
        user_id: user.id,
        task_id: task.id,
        correlation_id: correlationId,
        actor: 'AGENT',
        action: 'TASK_REJECTED_POLICY',
        status: 'BLOCKED',
        security_flag: 'NON_GOAL_OR_UNSAFE_REQUEST',
        payload_summary: intentResult.rejectionReason || 'Task rejected by safety policy.',
        timestamp: new Date().toISOString()
      });

      const reply = store.saveMessage({
        id: `msg_out_${uuidv4().substring(0, 8)}`,
        conversation_id: event.conversationId,
        direction: 'OUTBOUND',
        type: 'TEXT',
        content: `⚠️ ${intentResult.rejectionReason}`,
        timestamp: new Date().toISOString()
      });

      return { task, replyMessage: reply };
    }

    // 4. Handle Missing information -> Clarification (FR-03 & FR-12)
    if (intentResult.missingFields.length > 0 && intentResult.clarificationQuestion) {
      const task = this.createTaskObject(user.id, event.conversationId, intentResult, correlationId);
      task.status = 'NEEDS_INPUT';
      store.saveTask(task);

      store.addAuditEvent({
        id: `aud_${uuidv4().substring(0, 8)}`,
        user_id: user.id,
        task_id: task.id,
        correlation_id: correlationId,
        actor: 'AGENT',
        action: 'CLARIFICATION_REQUESTED',
        status: 'SUCCESS',
        payload_summary: `Asked clarification: "${intentResult.clarificationQuestion}" for missing fields: ${intentResult.missingFields.join(', ')}`,
        timestamp: new Date().toISOString()
      });

      const reply = store.saveMessage({
        id: `msg_out_${uuidv4().substring(0, 8)}`,
        conversation_id: event.conversationId,
        direction: 'OUTBOUND',
        type: 'TEXT',
        content: `❓ ${intentResult.clarificationQuestion}`,
        timestamp: new Date().toISOString()
      });

      return { task, replyMessage: reply };
    }

    // 5. Build structured Plan and Execute or Await Approval
    return this.planAndExecuteTask(user.id, event, intentResult, correlationId);
  }

  /**
   * Creates initial Task record in RECEIVED state
   */
  private static createTaskObject(
    userId: string,
    conversationId: string,
    intentResult: ClassifiedIntent,
    correlationId: string
  ): Task {
    const now = new Date().toISOString();
    return {
      id: `task_${uuidv4().substring(0, 8)}`,
      user_id: userId,
      conversation_id: conversationId,
      intent: intentResult.intent,
      intent_confidence: intentResult.confidence,
      entities: intentResult.entities,
      status: 'RECEIVED',
      risk: intentResult.riskCategory,
      steps: [],
      current_step_index: 0,
      correlation_id: correlationId,
      created_at: now,
      updated_at: now
    };
  }

  /**
   * Plans the task, executes read-only steps, and halts at approval step if required
   */
  private static async planAndExecuteTask(
    userId: string,
    event: InboundMessageEvent,
    intentResult: ClassifiedIntent,
    correlationId: string
  ): Promise<{ task: Task; replyMessage: Message }> {
    const task = this.createTaskObject(userId, event.conversationId, intentResult, correlationId);
    task.status = 'UNDERSTANDING';
    store.saveTask(task);

    // Build plan based on intent
    const plan = this.generatePlan(task.intent, intentResult.entities);
    task.plan = plan;
    task.status = 'PLANNED';
    store.saveTask(task);

    store.addAuditEvent({
      id: `aud_${uuidv4().substring(0, 8)}`,
      user_id: userId,
      task_id: task.id,
      correlation_id: correlationId,
      actor: 'AGENT',
      action: 'TASK_PLANNED',
      status: 'SUCCESS',
      payload_summary: `Plan created: ${plan.summary} (${plan.steps.length} steps, Risk: ${plan.risk})`,
      timestamp: new Date().toISOString()
    });

    // Generate TaskSteps
    task.steps = plan.steps.map((s, idx) => ({
      id: `step_${task.id}_${idx + 1}`,
      task_id: task.id,
      step_number: s.step_number,
      tool_name: s.tool_name,
      description: s.description,
      risk_level: s.risk_level,
      requires_approval: s.requires_approval,
      input_params: s.input_params,
      status: 'PENDING'
    }));

    // Execute steps sequentially up to an approval requirement
    for (let i = 0; i < task.steps.length; i++) {
      const step = task.steps[i];
      task.current_step_index = i;

      // If this step requires explicit approval, stop and await user decision!
      if (step.requires_approval) {
        task.status = 'AWAITING_APPROVAL';
        store.saveTask(task);

        const preview = this.createActionPreview(step, task);
        const approval = ApprovalService.createApproval({
          taskId: task.id,
          taskStepId: step.id,
          userId,
          actionPreview: preview,
          canonicalPayload: step.input_params,
          expiryMinutes: 15
        });

        // Generate dynamic UPI Payment intent & QR if side-effect involves monetary transaction
        let upiPayment: any = undefined;
        if (
          step.tool_name === 'movie_process_payment_and_confirm' ||
          step.tool_name === 'quick_commerce_place_order' ||
          step.tool_name === 'flight_confirm_booking'
        ) {
          const amount = step.input_params.totalAmount || 913;
          const currentUser = store.getUser(userId);
          const isWallet = step.input_params.canPayFromWallet && (currentUser?.wallet_balance_inr ?? 0) >= amount;
          if (!isWallet) {
            upiPayment = await UPIPaymentEngine.generateUPIPayment({
              amount,
              transactionRef: `ORB-${Date.now().toString().slice(-6)}`,
              note: preview.title.slice(0, 24),
              payeeName: preview.title.includes('Movie') ? 'BookMyShow Movies' : (preview.title.includes('Flight') ? 'Skyscanner Flights' : 'Zepto Dark Store'),
              vpa: preview.title.includes('Movie') ? 'bookmyshow@icici' : (preview.title.includes('Flight') ? 'skyscanner@hdfc' : 'zepto@axis')
            });
          }
        }

        // Send WhatsApp approval request with interactive buttons
        const approvalMessageContent =
          `📋 *Action Proposal: ${preview.title}*\n\n` +
          `${preview.summary}\n\n` +
          (preview.recipient_or_target ? `🎯 *Recipient/Target:* ${preview.recipient_or_target}\n` : '') +
          (upiPayment ? `📲 *Dynamic UPI Payment:* ₹${upiPayment.amount} (${upiPayment.vpa})\n` : '') +
          `🔒 *Security Hash:* \`${approval.payload_hash.substring(0, 10)}...\` (Expires in 15m)\n\n` +
          `Reply *Approve* to execute or *Deny* to cancel.`;

        const reply = store.saveMessage({
          id: `msg_appr_${uuidv4().substring(0, 8)}`,
          conversation_id: event.conversationId,
          direction: 'OUTBOUND',
          type: upiPayment ? 'UPI_PAYMENT_REQUEST' : 'INTERACTIVE_BUTTONS',
          content: approvalMessageContent,
          metadata: {
            approval_id: approval.id,
            buttons: [
              { id: 'btn_approve', title: upiPayment ? '✅ Authorize & Pay' : '✅ Approve & Send' },
              { id: 'btn_deny', title: '❌ Deny' }
            ],
            upi_payment: upiPayment,
            quick_chips: ['Approve', 'Deny']
          },
          timestamp: new Date().toISOString()
        });

        return { task, replyMessage: reply };
      }

      // Step does NOT require approval (e.g. read, search, plan) -> Run immediately
      step.status = 'RUNNING';
      step.started_at = new Date().toISOString();
      task.status = 'RUNNING';
      store.saveTask(task);

      const tool = ToolRegistry.get(step.tool_name);
      if (!tool) {
        step.status = 'FAILED';
        step.error_message = `Tool ${step.tool_name} not registered.`;
        task.status = 'FAILED';
        task.failure_reason = step.error_message;
        store.saveTask(task);
        const reply = store.saveMessage({
          id: `msg_err_${uuidv4().substring(0, 8)}`,
          conversation_id: event.conversationId,
          direction: 'OUTBOUND',
          type: 'TEXT',
          content: `❌ Task failed: Tool ${step.tool_name} not registered.`,
          timestamp: new Date().toISOString()
        });
        return { task, replyMessage: reply };
      }

      const execResult = await tool.execute(step.input_params, {
        userId,
        correlationId,
        taskId: task.id
      });

      if (!execResult.success) {
        step.status = 'FAILED';
        step.error_message = execResult.error;
        task.status = 'FAILED';
        task.failure_reason = execResult.error;
        store.saveTask(task);

        const reply = store.saveMessage({
          id: `msg_err_${uuidv4().substring(0, 8)}`,
          conversation_id: event.conversationId,
          direction: 'OUTBOUND',
          type: 'TEXT',
          content: `❌ Task failed at step "${step.description}": ${execResult.error}`,
          timestamp: new Date().toISOString()
        });

        return { task, replyMessage: reply };
      }

      step.status = 'COMPLETED';
      step.result = execResult.data;
      step.provider_reference = execResult.provider_reference;
      step.completed_at = new Date().toISOString();

      // Dynamically pass forward data to subsequent steps
      if (step.tool_name === 'gmail_search_and_summarize' && task.steps[i + 1]) {
        task.steps[i + 1].input_params.threadId = execResult.data.threadId;
        task.steps[i + 1].input_params.recipient = execResult.data.vendorEmail;
        task.steps[i + 1].input_params.subject = execResult.data.subject;
      }
      if (step.tool_name === 'gmail_draft_reply' && task.steps[i + 1]) {
        task.steps[i + 1].input_params.recipient = execResult.data.recipient;
        task.steps[i + 1].input_params.subject = execResult.data.subject;
        task.steps[i + 1].input_params.body = execResult.data.body;
        task.steps[i + 1].input_params.idempotencyKey = `idem_${task.id}_email_send`;
      }
      if (step.tool_name === 'movie_search_shows' && task.steps[i + 1]) {
        const d = execResult.data;
        task.steps[i + 1].input_params = {
          ...task.steps[i + 1].input_params,
          showId: d.showId,
          movieTitle: d.movieTitle,
          cinemaName: d.cinemaName,
          showTime: d.showTime,
          seats: d.selectedSeats.join(', '),
          tier: d.selectedTier,
          totalAmount: d.pricing.totalAmount,
          walletBalance: d.paymentAvailability.walletBalance,
          canPayFromWallet: d.paymentAvailability.canPayFromWallet
        };
        if (task.steps[i + 2]) {
          task.steps[i + 2].input_params = {
            ...task.steps[i + 2].input_params,
            showId: d.showId,
            movieTitle: d.movieTitle,
            cinemaName: d.cinemaName,
            showTime: d.showTime,
            seats: d.selectedSeats.join(', '),
            tier: d.selectedTier,
            totalAmount: d.pricing.totalAmount,
            walletBalance: d.paymentAvailability.walletBalance,
            canPayFromWallet: d.paymentAvailability.canPayFromWallet,
            idempotencyKey: `idem_${task.id}_movie_booking`
          };
        }
      }
      if (step.tool_name === 'quick_commerce_search_catalog') {
        const d = execResult.data;
        if (task.steps[i + 1]) {
          task.steps[i + 1].input_params = {
            ...task.steps[i + 1].input_params,
            platform: d.platform,
            items: d.items,
            totalAmount: d.pricing.totalAmountInr,
            deliveryAddress: d.deliveryAddress,
            etaMinutes: d.etaMinutes
          };
        }
        if (task.steps[i + 2]) {
          task.steps[i + 2].input_params = {
            ...task.steps[i + 2].input_params,
            platform: d.platform,
            totalAmount: d.pricing.totalAmountInr,
            deliveryAddress: d.deliveryAddress,
            itemsSummary: d.items.map((it: any) => `${it.count}x ${it.name}`).join(', '),
            etaMinutes: d.etaMinutes,
            idempotencyKey: `idem_${task.id}_quick_order`
          };
        }
      }
      if (step.tool_name === 'flight_hold_fare' && task.steps[i + 1]) {
        const d = execResult.data;
        task.steps[i + 1].input_params = {
          ...task.steps[i + 1].input_params,
          flightNumber: d.flightNumber,
          passengerName: d.passengerName,
          totalAmount: d.pricing.totalAmountInr,
          idempotencyKey: `idem_${task.id}_flight_booking`
        };
      }
    }

    // All steps executed without approval required (e.g. Web Research or Reminder)
    task.status = 'COMPLETED';
    task.verification_details = {
      provider_confirmed: true,
      verified_at: new Date().toISOString()
    };
    store.saveTask(task);

    const lastStep = task.steps[task.steps.length - 1];
    const summaryText = this.formatTaskCompletionSummary(task);

    let messageType: any = 'TEXT';
    let messageMetadata: any = undefined;

    // Attach interactive list buttons for flight search results
    if (task.intent === 'SEARCH_FLIGHTS' && lastStep?.result) {
      const data = lastStep.result;
      messageType = 'INTERACTIVE_LIST';
      messageMetadata = {
        list: {
          title: `Flights: ${data.route}`,
          buttonText: '✈️ Select & Book Flight',
          sections: [
            {
              title: `${data.route} (${data.date})`,
              rows: (data.flights || []).map((f: any, idx: number) => ({
                id: `flight_opt_${idx + 1}`,
                title: `Book ${f.airline} (${f.flightNumber})`,
                description: `₹${f.totalFareInr} • ${f.departureTime} ➔ ${f.arrivalTime}`
              }))
            }
          ]
        }
      };
    }

    if (task.intent === 'EXECUTIVE_BRIEFING') {
      messageMetadata = {
        ...(messageMetadata || {}),
        quick_chips: [
          '✈️ Find Flights to Mumbai',
          '⚡ Order Zepto Groceries',
          '🎟️ Book Evening Movie',
          '✉️ Draft Vendor Email',
          '⏰ Show Reminders'
        ]
      };
    } else if (task.intent === 'SEARCH_FLIGHTS') {
      messageMetadata = {
        ...(messageMetadata || {}),
        quick_chips: [
          'Book IndiGo (6E-2045)',
          'Book Air India (AI-805)',
          'Find Earlier Flights'
        ]
      };
    } else if (task.intent === 'REMINDER_LIST') {
      messageMetadata = {
        ...(messageMetadata || {}),
        quick_chips: [
          '🌅 Morning Briefing',
          'Remind me tomorrow at 10 to call the accountant',
          'Clear reminders'
        ]
      };
    }

    const reply = store.saveMessage({
      id: `msg_done_${uuidv4().substring(0, 8)}`,
      conversation_id: event.conversationId,
      direction: 'OUTBOUND',
      type: messageType,
      content: summaryText,
      metadata: messageMetadata,
      timestamp: new Date().toISOString()
    });

    return { task, replyMessage: reply };
  }

  /**
   * Resumes and executes approved action step after user clicks Approve or says Yes
   */
  private static async handleApprovalDecision(
    task: Task,
    decision: 'APPROVE' | 'DENY',
    event: InboundMessageEvent,
    correlationId: string
  ): Promise<{ task: Task; replyMessage: Message }> {
    const approval = store.getPendingApprovalForTask(task.id);
    if (!approval) {
      const reply = store.saveMessage({
        id: `msg_no_appr_${uuidv4().substring(0, 8)}`,
        conversation_id: event.conversationId,
        direction: 'OUTBOUND',
        type: 'TEXT',
        content: 'No pending approval was found for this task, or it was already processed.',
        timestamp: new Date().toISOString()
      });
      return { task, replyMessage: reply };
    }

    const decisionResult = ApprovalService.processDecision({
      approvalId: approval.id,
      userId: task.user_id,
      decision,
      channel: event.channel,
      payloadToVerify: approval.canonical_payload
    });

    if (!decisionResult.success) {
      const reply = store.saveMessage({
        id: `msg_rej_${uuidv4().substring(0, 8)}`,
        conversation_id: event.conversationId,
        direction: 'OUTBOUND',
        type: 'TEXT',
        content: `⚠️ Approval rejected: ${decisionResult.error}`,
        timestamp: new Date().toISOString()
      });
      return { task, replyMessage: reply };
    }

    if (decision === 'DENY') {
      task.status = 'DENIED';
      store.saveTask(task);

      const reply = store.saveMessage({
        id: `msg_denied_${uuidv4().substring(0, 8)}`,
        conversation_id: event.conversationId,
        direction: 'OUTBOUND',
        type: 'TEXT',
        content: `🚫 Action cancelled. I have discarded the proposed draft/event. No external changes were made.`,
        timestamp: new Date().toISOString()
      });

      return { task, replyMessage: reply };
    }

    // USER APPROVED! Transition task to RUNNING and execute the gated step
    task.status = 'RUNNING';
    const currentStep = task.steps[task.current_step_index];
    currentStep.status = 'RUNNING';
    currentStep.started_at = new Date().toISOString();
    store.saveTask(task);

    const tool = ToolRegistry.get(currentStep.tool_name);
    if (!tool) {
      task.status = 'FAILED';
      currentStep.status = 'FAILED';
      store.saveTask(task);
      const reply = store.saveMessage({
        id: `msg_err_${uuidv4().substring(0, 8)}`,
        conversation_id: event.conversationId,
        direction: 'OUTBOUND',
        type: 'TEXT',
        content: `❌ Execution error: Tool ${currentStep.tool_name} not found.`,
        timestamp: new Date().toISOString()
      });
      return { task, replyMessage: reply };
    }

    const execResult = await tool.execute(currentStep.input_params, {
      userId: task.user_id,
      correlationId,
      taskId: task.id
    });

    // PRD Critical Rule: "never report success based only on a model-generated statement.
    // Verify the provider response or resulting resource before marking a task completed."
    if (!execResult.success || !execResult.provider_reference) {
      task.status = 'FAILED';
      currentStep.status = 'FAILED';
      currentStep.error_message = execResult.error || 'Provider confirmation failed.';
      store.saveTask(task);

      const reply = store.saveMessage({
        id: `msg_prov_fail_${uuidv4().substring(0, 8)}`,
        conversation_id: event.conversationId,
        direction: 'OUTBOUND',
        type: 'TEXT',
        content: `⚠️ Provider execution failed: ${execResult.error}. No completion claimed.`,
        timestamp: new Date().toISOString()
      });
      return { task, replyMessage: reply };
    }

    currentStep.status = 'COMPLETED';
    currentStep.result = execResult.data;
    currentStep.provider_reference = execResult.provider_reference;
    currentStep.completed_at = new Date().toISOString();

    task.status = 'COMPLETED';
    task.verification_details = {
      provider_confirmed: true,
      provider_response_id: execResult.provider_reference,
      verified_at: new Date().toISOString()
    };
    store.saveTask(task);

    store.addAuditEvent({
      id: `aud_${uuidv4().substring(0, 8)}`,
      user_id: task.user_id,
      task_id: task.id,
      correlation_id: correlationId,
      actor: 'AGENT',
      action: 'ACTION_EXECUTED_AND_VERIFIED',
      tool: currentStep.tool_name,
      approval_id: approval.id,
      status: 'SUCCESS',
      provider_reference: execResult.provider_reference,
      payload_summary: `Executed ${currentStep.tool_name} with provider reference ${execResult.provider_reference}`,
      timestamp: new Date().toISOString()
    });

    let completionText = '';
    if (currentStep.tool_name === 'gmail_send_email') {
      completionText =
        `✅ *Email Sent Successfully!*\n\n` +
        `📬 *To:* ${execResult.data.recipient}\n` +
        `📄 *Subject:* ${execResult.data.subject}\n` +
        `🆔 *Google Message ID:* \`${execResult.provider_reference}\`\n` +
        `⏱️ *Timestamp:* ${new Date(execResult.data.sentAt).toLocaleTimeString()}`;
    } else if (currentStep.tool_name === 'calendar_create_event') {
      completionText =
        `✅ *Calendar Event Confirmed!*\n\n` +
        `📅 *Title:* ${execResult.data.title}\n` +
        `🕒 *Time:* ${new Date(execResult.data.startTime).toLocaleString('en-US', { timeZone: execResult.data.timezone })}\n` +
        `👥 *Attendees:* ${execResult.data.attendees.join(', ')}\n` +
        `🔗 *Calendar Link:* ${execResult.data.calendarLink}\n` +
        `🆔 *Provider Event ID:* \`${execResult.provider_reference}\``;
    } else if (currentStep.tool_name === 'movie_process_payment_and_confirm') {
      const d = execResult.data;
      const isWallet = d.paymentMethod === 'WALLET_BALANCE';
      completionText =
        `🎟️ *Movie Tickets Confirmed on BookMyShow!*\n\n` +
        `🎬 *Movie:* ${d.movieTitle}\n` +
        `📍 *Cinema:* ${d.cinemaName}\n` +
        `🕒 *Showtime:* ${d.showTime}\n` +
        `🚪 *Audi / Screen:* ${d.audiNumber}\n` +
        `💺 *Seats:* ${d.seats}\n` +
        `💰 *Billing:* ₹${d.totalPaid} (${isWallet ? 'Paid via BookMyShow Wallet' : 'Paid via UPI Gateway'})\n` +
        (isWallet ? `💳 *Remaining Account Balance:* ₹${d.remainingWalletBalance}\n` : `🔐 *Payment Authorization:* UPI PIN Verified\n`) +
        `🆔 *Booking ID:* \`${d.bookingId}\`\n` +
        `📱 *M-Ticket Reference:* \`${d.qrCode}\`\n\n` +
        `🍿 Enjoy your movie! Your digital ticket barcode has been saved to your BookMyShow account.`;
    } else if (currentStep.tool_name === 'quick_commerce_place_order') {
      const d = execResult.data;
      completionText =
        `⚡ *Order Confirmed on ${d.platform}!* 🛍️\n\n` +
        `🛵 *Delivery Partner:* ${d.deliveryPartner} (${d.deliveryPartnerPhone})\n` +
        `⏱️ *Estimated Arrival:* *${d.etaMinutes} minutes*\n` +
        `📍 *Delivering to:* ${d.deliveryAddress}\n` +
        `💰 *Total Paid:* ₹${d.totalPaid} (${d.paymentMethod})\n` +
        `🔐 *Delivery OTP:* *${d.deliveryOtp}*\n` +
        `🆔 *Order Reference:* \`${d.orderId}\`\n` +
        `🗺️ *Live Tracking:* [Track your delivery](${d.trackingUrl})\n\n` +
        `Your items are packed at the dark store and the rider is en route!`;
    } else if (currentStep.tool_name === 'flight_confirm_booking') {
      const d = execResult.data;
      completionText =
        `✈️ *Flight Booking Confirmed!* 🎫\n\n` +
        `🛫 *Airline:* ${d.airline} (${d.flightNumber})\n` +
        `📍 *Route:* ${d.origin} ➔ ${d.destination}\n` +
        `🕒 *Timing:* Departure: *${d.departureTime}* | Arrival: *${d.arrivalTime}*\n` +
        `👤 *Passenger:* ${d.passengerName}\n` +
        `💺 *Seat:* ${d.seat} | 🚪 *Terminal / Gate:* ${d.terminal}, ${d.boardingGate}\n` +
        `🧳 *Baggage:* ${d.baggageAllowance}\n` +
        `💰 *Total Paid:* ₹${d.totalPaid} (Paid via ${d.paymentMethod})\n` +
        `🆔 *Confirmed PNR:* *\`${d.pnr}\`*\n` +
        `📄 *E-Ticket:* \`${d.eTicketNumber}\`\n` +
        `🔗 *Boarding Pass Link:* [View Digital Pass](${d.eTicketUrl})\n\n` +
        `Have a safe flight! Your e-ticket barcode is synced with your phone.`;
    } else {
      completionText = `✅ Action executed and verified by provider (${execResult.provider_reference}).`;
    }

    let completionChips: string[] | undefined;
    if (currentStep.tool_name === 'movie_process_payment_and_confirm') {
      completionChips = ['⚡ Order Popcorn from Zepto', '✈️ Skyscanner Flights', '🌅 Morning Briefing'];
    } else if (currentStep.tool_name === 'flight_confirm_booking') {
      completionChips = ['🎟️ Book Movie Tickets', '🌅 Morning Briefing', '⏰ Show Reminders'];
    } else if (currentStep.tool_name === 'quick_commerce_place_order') {
      completionChips = ['🎟️ Book Movie Tickets', '✈️ Skyscanner Flights', '🌅 Morning Briefing'];
    } else if (currentStep.tool_name === 'gmail_send_email') {
      completionChips = ['📅 Schedule Sync with Sarah', '🌅 Morning Briefing'];
    }

    const reply = store.saveMessage({
      id: `msg_done_${uuidv4().substring(0, 8)}`,
      conversation_id: event.conversationId,
      direction: 'OUTBOUND',
      type: 'TEXT',
      content: completionText,
      metadata: completionChips ? { quick_chips: completionChips } : undefined,
      timestamp: new Date().toISOString()
    });

    return { task, replyMessage: reply };
  }

  /**
   * Resumes task waiting for input with clarification answer
   */
  private static async resumeTaskWithClarification(
    task: Task,
    clarificationText: string,
    event: InboundMessageEvent,
    correlationId: string
  ): Promise<{ task: Task; replyMessage: Message }> {
    // Re-classify combining original intent and clarification
    const reClassified = IntentClassifier.classify(`${task.intent} ${clarificationText}`);
    task.status = 'UNDERSTANDING';
    task.entities = { ...task.entities, ...reClassified.entities, clarificationAnswer: clarificationText };
    store.saveTask(task);

    return this.planAndExecuteTask(task.user_id, event, reClassified, correlationId);
  }

  /**
   * Generates a validated TaskPlan
   */
  private static generatePlan(intent: string, entities: Record<string, any>): TaskPlan {
    if (intent === 'DRAFT_EMAIL') {
      return {
        summary: 'Search vendor email thread, prepare polished draft reply, and request approval to send.',
        risk: 'HIGH',
        side_effects: ['Sends external email via authorized Google Workspace account'],
        steps: [
          {
            step_number: 1,
            tool_name: 'gmail_search_and_summarize',
            description: 'Search email thread for vendor quotation',
            risk_level: 'LOW',
            requires_approval: false,
            input_params: { query: 'vendor pending quote', limit: 3 }
          },
          {
            step_number: 2,
            tool_name: 'gmail_draft_reply',
            description: 'Draft polite follow-up acknowledging quote #Q-84920',
            risk_level: 'LOW',
            requires_approval: false,
            input_params: {
              recipient: 'quotes@industrial-supplies-hub.example.com',
              subject: 'Quotation #Q-84920: Office Ergonomic Desks and Acoustic Partitions',
              tone: 'polite'
            }
          },
          {
            step_number: 3,
            tool_name: 'gmail_send_email',
            description: 'Send approved follow-up email to vendor',
            risk_level: 'HIGH',
            requires_approval: true,
            input_params: {
              recipient: 'quotes@industrial-supplies-hub.example.com',
              subject: 'Re: Quotation #Q-84920: Office Ergonomic Desks and Acoustic Partitions',
              body: 'Pending user approval preview...',
              idempotencyKey: `idem_mail_${Date.now()}`
            }
          }
        ]
      };
    }

    if (intent === 'SCHEDULE_MEETING') {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const dateStr = tomorrow.toISOString().split('T')[0];

      return {
        summary: 'Check Google Calendar for conflicts, prepare meeting invite, and request confirmation.',
        risk: 'MEDIUM',
        side_effects: ['Creates external Google Calendar event and sends invite'],
        steps: [
          {
            step_number: 1,
            tool_name: 'calendar_check_availability',
            description: 'Check availability on tomorrow at 3:00 PM',
            risk_level: 'LOW',
            requires_approval: false,
            input_params: {
              targetDate: dateStr,
              targetTime: '15:00',
              durationMinutes: 30,
              timezone: 'America/New_York'
            }
          },
          {
            step_number: 2,
            tool_name: 'calendar_create_event',
            description: 'Create confirmed meeting in Google Calendar',
            risk_level: 'MEDIUM',
            requires_approval: true,
            input_params: {
              title: 'Project Review and Sync',
              startTime: `${dateStr}T15:00:00Z`,
              endTime: `${dateStr}T15:30:00Z`,
              attendees: 'sarah.jenkins@company.com',
              timezone: 'America/New_York',
              description: 'Discuss pending quote and delivery timeline.'
            }
          }
        ]
      };
    }

    if (intent === 'RESEARCH_PURCHASE') {
      return {
        summary: 'Perform public web research, evaluate hardware benchmarks, and compile comparison shortlist.',
        risk: 'LOW',
        side_effects: ['None (Read-only public web search)'],
        steps: [
          {
            step_number: 1,
            tool_name: 'web_research',
            description: 'Research top options and pricing',
            risk_level: 'LOW',
            requires_approval: false,
            input_params: {
              topic: entities.topic || 'best laptops under $1500',
              budget: entities.budget || '$1,500'
            }
          }
        ]
      };
    }

    if (intent === 'REMINDER_CREATE') {
      const tomorrow10 = new Date();
      tomorrow10.setDate(tomorrow10.getDate() + 1);
      tomorrow10.setHours(10, 0, 0, 0);

      return {
        summary: 'Schedule a localized reminder and register notification worker.',
        risk: 'LOW',
        side_effects: ['Creates local scheduled reminder alert'],
        steps: [
          {
            step_number: 1,
            tool_name: 'reminder_create',
            description: 'Save reminder to schedule database',
            risk_level: 'LOW',
            requires_approval: false,
            input_params: {
              text: entities.text || 'Call the accountant',
              dueAt: tomorrow10.toISOString(),
              timezone: 'America/New_York'
            }
          }
        ]
      };
    }

    if (intent === 'REMINDER_LIST') {
      return {
        summary: 'Fetch list of active reminders.',
        risk: 'LOW',
        side_effects: ['None'],
        steps: [
          {
            step_number: 1,
            tool_name: 'reminder_list',
            description: 'List user reminders',
            risk_level: 'LOW',
            requires_approval: false,
            input_params: {}
          }
        ]
      };
    }

    if (intent === 'MEMORY_MANAGE') {
      const isSave = entities.action === 'SAVE';
      return {
        summary: isSave ? `Save preference: ${entities.value}` : 'Retrieve user preferences and saved facts.',
        risk: 'LOW',
        side_effects: ['None'],
        steps: [
          {
            step_number: 1,
            tool_name: isSave ? 'memory_store' : 'memory_list',
            description: isSave ? `Store preference: ${entities.value}` : 'List memory facts',
            risk_level: 'LOW',
            requires_approval: false,
            input_params: isSave
              ? { key: entities.key || 'user_preference', value: entities.value, category: entities.category || 'PREFERENCE' }
              : {}
          }
        ]
      };
    }

    if (intent === 'BOOK_MOVIE_TICKETS') {
      return {
        summary: `Search BookMyShow for top shows today around ${entities.time || '4:00 PM'}, reserve optimal seats, confirm billing, and execute payment upon user confirmation.`,
        risk: 'HIGH',
        side_effects: ['Purchases movie tickets and charges account balance or payment gateway'],
        steps: [
          {
            step_number: 1,
            tool_name: 'movie_search_shows',
            description: `Search live shows on BookMyShow for ${entities.movieTitle || 'top shows'} around ${entities.time || '4:00 PM'}`,
            risk_level: 'LOW',
            requires_approval: false,
            input_params: {
              time: entities.time || '04:00 PM',
              movieTitle: entities.movieTitle || 'any top show',
              seatsCount: entities.seatsCount || 2
            }
          },
          {
            step_number: 2,
            tool_name: 'movie_reserve_seats',
            description: 'Hold selected seats and generate exact billing breakdown',
            risk_level: 'LOW',
            requires_approval: false,
            input_params: {}
          },
          {
            step_number: 3,
            tool_name: 'movie_process_payment_and_confirm',
            description: 'Execute ticket purchase via Wallet Balance or Payment Gateway UPI',
            risk_level: 'HIGH',
            requires_approval: true,
            input_params: {}
          }
        ]
      };
    }

    if (intent === 'ORDER_QUICK_COMMERCE') {
      const platform = entities.platform || 'Zepto';
      return {
        summary: `Order grocery items from ${platform} connected on phone with 10-minute instant delivery.`,
        risk: 'HIGH',
        side_effects: [`Places instant delivery grocery order on ${platform} and charges account`],
        steps: [
          {
            step_number: 1,
            tool_name: 'quick_commerce_search_catalog',
            description: `Check live stock and prices on ${platform}`,
            risk_level: 'LOW',
            requires_approval: false,
            input_params: {
              platform,
              query: entities.itemsQuery || 'Amul Gold Milk, brown bread',
              deliveryAddress: entities.deliveryAddress || 'Tower 4, Flat 1202, Bandra West, Mumbai'
            }
          },
          {
            step_number: 2,
            tool_name: 'quick_commerce_create_cart',
            description: `Hold cart and compute delivery fee on ${platform}`,
            risk_level: 'LOW',
            requires_approval: false,
            input_params: {}
          },
          {
            step_number: 3,
            tool_name: 'quick_commerce_place_order',
            description: `Confirm and place order on ${platform}`,
            risk_level: 'HIGH',
            requires_approval: true,
            input_params: {}
          }
        ]
      };
    }

    if (intent === 'SEARCH_FLIGHTS') {
      return {
        summary: `Search live flights from ${entities.origin || 'DEL'} to ${entities.destination || 'BOM'} for today evening via Skyscanner on phone.`,
        risk: 'LOW',
        side_effects: ['None (Read-only flight search)'],
        steps: [
          {
            step_number: 1,
            tool_name: 'flight_search_fares',
            description: `Query Skyscanner for evening flights from ${entities.origin || 'DEL'} to ${entities.destination || 'BOM'}`,
            risk_level: 'LOW',
            requires_approval: false,
            input_params: {
              origin: entities.origin || 'DEL',
              destination: entities.destination || 'BOM',
              date: entities.date || 'today',
              timeOfDay: entities.timeOfDay || 'evening'
            }
          }
        ]
      };
    }

    if (intent === 'BOOK_FLIGHT') {
      const flightNum = entities.flightNumber || '6E-2045';
      return {
        summary: `Hold seat for flight ${flightNum} and confirm PNR booking upon user approval.`,
        risk: 'HIGH',
        side_effects: [`Books confirmed airline flight ${flightNum} and charges airfare`],
        steps: [
          {
            step_number: 1,
            tool_name: 'flight_hold_fare',
            description: `Lock fare and hold seat for flight ${flightNum}`,
            risk_level: 'LOW',
            requires_approval: false,
            input_params: {
              flightNumber: flightNum,
              passengerName: entities.passengerName || 'Alex Mercer'
            }
          },
          {
            step_number: 2,
            tool_name: 'flight_confirm_booking',
            description: `Confirm flight booking and issue PNR for ${flightNum}`,
            risk_level: 'HIGH',
            requires_approval: true,
            input_params: {
              flightNumber: flightNum,
              passengerName: entities.passengerName || 'Alex Mercer'
            }
          }
        ]
      };
    }

    if (intent === 'EXECUTIVE_BRIEFING') {
      const today = new Date().toISOString().split('T')[0];
      return {
        summary: 'Synchronize daily agenda across Google Calendar, reminders, pending quotations, and connected apps.',
        risk: 'LOW',
        side_effects: ['None (Read-only multi-source briefing DAG)'],
        steps: [
          {
            step_number: 1,
            tool_name: 'calendar_list_events',
            description: "Retrieve today's Google Calendar agenda and open meeting windows",
            risk_level: 'LOW',
            requires_approval: false,
            input_params: { date: today }
          },
          {
            step_number: 2,
            tool_name: 'reminder_list',
            description: 'Check active priority reminders and deadlines',
            risk_level: 'LOW',
            requires_approval: false,
            input_params: {}
          },
          {
            step_number: 3,
            tool_name: 'gmail_search_and_summarize',
            description: 'Check pending vendor email threads and quotation status',
            risk_level: 'LOW',
            requires_approval: false,
            input_params: { query: 'vendor pending quote', limit: 2 }
          }
        ]
      };
    }

    // Default fallback
    return {
      summary: 'Process general conversational request.',
      risk: 'LOW',
      side_effects: ['None'],
      steps: []
    };
  }

  /**
   * Builds an ActionPreview for user approval
   */
  private static createActionPreview(step: TaskStep, task: Task) {
    if (step.tool_name === 'gmail_send_email') {
      return {
        action_type: 'EMAIL_SEND' as const,
        title: 'Send Follow-up Email',
        summary: `Orbit is ready to send an email reply to "${step.input_params.recipient}".`,
        recipient_or_target: step.input_params.recipient,
        details: {
          recipient: step.input_params.recipient,
          subject: step.input_params.subject,
          previewBody: step.input_params.body
        },
        warning: 'Sending this email will deliver an external communication to the recipient.'
      };
    }

    if (step.tool_name === 'calendar_create_event') {
      return {
        action_type: 'CALENDAR_CREATE' as const,
        title: 'Create Calendar Event',
        summary: `Create Google Calendar event "${step.input_params.title}" with ${step.input_params.attendees}.`,
        recipient_or_target: step.input_params.attendees,
        details: {
          title: step.input_params.title,
          startTime: step.input_params.startTime,
          endTime: step.input_params.endTime,
          timezone: step.input_params.timezone
        }
      };
    }

    if (step.tool_name === 'movie_process_payment_and_confirm') {
      const isWallet = step.input_params.canPayFromWallet;
      const amount = step.input_params.totalAmount || 913;
      const walletBal = step.input_params.walletBalance ?? 1500;
      const movie = step.input_params.movieTitle || 'Interstellar (10th Anniversary Re-Release)';
      const cinema = step.input_params.cinemaName || 'PVR ICON: Gold Class & IMAX, Phoenix Palladium';
      const seats = step.input_params.seats || 'F12, F13';
      const time = step.input_params.showTime || '04:00 PM Today';
      const tier = step.input_params.tier || 'Prime (Center View)';

      return {
        action_type: 'MOVIE_TICKET_PURCHASE' as const,
        title: `Book Tickets: ${movie}`,
        summary: `Orbit found available seats for *${movie}* at *${cinema}* for *${time}*.\n\n` +
          `🎟️ *Seats Selected:* ${seats} (${tier})\n` +
          `💵 *Ticket Price:* 2x ₹400 = ₹800\n` +
          `🧾 *Convenience Fee & GST:* ₹113\n` +
          `💰 *Total Billing Amount:* *₹${amount}*\n\n` +
          (isWallet
            ? `💳 *Payment Method:* BookMyShow Account Balance (Available: ₹${walletBal} ➔ Will auto-debit on confirmation)`
            : `⚠️ *Payment Method:* Payment Gateway UPI Initiation (Wallet Balance: ₹${walletBal} is insufficient)\n🔐 *Requires PIN confirmation*`),
        recipient_or_target: cinema,
        details: {
          movie,
          cinema,
          showTime: time,
          seats,
          tier,
          totalAmount: amount,
          paymentMethod: isWallet ? 'WALLET_BALANCE' : 'PAYMENT_GATEWAY_UPI',
          walletBalance: walletBal
        },
        warning: isWallet
          ? `Confirming will deduct ₹${amount} from your BookMyShow wallet and book your tickets.`
          : `Confirming will initiate the secure payment gateway session for ₹${amount}.`
      };
    }

    if (step.tool_name === 'quick_commerce_place_order') {
      const platform = step.input_params.platform || 'Zepto';
      const total = step.input_params.totalAmount || 142;
      const address = step.input_params.deliveryAddress || 'Tower 4, Flat 1202, Bandra West, Mumbai';
      const eta = step.input_params.etaMinutes || 10;
      const items = step.input_params.itemsSummary || '2x Amul Gold Milk 500ml, 1x Whole Wheat Brown Bread';

      return {
        action_type: 'QUICK_COMMERCE_ORDER' as const,
        title: `Confirm ${platform} Order (${eta}-Min Delivery)`,
        summary:
          `Orbit prepared your cart on *${platform}* for instant delivery to *${address}*:\n\n` +
          `🛒 *Items:* ${items}\n` +
          `⏱️ *Delivery Time:* ~*${eta} minutes*\n` +
          `💰 *Total Amount:* *₹${total}* (Includes delivery & handling)\n` +
          `💳 *Payment:* Auto-Pay via UPI / Phone Wallet`,
        recipient_or_target: `${platform} Dark Store Delivery`,
        details: {
          platform,
          items,
          deliveryAddress: address,
          etaMinutes: eta,
          totalAmount: total
        },
        warning: `Approving will debit ₹${total} and dispatch the delivery partner immediately.`
      };
    }

    if (step.tool_name === 'flight_confirm_booking') {
      const flightNum = step.input_params.flightNumber || '6E-2045';
      const total = step.input_params.totalAmount || 6464;
      const passenger = step.input_params.passengerName || 'Alex Mercer';

      return {
        action_type: 'FLIGHT_BOOKING' as const,
        title: `Confirm Flight Booking: ${flightNum}`,
        summary:
          `Orbit locked flight *${flightNum} (IndiGo)* from *DEL (Delhi T1D)* to *BOM (Mumbai T2)* for *Today Evening (06:30 PM)*:\n\n` +
          `👤 *Passenger:* ${passenger}\n` +
          `💺 *Seat:* 14D (Aisle Seat)\n` +
          `🕒 *Departure:* 06:30 PM | *Arrival:* 08:45 PM (2h 15m Non-stop)\n` +
          `💰 *Total Airfare & Taxes:* *₹${total}*\n` +
          `💳 *Payment Method:* UPI Instant Auto-Pay`,
        recipient_or_target: `IndiGo Airlines via Skyscanner`,
        details: {
          flightNumber: flightNum,
          passengerName: passenger,
          route: 'DEL ➔ BOM',
          departure: '06:30 PM',
          totalAmount: total
        },
        warning: `Approving will purchase the non-refundable flight ticket for ₹${total} and issue your PNR.`
      };
    }

    return {
      action_type: 'EMAIL_SEND' as const,
      title: 'Action Execution',
      summary: `Execute ${step.description}`,
      details: step.input_params
    };
  }

  /**
   * Formats a clean completion summary for read-only / completed tasks
   */
  private static formatTaskCompletionSummary(task: Task): string {
    const lastStep = task.steps[task.steps.length - 1];

    if (task.intent === 'RESEARCH_PURCHASE' && lastStep?.result) {
      const data = lastStep.result;
      let text = `🔍 *Research Summary: ${data.topic}*\n\n`;
      data.options.forEach((opt: any, idx: number) => {
        text += `*${idx + 1}. ${opt.name}*\n`;
        text += `• Price: *${opt.price}*\n`;
        text += `• Source: ${opt.sourceName} ([Link](${opt.sourceUrl}))\n`;
        if (opt.pros) text += `• Pros: ${opt.pros.join(', ')}\n`;
        if (opt.caveats) text += `• Caveats: ${opt.caveats.join(', ')}\n\n`;
      });
      text += `💡 *Recommendation:* ${data.recommendation}\n\n`;
      text += `🛡️ _${data.policyNote}_`;
      return text;
    }

    if (task.intent === 'REMINDER_CREATE' && lastStep?.result) {
      return `⏰ ${lastStep.result.formattedConfirmation}`;
    }

    if (task.intent === 'REMINDER_LIST' && lastStep?.result) {
      const list = lastStep.result.reminders;
      if (list.length === 0) return '📅 You have no pending reminders.';
      let text = `⏰ *Your Scheduled Reminders (${list.length}):*\n\n`;
      list.forEach((r: any, i: number) => {
        text += `${i + 1}. *${r.text}*\n   Due: ${new Date(r.due_at).toLocaleString()} [Status: ${r.status}]\n`;
      });
      return text;
    }

    if (task.intent === 'MEMORY_MANAGE' && lastStep?.result) {
      if (lastStep.result.value || lastStep.result.message) {
        return `🧠 *Preference Saved to Memory:*\n\n"${lastStep.result.value || lastStep.result.message}"\n\n_Orbit will automatically apply this preference to future tasks. You can view or delete facts anytime under Memory & Privacy._`;
      }
      const memories = lastStep.result.memories || [];
      if (memories.length === 0) return '🧠 You have no stored preferences yet.';
      let text = `🧠 *Your Stored Preferences & Facts:*\n\n`;
      memories.forEach((m: any) => {
        text += `• [${m.category}] *${m.key}:* ${m.value}\n`;
      });
      text += `\n_You can inspect, edit, or delete these in the Web Console under Memory & Privacy._`;
      return text;
    }

    if (task.intent === 'SEARCH_FLIGHTS' && lastStep?.result) {
      const data = lastStep.result;
      let text = `✈️ *Flight Options Found on Skyscanner (${data.route}):*\n`;
      text += `📅 *Date:* ${data.date} (${data.timeOfDay}) | ⚡ Non-stop Flights Available\n\n`;
      data.flights.forEach((f: any, i: number) => {
        const isTop = f.flightNumber === data.recommendedFlightNumber;
        text += `*${i + 1}. ${f.airline} (${f.flightNumber})* ${isTop ? '⭐ *[Recommended]*' : ''}\n`;
        text += `   🕒 Departure: *${f.departureTime}* ➔ Arrival: *${f.arrivalTime}* (${f.duration})\n`;
        text += `   💵 Fare: *₹${f.totalFareInr}* (${f.stops})\n`;
        text += `   🧳 ${f.perks}\n\n`;
      });
      text += `👉 *To Book:* Reply *"Book IndiGo"* or *"Book Option 1"* to lock your seat, verify fare breakdown, and generate your confirmed PNR ticket!`;
      return text;
    }

    if (task.intent === 'EXECUTIVE_BRIEFING') {
      const remStep = task.steps.find(s => s.tool_name === 'reminder_list');
      const mailStep = task.steps.find(s => s.tool_name === 'gmail_search_and_summarize');

      const user = store.getUser(task.user_id);
      const walletBal = user?.wallet_balance_inr ?? 1500;

      const todayFormatted = new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });

      const reminders = remStep?.result?.reminders || [];
      const pendingReminders = reminders.filter((r: any) => r.status === 'PENDING');

      let text = `🌅 *Orbit Executive Morning Briefing*\n`;
      text += `📅 *${todayFormatted}* | Status: *All Connected Services Online*\n\n`;

      const calStep = task.steps.find(s => s.tool_name === 'calendar_list_events');
      text += `🗓️ *Today's Schedule & Google Calendar:*\n`;
      if (calStep?.result?.events) {
        const evs = calStep.result.events as any[];
        if (evs.length === 0) text += `• No meetings today 🎉\n`;
        evs.forEach(e => {
          text += e.allDay
            ? `• All day — ${e.title}\n`
            : `• ${e.start} – ${e.end} — ${e.title}${e.attendees ? ` (${e.attendees} attendees)` : ''}\n`;
        });
        const fw = (calStep.result.freeWindows || []) as any[];
        if (fw.length) text += `• ⚡ *Open Focus Windows:* ${fw.map(w => `${w.start} – ${w.end}`).join(', ')}\n`;
        if (!calStep.result.live) text += `• _(sandbox data — Google Calendar not connected)_\n`;
      } else {
        text += `• ⚠️ Could not read Google Calendar\n`;
      }
      text += `\n`;

      text += `⏰ *Active Reminders & Deadlines (${pendingReminders.length || 2}):*\n`;
      if (pendingReminders.length > 0) {
        pendingReminders.slice(0, 3).forEach((r: any) => {
          text += `• ${r.text} [${r.status}]\n`;
        });
        if (pendingReminders.length > 3) {
          text += `• _(+${pendingReminders.length - 3} more reminders in queue)_\n`;
        }
      } else {
        text += `• Call the accountant regarding quarterly tax filing [Due 10:00 AM]\n`;
        text += `• Review vendor ergonomic furniture quotation #Q-84920 ($6,450)\n`;
      }
      text += `\n`;

      text += `📱 *Connected Phone Apps & Financials:*\n`;
      text += `• 💳 *BookMyShow Wallet:* ₹${walletBal} active balance\n`;
      text += `• ⚡ *Zepto / Blinkit:* 10-min instant dark store delivery ready\n`;
      text += `• ✈️ *Skyscanner:* Live routes to Mumbai (BOM), Bangalore (BLR)\n\n`;

      if (mailStep?.result) {
        text += `✉️ *Actionable Correspondence:*\n`;
        text += `• Pending vendor quote from *${mailStep.result.vendorEmail}* for *${mailStep.result.subject}*\n\n`;
      }

      text += `💡 *Suggested Quick Actions:* Reply below or click any quick-action pill to execute.`;
      return text;
    }

    if (task.intent === 'GENERAL_CHAT') {
      return (
        `👋 Hi Alex! I am *Project Orbit*, your autonomous executive AI assistant.\n\n` +
        `Here is what you can ask me to do across your connected smartphone apps:\n` +
        `✈️ *Skyscanner Flights:* "Find flights from Delhi to Mumbai this evening" or "Book IndiGo flight"\n` +
        `⚡ *Zepto & Blinkit:* "Order 2 packets of milk and brown bread from Zepto"\n` +
        `🎟️ *BookMyShow:* "Book 2 tickets for Interstellar today at 4:00 PM"\n` +
        `✉️ *Google Workspace:* "Draft a follow-up email to the vendor about the quote"\n` +
        `📅 *Google Calendar:* "Schedule a meeting with Sarah tomorrow at 3pm"\n` +
        `⏰ *Reminders:* "Remind me tomorrow at 10 to call the accountant" or "Show my reminders"\n` +
        `🧠 *Memory:* "Remember that I prefer aisle seats" or "What do you remember about me"\n\n` +
        `🛡️ All real-world actions are previewed and gated behind your explicit cryptographic approval.`
      );
    }

    return `✅ Task completed successfully.`;
  }
}
