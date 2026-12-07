import { linkedCases } from './season-cases.js';

const DAY = 1440;
const time = s => s.day * DAY + s.minutes;
const bounded = value => Math.max(0, Math.min(100, value));
const resultValues = ['confirmed', 'reopened'];
const stages = ['planned', 'live', 'return-planned', 'return-live', 'closed'];

export const seasons = [
  {
    id: 'hospital', day: 0, district: 'brooklyn', contact: 'Elena Morris', avatar: 'elena-morris', scene: 'c06',
    title: ['A porta do hospital', 'The hospital door'],
    description: ['Na primeira manhã do mandato, a enfermeira Elena Morris encontra duas rotas de acesso cadastradas para o mesmo hospital. O plantão da noite recebeu a rota antiga e as ambulâncias estão sendo redirecionadas na entrada.',
      'On the first morning of your term, nurse Elena Morris finds two access routes on file for the same hospital. The overnight shift received the old route, and ambulances are being redirected at the entrance.'],
    choices: [
      { id: 'hospital-lane', first: 'rampa-open', cost: 8000, effects: { security: 2 }, title: ['Organizar a travessia com a patrulha', 'Organize the crossing with patrol'],
        detail: ['A patrulha assume a entrada antes da troca de turno. Segurança +2.', 'Patrol takes charge of the entrance before shift change. Security +2.'] },
      { id: 'hospital-care', first: 'rampa-care', cost: 12000, effects: { health: 3 }, title: ['Autorizar cobertura clínica na entrada antiga', 'Authorize medical cover at the old entrance'],
        detail: ['A unidade de saúde cobre o acesso que ainda aparece nos cadastros. Saúde +3.', 'The health service covers the entrance still listed in the records. Health +3.'] }
    ],
    confirm: 'rampa-confirm', reopen: 'rampa-reopen'
  },
  {
    id: 'warehouse', day: 11, district: 'queens', contact: 'Ruth Takahashi', avatar: 'ruth-takahashi', scene: 'c07',
    title: ['De quem é o inventário?', 'Whose inventory is it?'],
    description: ['Ruth Takahashi, responsável pelo recebimento, liga depois de encontrar ordens conflitantes para uma remessa municipal. O Arquivo Ponte dá contexto à denúncia. O conselho quer uma decisão antes da próxima conferência.',
      'Receiving supervisor Ruth Takahashi finds conflicting orders for a municipal shipment. The Bridge File gives her report context. Council wants a decision before the next inventory.'],
    choices: [
      { id: 'warehouse-audit', first: 'armazem-audit', cost: 18500, effects: { integrity: 5, politicalPressure: 3 }, title: ['Abrir revisão independente', 'Open an independent review'],
        detail: ['Preserve os dois registros e pague uma revisão externa. Integridade +5, pressão política +3.', 'Preserve both records and commission an external review. Integrity +5, political pressure +3.'] },
      { id: 'warehouse-inspect', first: 'armazem-inspect', cost: 6500, effects: { morale: 3 }, title: ['Conferir com a equipe municipal', 'Reconcile with municipal staff'],
        detail: ['A equipe interna ganha prazo para conferir a transferência. Moral +3.', 'The internal team gets time to reconcile the transfer. Morale +3.'] }
    ],
    confirm: 'armazem-confirm', reopen: 'armazem-reopen'
  },
  {
    id: 'terminal', day: 29, district: 'staten', contact: 'Malik Green', avatar: 'malik-green', scene: 'c04',
    title: ['O turno entre duas margens', 'The shift between two shores'],
    description: ['Malik Green administra a troca de turnos no terminal. Ele documentou as lacunas entre o fim do plantão municipal e o início da equipe regional. A escolha define quem cobre a cidade quando a próxima fila fechar uma saída.',
      'Malik Green manages handovers at the ferry terminal. He documented the gaps between the municipal and regional shifts. Your decision determines who covers the city the next time a queue blocks an exit.'],
    choices: [
      { id: 'terminal-network', first: 'estacao-network', cost: 23000, upkeep: 850, effects: { trust: 3 }, title: ['Firmar cobertura conjunta', 'Fund joint coverage'],
        detail: ['Encaminhamentos externos ganham 3 min. Confiança +3 e custo mensal de US$ 850.', 'External handoffs arrive 3 minutes sooner. Trust +3, $850 monthly.'] },
      { id: 'terminal-local', first: 'estacao-staff', cost: 20000, effects: { morale: 5 }, title: ['Manter a escala dentro da central', 'Keep staffing in house'],
        detail: ['Treinamento de passagem reduz em 3 pontos a fadiga ao delegar. Moral +5.', 'Handover training cuts the fatigue cost of delegation by 3. Morale +5.'] }
    ],
    confirm: 'estacao-confirm', reopen: 'estacao-reopen'
  },
  {
    id: 'council', day: 59, district: 'manhattan', contact: 'Nora Benitez', avatar: 'nora-benitez', scene: 'c09',
    title: ['A cadeira do comissário', 'The commissioner’s chair'],
    description: ['Nora Benitez reúne os depoimentos dos bairros. O conselho quer saber o que o departamento fez com os relatos que voltaram. A audiência vai confrontar suas decisões com o serviço entregue.',
      'Nora Benitez gathers district testimony. Council wants to know what happened to the reports that came back. The hearing will compare your decisions with the service delivered.'],
    choices: [
      { id: 'council-open', first: 'audiencia-open', cost: 0, effects: { trust: 4, politicalPressure: 4 }, title: ['Abrir audiência aos bairros', 'Open the hearing to residents'],
        detail: ['Moradores participam com seus representantes. Confiança +4, pressão política +4.', 'Residents attend with their representatives. Trust +4, political pressure +4.'] },
      { id: 'council-review', first: 'audiencia-review', cost: 19000, effects: { integrity: 5, politicalPressure: -4 }, title: ['Pedir relatório técnico independente', 'Commission an independent technical report'],
        detail: ['Uma comissão examina os registros e recebe testemunhas. Integridade +5, pressão política −4.', 'A panel reviews records and hears witnesses. Integrity +5, political pressure −4.'] }
    ],
    confirm: 'audiencia-confirm', reopen: 'audiencia-reopen'
  }
];

