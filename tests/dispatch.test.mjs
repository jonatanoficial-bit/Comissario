import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState, migrateState, reducer } from '../src/state.js';
import { simulateDays, advanceWorld, spawnIncident, worldTime } from '../src/sim.js';
import { availableOperators, caseFor, currentShift, fleetUpgrades, nextShiftAt } from '../src/dispatch.js';
import { originalCases } from '../src/dispatch-cases.js';

function desk() {
  const state = createInitialState(457);
  state.storyStage = 'office';
  state.screen = 'dispatch';
  state.minutes = 480;
  return state;
}
function call(state, caseId, type = 'traffic') {
  const id = spawnIncident(state, type);
  state.activeIncidents.find(item=>item.id===id).intake.caseId = caseId;
  return id;
}
const action = (state, id, type, payload = {}) => reducer(state, { type: 'DISPATCH_' + type, id, ...payload });
function interview(state, id) {
  let next = action(state,id,'ANSWER');
  for (const question of ['location','safety','access']) next = action(next,id,'QUESTION',{ question });
  return next;
}

test('18 casos distinguem prioridade e agência, com pelo menos uma opção por categoria', () => {
  const profiles = Object.values(originalCases).flat();
  assert.equal(new Set(profiles.map(item=>item.id)).size, 18);
  for (const key of ['title','opening','safety','access']) {
    assert.ok(profiles.every(profile=>profile[key].length===2 && profile[key].every(Boolean)));
  }
  for (const list of Object.values(originalCases)) assert.deepEqual([...new Set(list.map(item=>item.priority))].sort(), [1,2,3]);
});

test('entrevista e transferência sobrevivem ao save sem duplicar XP nem fechamento', () => {
  let state = desk();
  const id = call(state,'bridge');
  state = interview(state,id);
  assert.equal(action(state,id,'QUESTION',{question:'location'}),state);
  state = migrateState(state);
  assert.deepEqual(state.activeIncidents[0].intake.questions,['location','safety','access']);
  state = action(state,id,'CLASSIFY',{ priority:1, agency:'medical' });
  state = action(state,id,'FORWARD');
  const before = state.activeIncidents[0].intake.readyAt - worldTime(state);
  state = advanceWorld(migrateState(state),before-1);
  assert.equal(state.activeIncidents[0].intake.phase,'forwarded');
  state = advanceWorld(state,1);
  assert.equal(state.completedIncidents[0].intake.score,100);
  assert.equal(state.stats.incidentsResolved,1);
  assert.equal(state.dispatch.xp,41);
  assert.equal(state.dispatch.lifetime.handled,1);
  assert.equal(advanceWorld(state,60).dispatch.xp,41);
});

test('transferência incorreta custa confiança e volta à fila para correção', () => {
  let state = desk();
  const id = call(state,'bridge');
  state = interview(state,id);
  state = action(state,id,'CLASSIFY',{ priority:3, agency:'city' });
  state = action(state,id,'FORWARD');
  const trust = state.city.trust;
  state = advanceWorld(state,44);
  assert.equal(state.city.trust,trust-2);
  assert.equal(state.activeIncidents[0].intake.phase,'triaged');
  assert.equal(state.activeIncidents[0].intake.reroutes,1);
  const profile = caseFor(state.activeIncidents[0]);
  state = action(state,id,'CLASSIFY',{ priority:profile.priority, agency:profile.agency });
  state = advanceWorld(action(state,id,'FORWARD'),14);
  assert.equal(state.dispatch.lifetime.rerouted,1);
  assert.ok(state.dispatch.score<100);
});

test('contratar, escalar e delegar afeta disponibilidade, fadiga e triagem', () => {
  let state = desk();
  const candidate = state.candidatePool.find(person=>person.id==='C10');
  state = reducer(state,{type:'HIRE',person:candidate});
  const operator = state.staff.find(person=>person.name === candidate.name);
  assert.ok(!availableOperators(state).some(person=>person.id===operator.id));
  state = action(state,operator.id,'SHIFT',{shift:'A'});
  assert.ok(availableOperators(state).some(person=>person.id===operator.id));
  const id = call(state,'bridge');
  state = action(state,id,'DELEGATE',{operator:operator.id});
  assert.ok(!availableOperators(state).some(person=>person.id===operator.id));
  assert.equal(action(state,operator.id,'SHIFT',{shift:'B'}),state);
  assert.equal(reducer(state,{type:'STAFF_ORDER',id:operator.id,order:'rest'}),state);
  state = advanceWorld(state,20);
  assert.equal(state.activeIncidents[0].intake.phase,'triaged');
  assert.equal(state.activeIncidents[0].intake.agency,'medical');
  assert.equal(state.staff.find(person=>person.id===operator.id).fatigue,14);
});

test('passagem de plantão guarda relatório e preserva chamadas abertas', () => {
  const state = desk();
  state.minutes = 959;
  const id = call(state,'bus');
  const next = advanceWorld(state,nextShiftAt(state)-worldTime(state));
  assert.equal(currentShift(next),'B');
  assert.equal(next.dispatch.shifts[0].shift,'A');
  assert.equal(next.activeIncidents[0].id,id);
  assert.deepEqual(migrateState(next).dispatch.shifts,next.dispatch.shifts);
});

test('políticas passam para o próximo capítulo e têm efeito persistente sem pagamento repetido', () => {
  const state = desk();
  state.day = 2;
  const after = action(state,null,'POLICY',{policy:'relief'});
  assert.equal(after.finance.operations,state.finance.operations+1200);
  assert.equal(after.finance.cash,state.finance.cash-18000);
  assert.equal(action(after,null,'POLICY',{policy:'relief'}),after);
  assert.deepEqual(migrateState(after).dispatch.decisions,['relief']);
  const next = simulateDays(after,11);
  assert.ok(action(next,null,'POLICY',{policy:'audit'}).city.integrity>next.city.integrity);
});

test('equipamento bloqueia a viatura até instalação e altera o ETA sem reparar condição', () => {
  const state = desk();
  const id = call(state,'bus');
  const act = { type:'FLEET_UPGRADE',id:'V-001',upgrade:'radio' };
  const send = { type:'DISPATCH',incidentId:id,vehicleId:'V-001' };
  let next = reducer(state,act);
  assert.equal(next.finance.cash,state.finance.cash-fleetUpgrades.radio.price);
  assert.equal(reducer(next,send),next);
  next = advanceWorld(migrateState(next),fleetUpgrades.radio.minutes);
  assert.deepEqual(next.fleet[0].upgrades,['radio']);
  assert.equal(next.fleet[0].condition,state.fleet[0].condition);
  assert.equal(reducer(next,act),next);
  const before = reducer(advanceWorld(state,75),send).activeIncidents[0].eta;
  assert.equal(reducer(next,send).activeIncidents[0].eta,before-2);
});

test('save v4 migra sem alterar equipe, relógio ou casos já em andamento', () => {
  const state = desk();
  const id = call(state,'bus');
  state.schemaVersion = 4;
  delete state.dispatch;
  delete state.settings.dispatchLocale;
  delete state.activeIncidents[0].intake;
  state.candidatePool = state.candidatePool.filter(person=>Number(person.id.slice(1))<9);
  const next = migrateState(state);
  assert.equal(next.activeIncidents[0].id,id);
  assert.deepEqual(next.staff,state.staff);
  assert.equal(next.minutes,state.minutes);
  assert.equal(next.candidatePool.length,state.candidatePool.length+6);
  assert.equal(next.dispatch.xp,0);
  assert.equal(state.dispatch,undefined);
});
