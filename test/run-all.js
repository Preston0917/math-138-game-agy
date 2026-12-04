/* test/run-all.js — Master test runner for /Volumes/Dev/code/agy-math-138-game.
   Executes all 4 test suites and prints exact pass/fail counts.
   Run: node /Volumes/Dev/code/agy-math-138-game/test/run-all.js */
'use strict';

const coreFight = require('./core-fight-test.js');
const contentMath = require('./content-math-test.js');
const feed = require('./feed-test.js');
const browserE2e = require('./browser-e2e.js');

async function main() {
  const results = [];
  results.push(coreFight.run());
  results.push(contentMath.run());
  results.push(feed.run());
  results.push(await browserE2e.run());

  let totalPassed = 0;
  let totalFailed = 0;
  console.log('\n================ MATH 138 TEST SUMMARY ================');
  for (const r of results) {
    totalPassed += r.passed;
    totalFailed += r.failed;
    const status = r.failed === 0 ? 'PASS' : 'FAIL';
    console.log(`  [${status}] ${r.name}: ${r.passed} passed, ${r.failed} failed`);
    if (r.failures && r.failures.length) {
      r.failures.forEach(f => console.log(`         - ${f}`));
    }
    if (r.shots && r.shots.length) {
      console.log('         Screenshots:');
      r.shots.forEach(s => console.log(`           ${s}`));
    }
  }
  console.log('-------------------------------------------------------');
  console.log(`  TOTAL: ${totalPassed} passed, ${totalFailed} failed`);
  console.log('=======================================================\n');

  process.exit(totalFailed > 0 ? 1 : 0);
}

main().catch(err => {
  console.error('run-all FATAL:', err);
  process.exit(1);
});