export const seasonEndings = {
  'public-record': {
    title: ['Prestação de contas em público', 'An open public record'],
    detail: ['O conselho manteve o mandato e incorporou a revisão de registros à rotina. As decisões ficam abertas à fiscalização dos bairros.', 'Council renewed your mandate and made records review routine. Districts can scrutinize your decisions.']
  },
  'trusted-service': {
    title: ['Mandato renovado pela rede de serviço', 'Renewed on the strength of public service'],
    detail: ['Os plantões resolveram a maior parte dos retornos. O conselho manteve o comando e confirmou os acordos construídos durante a campanha.', 'Shifts resolved most return calls. Council renewed your leadership and confirmed the agreements built during the campaign.']
  },
  'oversight-plan': {
    title: ['Continuidade com plano de supervisão', 'Continuity with an oversight plan'],
    detail: ['A audiência registrou lacunas no atendimento ou na gestão. Você segue no cargo e precisa melhorar o serviço nas próximas avaliações.', 'The hearing documented service or management gaps. You remain in office and must improve service at the next reviews.']
  }
};

export const newSeasons = () => ({ dossiers: [], ending: null });
export const seasonDay = s => Math.max(0, s.day - Math.floor((s.career.startedAt || 0) / DAY));
export const hasSeasonChoice = (s, id) => s.seasons.dossiers.some(record => record.choiceId === id);

export function nextSeason(s) {
  return s.seasons.dossiers.some(record => record.stage !== 'closed') ? null : seasons[s.seasons.dossiers.length] || null;
}

export function chooseSeason(s, seasonId, choiceId) {
  const season = nextSeason(s);
  const choice = season?.choices.find(item => item.id === choiceId);
  if (s.storyStage !== 'office' || s.career.startedAt === null || season?.id !== seasonId ||
    !choice || seasonDay(s) < season.day || s.finance.cash < choice.cost) return false;
  s.finance.cash -= choice.cost;
  s.finance.operations += choice.upkeep || 0;
  for (const [key, impact] of Object.entries(choice.effects)) s.city[key] = bounded(s.city[key] + impact);
  if (choice.cost) {
    s.finance.transactions.unshift({ id: 'SEASON-' + season.id, label: choice.title[0], amount: -choice.cost, day: s.day });
    s.finance.transactions = s.finance.transactions.slice(0, 80);
  }
  s.seasons.dossiers.push({
    id: season.id, choiceId, stage: 'planned', decidedAt: time(s), nextAt: time(s) + 75,
    firstId: null, returnId: null, firstResult: null, returnResult: null
  });
  return true;
}

export function scheduledSeasonCase(s, now = time(s)) {
  const record = s.seasons.dossiers.at(-1);
  if (!record || !['planned', 'return-planned'].includes(record.stage) || record.nextAt > now) return null;
  const season = seasons.find(item => item.id === record.id);
  const returning = record.stage === 'return-planned';
  const caseId = returning ? season[record.firstResult === 'confirmed' ? 'confirm' : 'reopen'] :
    season.choices.find(choice => choice.id === record.choiceId).first;
  return { record, season, profile: linkedCases[caseId], returning };
}

export function markSeasonCall(scheduled, incidentId) {
  const { record, returning } = scheduled;
  record.stage = returning ? 'return-live' : 'live';
  record[returning ? 'returnId' : 'firstId'] = incidentId;
  record.nextAt = null;
}

export function seasonBoundary(s) {
  return s.seasons.dossiers.at(-1)?.nextAt;
}

