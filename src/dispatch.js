import { agencies, casesById, incidentCases, priorities, questions, RECENT_CASE_LIMIT } from './dispatch-cases.js';
import { closeSeasonCall, hasSeasonChoice, seasonDay } from './seasons.js';

const SHIFT_MINUTES = 480;
const shiftKeys = ['C', 'A', 'B'];
const clock = state => state.day * 1440 + state.minutes;
const limit = (value, max) => Math.max(0, Math.min(max, value));
const priorityTarget = { 1: 24, 2: 60, 3: 150 };
const blankStats = () => ({ handled: 0, rating: 0, missed: 0, rerouted: 0 });

export const dispatchCandidates = [
  { id: 'C09', name: 'Imani Reed', role: 'Operadora de despacho', salary: 6250, competence: 86, ethics: 92, shift: 'A', avatar: 'imani', bio: ['Voltou ao bairro onde cresceu após seis anos na central do condado. Tem fama de devolver relatórios incompletos.', 'Returned to her old neighborhood after six years at county dispatch. Known for sending incomplete reports back.'] },
  { id: 'C10', name: 'Omar Haddad', role: 'Operador de despacho', salary: 6470, competence: 89, ethics: 85, shift: 'B', avatar: 'omar', bio: ['Passou do transporte municipal para a central. Conhece os nomes populares das estações e dos acessos de serviço.', 'Moved from municipal transit to dispatch. Knows the local names of stations and service entrances.'] },
  { id: 'C11', name: 'Mei Alvarez', role: 'Operadora de despacho', salary: 5580, competence: 69, ethics: 93, shift: 'C', avatar: 'mei', bio: ['Trabalhou na recepção de um hospital. Pede retorno quando ouve informação conflitante.', 'Worked a hospital front desk. Calls back when details conflict.'] },
  { id: 'C12', name: 'Jules Martin', role: 'Operador de despacho', salary: 5800, competence: 77, ethics: 87, shift: 'B', avatar: 'jules', bio: ['Saiu de uma central regional após uma mudança de cidade. Quer treinar quem cobre a madrugada.', 'Left a regional center after moving cities. Wants to train overnight relief staff.'] },
  { id: 'C13', name: 'Denise Mercer', role: 'Operadora de despacho', salary: 7100, competence: 92, ethics: 86, shift: 'A', avatar: 'denise', level: 3, bio: ['Supervisionou a passagem de plantão em uma rede hospitalar. Cobra justificativa para mudanças de escala.', 'Supervised shift handoffs across a hospital network. Asks for a reason before changing the rota.'] },
  { id: 'C14', name: 'Rafael Cruz', role: 'Operador de despacho', salary: 5980, competence: 78, ethics: 95, shift: 'C', avatar: 'rafael', level: 2, bio: ['Foi atendente de serviços municipais por onze anos. Defende um canal de retorno para cada morador.', 'Handled municipal service calls for eleven years. Argues for a callback on every resident report.'] }
];
export const dispatcherDetails = {
  'Hannah Lee': { avatar: 'hannah', bio: ['Operadora veterana da central. Ficou durante a troca de chefia para garantir que ninguém perdesse acesso ao serviço.', 'A dispatch veteran who stayed through the change in leadership to keep the lines open.'] },
  'Marcus Green': { avatar: 'marcus', bio: ['Conhece o turno da madrugada. Procura uma escala estável depois de anos cobrindo faltas.', 'Knows the overnight shift. Looking for a steady rota after years of covering absences.'] },
  ...Object.fromEntries(dispatchCandidates.map(person => [person.name, person]))
};
export const isDispatcher = person => /operador[a]? de despacho/i.test(person.role);

export const fleetUpgrades = {
  radio: { label: 'Terminal de despacho', price: 8200, upkeep: 110, minutes: 75, detail: 'Reduz em até 2 min a preparação de saídas e a confirmação de rota.' },
  service: { label: 'Pacote de serviço severo', price: 12400, upkeep: 175, minutes: 180, detail: 'Reduz o desgaste em 1 ponto por nível de severidade da ocorrência.' }
};

export const dispatchPolicies = {
  relief: ['Convênio de cobertura', 'Relief coverage agreement'],
  training: ['Formação da central', 'Dispatch training program'],
  open: ['Boletim de cobertura', 'Public coverage report'],
  audit: ['Revisão independente', 'Independent review'],
  network: ['Mesa de serviços integrados', 'Joint services desk'],
  staffing: ['Reforçar o efetivo local', 'Reinforce local staffing']
};

