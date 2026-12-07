import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState, migrateState, reducer, SCHEMA_VERSION } from '../src/state.js';
import { advanceWorld, spawnIncident, worldTime } from '../src/sim.js';
import { caseFor } from '../src/dispatch.js';
import { casesById, incidentCases } from '../src/dispatch-cases.js';
import { nextSeason, seasonDay, seasons } from '../src/seasons.js';
import { openingChoices } from '../src/content.js';

function campaign() {
  const initial = createInitialState(569);
  const state = reducer(initial, { type:'OPENING_CHOICE', choice:openingChoices[0] });
  state.director.nextCallAt = 1_000_000;
  state.director.nextIncidentAt = 1_000_000;
  state.director.nextCrisisAt = 1_000_000;
  state.career.nextReviewAt = 1_000_000;
  return state;
}
const choose = (s, id, choiceId) => reducer(s, {type:'SEASON_DECISION',id,choiceId});
const dossier = state => state.seasons.dossiers.at(-1);
const active = state => state.activeIncidents.find(i=>[dossier(state).firstId,dossier(state).returnId].includes(i.id));
function untilScheduledCall(s) {
  return advanceWorld(s,dossier(s).nextAt-worldTime(s),{interrupt:true});
}
function clearCall(s, accurate = true) {
  const incident = active(s);
  const item = caseFor(incident);
  if (!accurate) return advanceWorld(s,721);
  const apply = (state, type, extra={}) => reducer(state,{type:'DISPATCH_'+type,id:incident.id,...extra});
  let next = apply(s,'ANSWER');
  for (const question of ['location','safety','access']) next = apply(next,'QUESTION',{question});
  next = apply(next,'CLASSIFY',{priority:item.priority,agency:item.agency});
  if (item.agency === 'patrol') {
    const available = next.fleet.find(v=>v.status==='available' && v.condition>=25);
    next = reducer(next,{type:'DISPATCH',incidentId:incident.id,vehicleId:available.id});
    next = advanceWorld(next,active(next).eta);
    return reducer(next,{type:'RESOLVE_INCIDENT',incidentId:incident.id,choice:'A'});
  }
  next = apply(next,'FORWARD');
  return advanceWorld(next,active(next).intake.readyAt-worldTime(next));
}

test('catálogo de 82 perfis tem idiomas, famílias de ocorrência e ligações de dossiê válidas', () => {
  assert.equal(Object.keys(casesById).length,82);
  assert.equal(Object.values(incidentCases).flat().length,66);
  for (const entry of Object.values(casesById)) {
    assert.ok(Object.hasOwn(incidentCases,entry.type));
    assert.ok(['patrol','medical','city'].includes(entry.agency));
    assert.ok([1,2,3].includes(entry.priority));
    for (const key of ['title','opening','safety','access']) assert.equal(entry[key].filter(value=>value.length>0).length,2);
  }
  for (const season of seasons) {
    for (const id of [season.confirm,season.reopen,...season.choices.map(choice=>choice.first)]) {
      assert.ok(casesById[id]);
      assert.equal(casesById[id].caller,season.contact);
    }
  }
});

test('decisões têm janela, custo e operação idempotente, inclusive após migração', () => {
  const initial = campaign();
  assert.equal(choose(initial,'warehouse','warehouse-audit'),initial);
  const selected = choose(initial,'hospital','hospital-care');
  assert.equal(initial.finance.cash-selected.finance.cash,12000);
  assert.equal(selected.city.health,initial.city.health+3);
  assert.equal(nextSeason(selected),null);
  assert.equal(choose(selected,'hospital','hospital-lane'),selected);
  assert.equal(choose(selected,'warehouse','warehouse-audit'),selected);
  assert.equal(dossier(selected).stage,'planned');
  assert.deepEqual(migrateState(selected).seasons, selected.seasons);
  assert.equal(dossier(advanceWorld(selected,74)).stage,'planned');
  const started = untilScheduledCall(selected);
  assert.equal(dossier(started).stage,'live');
  assert.equal(dossier(started).firstId,active(started).id);
  assert.equal(caseFor(active(started)).id,'rampa-care');
});