function finishCampaign(s) {
  const successfulReturns = s.seasons.dossiers.filter(record => record.returnResult === 'confirmed').length;
  const financialReview = (s.finance.arrears || 0) > s.finance.monthlyRelease;
  const stable = successfulReturns >= 3 && s.city.trust >= 40 && s.city.integrity >= 45 && !financialReview;
  const reviewed = hasSeasonChoice(s, 'warehouse-audit') && (hasSeasonChoice(s, 'council-review') || s.city.integrity >= 70);
  const id = stable ? (reviewed ? 'public-record' : 'trusted-service') : 'oversight-plan';
  s.seasons.ending = { id, at: time(s), successfulReturns, trust: s.city.trust, integrity: s.city.integrity };
  s.city.politicalPressure = bounded(s.city.politicalPressure + (stable ? -5 : 3));
}

export function closeSeasonCall(s, incident, score) {
  const record = s.seasons.dossiers.at(-1);
  const first = record?.stage === 'live' && record.firstId === incident.id;
  const returning = record?.stage === 'return-live' && record.returnId === incident.id;
  if (!first && !returning) return;
  const confirmed = score >= 65 && !incident.escalated;
  const result = confirmed ? 'confirmed' : 'reopened';
  if (first) {
    record.firstResult = result;
    record.stage = 'return-planned';
    record.nextAt = time(s) + (confirmed ? 2 * DAY : 8 * 60);
    return;
  }
  record.returnResult = result;
  record.stage = 'closed';
  s.city.trust = bounded(s.city.trust + (confirmed ? 2 : -2));
  if (s.seasons.dossiers.length === seasons.length) finishCampaign(s);
}

const timestamp = value => Number.isSafeInteger(value) && value >= 0;
export function validateSeasons(s, fail) {
  const seasonState = s.seasons;
  if (!seasonState || !Array.isArray(seasonState.dossiers) || seasonState.dossiers.length > seasons.length) fail('temporadas');
  for (const [index, record] of seasonState.dossiers.entries()) {
    const season = seasons[index];
    if (!record || record.id !== season.id || !season.choices.some(item => item.id === record.choiceId) ||
      !timestamp(record.decidedAt) || !stages.includes(record.stage)) fail('dossiê da temporada');
    if (index < seasonState.dossiers.length - 1 && record.stage !== 'closed') fail('ordem das temporadas');
    const planned = record.stage === 'planned' || record.stage === 'return-planned';
    if (planned ? (!timestamp(record.nextAt) || record.nextAt < record.decidedAt) : record.nextAt !== null) fail('agenda do dossiê');
    const requiresFirst = record.stage !== 'planned';
    const requiresReturn = ['return-live', 'closed'].includes(record.stage);
    const requiresFirstResult = stages.indexOf(record.stage) >= stages.indexOf('return-planned');
    if (requiresFirst ? !/^INC-\d+$/.test(record.firstId) : record.firstId !== null) fail('primeira chamada do dossiê');
    if (requiresReturn ? (!/^INC-\d+$/.test(record.returnId) || record.firstId === record.returnId) : record.returnId !== null) fail('retorno do dossiê');
    if (requiresFirstResult ? !resultValues.includes(record.firstResult) : record.firstResult !== null) fail('resultado da chamada do dossiê');
    if (record.stage === 'closed' ? !resultValues.includes(record.returnResult) : record.returnResult !== null) fail('resultado do retorno do dossiê');
    if (['live','return-live'].includes(record.stage)) {
      const id = record.stage === 'live' ? record.firstId : record.returnId;
      const profileId = record.stage === 'live' ? season.choices.find(item => item.id === record.choiceId).first :
        season[record.firstResult === 'confirmed' ? 'confirm' : 'reopen'];
      if (!s.activeIncidents.some(item => item.id === id && item.intake?.caseId === profileId &&
        item.districtId === season.district)) fail('chamada ativa do dossiê');
    }
  }
  for (const incident of s.activeIncidents) {
    if (!Object.hasOwn(linkedCases,incident.intake?.caseId)) continue;
    const linked = seasonState.dossiers.find(record =>
      (record.stage === 'live' && record.firstId === incident.id) || (record.stage === 'return-live' && record.returnId === incident.id));
    if (!linked) fail('chamada sem dossiê');
  }
  const ending = seasonState.ending;
  const completed = seasonState.dossiers.length === seasons.length && seasonState.dossiers.at(-1).stage === 'closed';
  if (completed) {
    if (!ending || !Object.hasOwn(seasonEndings, ending.id) || !timestamp(ending.at) ||
      !Number.isInteger(ending.successfulReturns) || ending.successfulReturns !== seasonState.dossiers.filter(record => record.returnResult === 'confirmed').length ||
      ![ending.trust,ending.integrity].every(value => Number.isFinite(value) && value >= 0 && value <= 100)) fail('desfecho das temporadas');
  } else if (ending !== null) fail('desfecho antes da audiência');
}
