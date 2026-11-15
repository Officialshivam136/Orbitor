// Project Orbit — Automated Acceptance Test CLI Runner
// Cross-platform CLI runner for local development and GitHub Actions CI

async function runTestSuite() {
  const serverUrl = process.env.ORBIT_SERVER_URL || 'http://localhost:3001';
  console.log('================================================================================');
  console.log('🧪 PROJECT ORBIT — ACCEPTANCE TEST SUITE RUNNER (PRD SECTION 13)');
  console.log(`Connecting to: ${serverUrl}`);
  console.log('================================================================================\n');

  // Verify server is alive
  try {
    const healthRes = await fetch(`${serverUrl}/api/health`);
    if (!healthRes.ok) {
      throw new Error(`Server returned HTTP ${healthRes.status}`);
    }
  } catch (err) {
    console.error(`❌ Could not connect to Project Orbit server at ${serverUrl}`);
    console.error(`Ensure the server is running ('npm run dev:server' or 'npm start').`);
    process.exit(1);
  }

  // Execute test suite
  const startTime = Date.now();
  let data;
  try {
    const testRes = await fetch(`${serverUrl}/api/test-suite/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    if (!testRes.ok) {
      throw new Error(`HTTP ${testRes.status} from test endpoint`);
    }
    data = await testRes.json();
  } catch (err) {
    console.error(`❌ Failed to execute test suite:`, err.message);
    process.exit(1);
  }

  const durationMs = Date.now() - startTime;
  const results = data.results || [];
  let passedCount = 0;

  console.log('| ID    | Category                   | Status  | Time   | Name');
  console.log('|-------|----------------------------|---------|--------|----------------------------------------');

  for (const item of results) {
    const statusStr = item.passed ? '✅ PASS' : '❌ FAIL';
    if (item.passed) passedCount++;
    const cat = (item.category || '').padEnd(26, ' ').slice(0, 26);
    const time = `${item.durationMs || 0}ms`.padStart(6, ' ');
    console.log(`| ${item.id} | ${cat} | ${statusStr} | ${time} | ${item.name}`);
  }

  console.log('\n================================================================================');
  console.log(`Summary: ${passedCount}/${results.length} tests passed in ${durationMs}ms`);
  console.log(`All Acceptance Criteria Met: ${data.allPassed ? 'YES ✅' : 'NO ❌'}`);
  console.log('================================================================================');

  if (!data.allPassed || passedCount < results.length) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTestSuite();
