import test from 'node:test';import assert from 'node:assert/strict';import {makePlan,makeCustomPlan,clock} from './rules.js';
test('exact boundary keeps the complete last song',()=>{let p=makePlan();assert.equal(clock(p.leave),'23:04');assert.equal(p.complete,3)});
test('coat and step-free allowances may consume two songs',()=>{let p=makePlan({coat:true,stepFree:true});assert.equal(clock(p.leave),'22:54');assert.equal(p.complete,1)});
test('same allowances can put an early train before the encore',()=>{let p=makePlan({coat:true,stepFree:true,mode:'train'});assert.equal(clock(p.leave),'22:47');assert.equal(p.complete,0)});
test('every ticket includes all legs and a later fully budgeted fallback',()=>{for(const mode of ['train','encore'])for(const coat of [true,false])for(const stepFree of [true,false])for(const buffer of [true,false]){let p=makePlan({mode,coat,stepFree,buffer});assert.equal(p.leave+p.total,p.service.departure);assert.equal(p.fallbackLeave+p.total,1428);assert.ok(p.fallbackLeave>p.leave)}});
test('custom ride adds only the selected allowances', () => {
  const plan = makeCustomPlan('23:31', '16', { coat: true, stepFree: true, buffer: true });
  assert.equal(plan.total, 29);
  assert.equal(clock(plan.leave), '23:02');
  assert.equal(plan.daysBefore, 0);
});

test('a departure after midnight can require leaving the day before', () => {
  const plan = makeCustomPlan('00:08', '16', { stepFree: true });
  assert.equal(clock(plan.leave), '23:48');
  assert.equal(plan.daysBefore, 1);
  assert.equal(clock(makeCustomPlan('00:16', '16').leave), '00:00');
  assert.equal(makeCustomPlan('00:16', '16').daysBefore, 0);
});

test('custom ride rejects missing or malformed input', () => {
  for (const [departure, walk] of [['', '16'], ['24:00', '16'], ['09:61', '16'], ['00:08', ''], ['00:08', '-1'], ['00:08', '2.5'], ['00:08', '1440']]) {
    assert.equal(makeCustomPlan(departure, walk), null);
  }
  assert.equal(makeCustomPlan('00:08', '0').total, 0);
});