test('retorno confirmado reaparece em dois dias, com o mesmo interlocutor e local e sem duplicar XP', () => {
  let state = untilScheduledCall(choose(campaign(),'hospital','hospital-care'));
  const first = structuredClone(active(state));
  state = clearCall(state);
  assert.equal(dossier(state).firstResult,'confirmed');
  assert.equal(dossier(state).nextAt-worldTime(state),2880);
  assert.equal(dossier(state).stage,'return-planned');
  state = untilScheduledCall(migrateState(state));
  const followUp = active(state);
  assert.equal(followUp.districtId,first.districtId);
  assert.equal(followUp.nodeId,first.nodeId);
  assert.equal(caseFor(followUp).caller,caseFor(first).caller);
  assert.equal(caseFor(followUp).id,'rampa-confirm');
  state = clearCall(migrateState(state));
  assert.equal(dossier(state).stage,'closed');
  assert.equal(dossier(state).returnResult,'confirmed');
  const xp = state.dispatch.xp;
  assert.equal(advanceWorld(migrateState(state),480).dispatch.xp,xp);
  assert.equal(choose(state,'warehouse','warehouse-audit'),state);
});

test('um encaminhamento perdido reabre o dossiê no próximo plantão com outro perfil', () => {
  let state = untilScheduledCall(choose(campaign(),'hospital','hospital-lane'));
  const first = active(state);
  state = clearCall(state,false);
  assert.equal(dossier(state).firstResult,'reopened');
  assert.equal(dossier(state).nextAt-worldTime(state),480);
  state = untilScheduledCall(state);
  assert.equal(caseFor(active(state)).id,'rampa-reopen');
  assert.notEqual(active(state).id, first.id);
  assert.equal(dossier(clearCall(state)).returnResult,'confirmed');
});

test('lotação adia o dossiê sem duplicá-lo; ao liberar vaga os casos podem coexistir', () => {
  let state = choose(campaign(),'hospital','hospital-lane');
  spawnIncident(state,'missing');
  const ordinary = spawnIncident(state,'blackout');
  const closing = state.activeIncidents.find(item=>item.id===ordinary);
  closing.spawnAt -= 620;
  closing.deadline = worldTime(state) + 120;
  state = advanceWorld(state,75,{interrupt:true});
  assert.equal(dossier(state).stage,'planned');
  assert.equal(state.activeIncidents.length,2);
  state = advanceWorld(state,26,{interrupt:true});
  assert.equal(dossier(state).stage,'live');
  assert.equal(state.activeIncidents.length,2);
  assert.equal(state.activeIncidents.filter(i=>i.id===dossier(state).firstId).length,1);
  assert.equal(state.completedIncidents.find(item=>item.id===ordinary).resolution,'missed');
});

function allSeasons(selection, accurate = true) {
  let state = campaign();
  for (const [index, season] of seasons.entries()) {
    const days = Math.max(0,season.day-seasonDay(state));
    state = advanceWorld(state,1440*days);
    state = choose(state, season.id, season.choices[selection[index]].id);
    state = clearCall(untilScheduledCall(state), accurate);
    state = clearCall(untilScheduledCall(migrateState(state)), accurate);
  }
  return state;
}
test('a audiência calcula três desfechos com base nas escolhas e nos retornos reais', () => {
  const publicRecord = allSeasons([1,0,0,1]);
  const service = allSeasons([0,1,1,0]);
  const oversight = allSeasons([0,1,1,0],false);
  assert.equal(publicRecord.seasons.ending.id,'public-record');
  assert.equal(service.seasons.ending.id,'trusted-service');
  assert.equal(oversight.seasons.ending.id,'oversight-plan');
  assert.deepEqual(migrateState(publicRecord).seasons,publicRecord.seasons);
  assert.equal(publicRecord.seasons.ending.successfulReturns,4);
  assert.equal(publicRecord.career.status,'active');
  const live = advanceWorld(publicRecord,1440);
  assert.equal(live.day,publicRecord.day+1);
  assert.deepEqual(live.seasons.ending,publicRecord.seasons.ending);
});

test('save da Parte 5 preserva atendimento aberto e recebe a agenda nova vazia', () => {
  const before = campaign();
  spawnIncident(before,'health');
  before.schemaVersion = 5;
  before.screen = 'dispatch';
  delete before.seasons;
  const after = migrateState(before);
  assert.deepEqual(after.seasons,{dossiers:[],ending:null});
  assert.deepEqual(after.activeIncidents,before.activeIncidents);
  assert.equal(after.schemaVersion,SCHEMA_VERSION);
  assert.equal(before.seasons,undefined);
  const invalid = untilScheduledCall(choose(campaign(),'hospital','hospital-care'));
  invalid.seasons.dossiers[0].firstId='INC-9999';
  assert.throws(()=>migrateState(invalid),/chamada ativa do dossiê/);
});