export const dispatchStory = [
  {
    day: 2, title: ['O plantão que ninguém via', 'The shift nobody saw'],
    body: [
      'Hannah mostrou os horários esquecidos na troca de chefia. Chamadas eram registradas sem que alguém ficasse responsável pelo retorno. Ela aceita ficar se você definir quem assume o plantão quando faltarem pessoas.',
      'Hannah shows you the rota that fell through the cracks. Calls were logged with nobody assigned to call back. She will stay if you decide who covers a short-staffed shift.'
    ],
    choices: [
      ['relief', 18000, ['A central parceira cobre a triagem quando sua escala estiver vazia. Custa US$ 1.200 por mês.', 'A partner center triages calls when your desk is empty. Costs $1,200 per month.']],
      ['training', 24000, ['Despachantes atuais e futuros ganham 5 pontos de competência em triagem.', 'Current and future dispatchers gain 5 points of triage skill.']]
    ]
  },
  {
    day: 13, title: ['A audiência das seis', 'The six o’clock hearing'],
    body: [
      'Uma moradora levou ao conselho a sequência de ligações que fez para reunir a família. A prefeitura quer encerrar o assunto com uma nota. Hannah oferece o registro do plantão, sem dados pessoais.',
      'A resident takes her call log to council after trying to reunite her family. City Hall wants to close the matter with a statement. Hannah offers the shift ledger with personal data removed.'
    ],
    choices: [
      ['open', 0, ['Publique indicadores de serviço. Confiança +4, pressão política +5.', 'Publish service figures. Trust +4, political pressure +5.']],
      ['audit', 16000, ['Contrate revisão independente. Integridade +7, pressão política −3.', 'Commission an independent review. Integrity +7, political pressure −3.']]
    ]
  },
  {
    day: 34, title: ['Quem atende amanhã', 'Who answers tomorrow'],
    body: [
      'O gabinete precisa transformar as medidas emergenciais numa política permanente. A representante dos serviços municipais oferece uma única mesa de encaminhamento. Os operadores pedem verba para manter a cobertura própria.',
      'City Hall must turn the emergency measures into permanent policy. A city services representative offers a joint routing desk. The operators ask for a budget to keep coverage in-house.'
    ],
    choices: [
      ['network', 35000, ['Encaminhamentos externos chegam 5 min mais cedo.', 'External handoffs arrive 5 minutes earlier.']],
      ['staffing', 30000, ['Delegar passa a cansar menos e o descanso entre plantões rende mais.', 'Delegation causes less fatigue and staff recover more between shifts.']]
    ]
  }
];

export function newDispatchState() {
  return { xp: 0, score: 0, lifetime: blankStats(), shift: blankStats(), shifts: [], decisions: [], recentCases: [] };
}
export function dispatchRank(xp) {
  const thresholds = [0, 150, 420, 900, 1800, 4200];
  const level = thresholds.filter(threshold => xp >= threshold).length;
  return { level, next: thresholds[level] };
}
export const requiredServiceLevel = person => dispatchCandidates.find(candidate => candidate.id === person.id)?.level || 1;
export const canHire = (state, person) => state.finance.cash >= person.salary * .25 && dispatchRank(state.dispatch.xp).level >= requiredServiceLevel(person);
export const hasPolicy = (state, policy) => state.dispatch.decisions.includes(policy);
export const currentShift = state => shiftKeys[Math.floor(state.minutes / SHIFT_MINUTES)];
export const nextShiftAt = state => (Math.floor(clock(state) / SHIFT_MINUTES) + 1) * SHIFT_MINUTES;
export const clockText = at => String(Math.floor(at % 1440 / 60)).padStart(2, '0') + ':' + String(at % 60).padStart(2, '0');

export function availableOperators(state) {
  return state.staff.filter(person => isDispatcher(person) && person.shift === currentShift(state) &&
    person.status === 'available' && (person.fatigue || 0) < 80 &&
    !state.activeIncidents.some(incident => incident.intake?.phase === 'delegated' && incident.intake.operator === person.id));
}
export function caseFor(incident) {
  const profile = casesById[incident.intake?.caseId];
  return profile?.type === incident.type ? profile : undefined;
}

export function initializeIntake(state, incident, roll, scheduledProfile) {
  if (scheduledProfile) {
    incident.intake = { caseId: scheduledProfile.id, phase: 'ringing', questions: [], reroutes: 0 };
    return;
  }
  const day = seasonDay(state);
  const list = incidentCases[incident.type].filter(profile => profile.minDay <= day);
  const unseen = list.filter(item => !state.dispatch.recentCases.includes(item.id));
  const pool = unseen.length ? unseen : list;
  const profile = pool[Math.floor(roll * pool.length)];
  incident.intake = { caseId: profile.id, phase: 'ringing', questions: [], reroutes: 0 };
  state.dispatch.recentCases = [profile.id, ...state.dispatch.recentCases.filter(id => id !== profile.id)].slice(0, RECENT_CASE_LIMIT);
}

