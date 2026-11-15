import { store } from './store.js';

console.log('📦 Starting Project Orbit Database Compaction & Vacuum...');
const statsBefore = store.getDbStats();
console.log(`📊 Current State: ${statsBefore.messagesCount} messages, ${statsBefore.tasksCount} tasks, ${statsBefore.auditEventsCount} audit events (${statsBefore.sizeKb} KB)`);

const result = store.compactDatabase({
  maxMessagesPerConversation: 60,
  maxAuditEvents: 200,
  maxClosedTasks: 50
});

const statsAfter = store.getDbStats();
console.log('✅ Compaction Complete!');
console.log(`• Pruned ${result.prunedMessages} stale messages`);
console.log(`• Pruned ${result.prunedTasks} archived tasks`);
console.log(`• Pruned ${result.prunedAuditEvents} old audit events`);
console.log(`• Storage Size: ${Math.round(result.beforeBytes / 1024)} KB ➔ ${Math.round(result.afterBytes / 1024)} KB (${Math.round((1 - result.afterBytes / (result.beforeBytes || 1)) * 100)}% reduction)`);