function classify(state, incident, priority, agency) {
  const intake = incident.intake;
  const profile = caseFor(incident);
  const now = clock(state);
  Object.assign(intake, { phase: 'triaged', priority, agency, triagedAt: now });
  incident.title = profile.title[0];
  incident.severity = 4 - priority;
  // A low-priority label never extends the caller's actual escalation window.
  incident.deadline = Math.min(incident.deadline, incident.spawnAt + priorityTarget[profile.priority] * 2);
}

export function dispatchCommand(state, action) {
  const incident = state.activeIncidents.find(item => item.id === action.id && item.stage === 'pending');
  const intake = incident?.intake;
  const now = clock(state);
  if (action.type === 'DISPATCH_SHIFT') {
    const person = state.staff.find(item => item.id === action.id);
    if (!person || !isDispatcher(person) || !shiftKeys.includes(action.shift) || person.shift === action.shift ||
      state.activeIncidents.some(item => item.intake?.phase === 'delegated' && item.intake.operator === person.id)) return false;
    person.shift = action.shift;
    return true;
  }
  if (action.type === 'DISPATCH_POLICY') {
    const chapter = dispatchStory[state.dispatch.decisions.length];
    const choice = chapter?.choices.find(option => option[0] === action.policy);
    if (!choice || state.day < chapter.day || state.finance.cash < choice[1]) return false;
    state.finance.cash -= choice[1];
    if (choice[1]) {
      state.finance.transactions.unshift({ id: 'DISPATCH-' + action.policy, label: dispatchPolicies[action.policy][0], amount: -choice[1], day: state.day });
      state.finance.transactions = state.finance.transactions.slice(0, 80);
    }
    state.dispatch.decisions.push(action.policy);
    if (action.policy === 'relief') state.finance.operations += 1200;
    if (action.policy === 'open') {
      state.city.trust = limit(state.city.trust + 4, 100);
      state.city.politicalPressure = limit(state.city.politicalPressure + 5, 100);
    }
    if (action.policy === 'audit') {
      state.city.integrity = limit(state.city.integrity + 7, 100);
      state.city.politicalPressure = limit(state.city.politicalPressure - 3, 100);
    }
    return true;
  }
  if (!intake) return false;
  if (action.type === 'DISPATCH_ANSWER' && intake.phase === 'ringing') {
    intake.phase = 'interview';
    intake.answeredAt = now;
    state.speed = 0;
    return true;
  }
  if (action.type === 'DISPATCH_QUESTION' && intake.phase === 'interview' &&
    Object.hasOwn(questions, action.question) && !intake.questions.includes(action.question)) {
    intake.questions.push(action.question);
    return true;
  }
  if (action.type === 'DISPATCH_CLASSIFY' && ['interview', 'triaged'].includes(intake.phase) &&
    Object.hasOwn(priorities, action.priority) && Object.hasOwn(agencies, action.agency)) {
    classify(state, incident, Number(action.priority), action.agency);
    return true;
  }
  if (action.type === 'DISPATCH_DELEGATE' && ['ringing', 'interview'].includes(intake.phase)) {
    const operator = availableOperators(state).find(person => person.id === action.operator);
    const relief = action.operator === 'relief' && hasPolicy(state, 'relief') && !availableOperators(state).length &&
      !state.activeIncidents.some(item => item.intake?.phase === 'delegated' && item.intake.operator === 'relief');
    if (!operator && !relief) return false;
    const skill = operator ? operator.competence - (operator.fatigue || 0) / 2 + (hasPolicy(state, 'training') ? 5 : 0) : 78;
    intake.phase = 'delegated';
    intake.operator = operator?.id || 'relief';
    intake.readyAt = now + (operator ? Math.max(4, 15 - Math.floor(skill / 8)) : 13);
    intake.answeredAt ??= now;
    if (operator) {
      const load = (hasPolicy(state, 'staffing') ? 9 : 14) - (hasSeasonChoice(state, 'terminal-local') ? 3 : 0);
      operator.fatigue = limit((operator.fatigue || 0) + load, 100);
    }
    return true;
  }
  if (action.type === 'DISPATCH_FORWARD' && intake.phase === 'triaged' && intake.agency !== 'patrol') {
    const logistics = intake.agency === 'medical' ? 14 : 28;
    const urgency = (intake.priority - 1) * 8;
    intake.phase = 'forwarded';
    const networkBonus = (hasPolicy(state, 'network') ? 5 : 0) + (hasSeasonChoice(state, 'terminal-network') ? 3 : 0);
    intake.readyAt = now + Math.max(3, logistics + urgency + (intake.questions.includes('location') ? 0 : 12) - networkBonus);
    return true;
  }
  return false;
}

export function completeDispatch(state, incident, missed = false) {
  const intake = incident.intake;
  if (!intake || intake.phase === 'closed') return;
  const profile = caseFor(incident);
  const base = intake.questions.length * 9;
  const agency = intake.agency === profile.agency ? 36 : 0;
  const priority = intake.priority === profile.priority ? 22 : 0;
  const elapsed = (incident.onsceneAt ?? clock(state)) - incident.spawnAt;
  const timing = elapsed <= priorityTarget[profile.priority] ? 15 : elapsed <= priorityTarget[profile.priority] * 2 ? 7 : 0;
  // A field-first response keeps working, but the shift report reflects
  // missing intake data instead of crediting questions that were never asked.
  intake.score = missed ? 0 : limit(base + agency + priority + timing - intake.reroutes * 12, 100);
  intake.closedAt = clock(state);
  intake.phase = 'closed';
  const record = { handled: missed ? 0 : 1, rating: intake.score, missed: missed ? 1 : 0, rerouted: intake.reroutes };
  for (const stats of [state.dispatch.lifetime, state.dispatch.shift]) {
    for (const metric of Object.keys(record)) stats[metric] += record[metric];
  }
  state.dispatch.xp += missed ? 0 : 8 + Math.floor(intake.score / 3);
  const totals = state.dispatch.lifetime;
  state.dispatch.score = Math.round(totals.rating / (totals.handled + totals.missed));
  if (!missed && intake.priority < profile.priority) {
    state.city.politicalPressure = limit(state.city.politicalPressure + 1, 100);
  }
  closeSeasonCall(state, incident, intake.score);
}

export function processDispatch(state, now, oldTime, onNotice, onHandoff) {
  if (state.storyStage !== 'office') return;
  if (Math.floor(now / SHIFT_MINUTES) > Math.floor(oldTime / SHIFT_MINUTES)) {
    const ended = shiftKeys[Math.floor(oldTime % 1440 / SHIFT_MINUTES)];
    state.dispatch.shifts.unshift({ at: now, shift: ended, ...state.dispatch.shift });
    state.dispatch.shifts = state.dispatch.shifts.slice(0, 21);
    state.dispatch.shift = blankStats();
    for (const person of state.staff.filter(isDispatcher)) {
      if (person.shift !== ended) person.fatigue = limit((person.fatigue || 0) - (hasPolicy(state, 'staffing') ? 25 : 17), 100);
    }
  }
  for (const incident of state.activeIncidents) {
    const intake = incident.intake;
    if (!intake || incident.stage !== 'pending' || !['delegated', 'forwarded'].includes(intake.phase) || intake.readyAt > now) continue;
    const profile = caseFor(incident);
    if (intake.phase === 'delegated') {
      const operator = state.staff.find(person => person.id === intake.operator);
      const skill = operator ? operator.competence + (hasPolicy(state, 'training') ? 5 : 0) - (operator.fatigue || 0) / 2 : 78;
      intake.questions = [...new Set([...intake.questions, 'location', 'safety', ...(skill >= 75 ? ['access'] : [])])];
      classify(state, incident, skill >= 62 ? profile.priority : Math.max(1, profile.priority - 1), profile.agency);
      delete intake.readyAt;
      onNotice(incident, 'triage');
    } else if (intake.agency === profile.agency) {
      delete intake.readyAt;
      completeDispatch(state, incident);
      onHandoff(incident);
      onNotice(incident, 'handoff');
    } else {
      intake.phase = 'triaged';
      intake.reroutes += 1;
      delete intake.readyAt;
      state.city.trust = limit(state.city.trust - 2, 100);
      onNotice(incident, 'reroute');
    }
  }
}

export function installUpgrade(state, vehicleId, upgradeId) {
  const vehicle = state.fleet.find(item => item.id === vehicleId);
  const upgrade = Object.hasOwn(fleetUpgrades, upgradeId) && fleetUpgrades[upgradeId];
  if (!vehicle || vehicle.status !== 'available' || !upgrade || vehicle.upgrades?.includes(upgradeId) || state.finance.cash < upgrade.price) return false;
  state.finance.cash -= upgrade.price;
  state.finance.maintenance += upgrade.upkeep;
  vehicle.status = 'maintenance';
  vehicle.pendingUpgrade = upgradeId;
  vehicle.readyAt = clock(state) + upgrade.minutes;
  state.finance.transactions.unshift({ id: vehicleId + '-' + upgradeId, label: upgrade.label + ' · ' + vehicle.name, amount: -upgrade.price, day: state.day });
  state.finance.transactions = state.finance.transactions.slice(0, 80);
  return true;
}
