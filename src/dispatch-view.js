import { seasons } from './seasons.js';
import { seasonPortrait } from './season-view.js';
import { agencies, priorities, questions } from './dispatch-cases.js';
import { availableOperators, caseFor, clockText, currentShift, dispatcherDetails, dispatchPolicies, dispatchRank, dispatchStory, fleetUpgrades, hasPolicy, isDispatcher, nextShiftAt } from './dispatch.js';
import { formatCurrency } from './i18n.js';
import { icon } from './icons.js';
import { badge, button, e, meter } from './view-helpers.js';

const bilingual = (s, pt, en) => s.settings.dispatchLocale === 'en-US' ? en : pt;
const word = (s, pair) => bilingual(s, ...pair);
const amount = (s, value) => formatCurrency(value, s.settings.dispatchLocale);
const districtName = (s, incident) => s.city.districts.find(item => item.id === incident.districtId)?.name || '';
const labelTime = (s, at) => bilingual(s, 'Dia ', 'Day ') + (Math.floor(at / 1440) + 1) + ' · ' + clockText(at);
const openCalls = s => s.activeIncidents.filter(i => i.intake && i.intake.phase !== 'closed');
const phaseNames = {
  ringing: ['Na linha', 'Ringing'], interview: ['Em entrevista', 'On the line'],
  delegated: ['Com atendente', 'With operator'], triaged: ['Classificada', 'Classified'],
  forwarded: ['Aguardando equipe parceira', 'Awaiting partner service'],
  field: ['Com equipe de campo', 'With field response']
};

export function staffPortrait(person) {
  const avatar = dispatcherDetails[person.name]?.avatar;
  return avatar ? `<img class="dispatch-portrait" src="./assets/portraits/${avatar}.webp" alt="" width="68" height="68">` : '';
}

export function dispatchSignalHTML(s) {
  if (s.screen === 'dispatch' || s.career.status === 'dismissed') return '';
  const count = openCalls(s).filter(i => i.intake.phase === 'ringing').length;
  if (!count) return '';
  return `<section class="desk-signal"><span>${icon('phone')} <b>${count === 1 ? 'Chamada de um morador na linha' : count + ' chamadas de moradores na linha'}</b></span>${button('Abrir central de atendimento','navigate','data-screen="dispatch"','secondary')}</section>`;
}

function summary(s) {
  const rank = dispatchRank(s.dispatch.xp);
  const coverage = availableOperators(s).length;
  const values = [
    [bilingual(s,'Nível de serviço','Service level'), rank.level + ' · ' + s.dispatch.xp + ' XP',
      rank.next ? bilingual(s,'Próximo nível em ','Next level in ') + (rank.next - s.dispatch.xp) + ' XP' : bilingual(s,'Nível máximo','Highest level')],
    [bilingual(s,'Nota acumulada','Career rating'), s.dispatch.score + '/100',
      s.dispatch.lifetime.handled + bilingual(s,' chamadas concluídas',' calls completed')],
    [bilingual(s,'Cobertura agora','Available coverage'), coverage,
      bilingual(s,'Atendimento pessoal sempre disponível','You can always answer in person')]
  ];
  return `<div class="desk-stats">${values.map(([title,value,detail])=>`<article><span>${e(title)}</span><strong>${e(value)}</strong><small>${e(detail)}</small></article>`).join('')}</div>`;
}

function queue(s, list, selected) {
  return `<aside class="desk-queue"><h2>${bilingual(s,'Fila de chamadas','Call queue')} <span>${list.length}</span></h2>
  ${list.map(incident => {
    const intake = incident.intake;
    const name = intake.priority ? word(s,caseFor(incident).title) : bilingual(s,'Relato de um morador','Resident report');
    return `<button class="desk-queue-item" data-action="dispatch-select" data-id="${e(incident.id)}" aria-pressed="${incident===selected}">
      <span>${e(incident.id)} · ${e(clockText(incident.spawnAt))}</span><b>${e(name)}</b>
      <small>${e(districtName(s,incident))} · ${word(s,phaseNames[intake.phase])}</small>
    </button>`;
  }).join('') || `<p>${bilingual(s,'Nenhuma chamada em fila. Avance até o próximo aviso ou revise a escala.','The queue is empty. Wait for the next alert or review the rota.')}</p>`}</aside>`;
}

function transcript(s, incident) {
  const profile = caseFor(incident);
  const intake = incident.intake;
  const district = districtName(s, incident);
  const reference = incident.nodeId?.toUpperCase() || district;
  const location = [
    `Estou em ${district}, no acesso do setor ${reference}.`,
    `I am in ${district}, at the access point for sector ${reference}.`
  ];
  return `<div class="desk-transcript" aria-label="${bilingual(s,'Transcrição','Transcript')}">
    <p class="desk-voice"><b>${e(profile.caller)}</b><span>${e(word(s,profile.opening))}</span></p>
    ${intake.questions.map(key=>`<p class="desk-question"><b>${bilingual(s,'Central','Dispatch')}</b><span>${e(word(s,questions[key]))}</span></p>
      <p class="desk-voice"><b>${e(profile.caller)}</b><span>${e(word(s,key==='location' ? location : profile[key]))}</span></p>`).join('')}
  </div>`;
}

function candidateOptions(s, incident) {
  const operators = availableOperators(s);
  const relief = !operators.length && hasPolicy(s,'relief') && !s.activeIncidents.some(i=>i.intake?.phase==='delegated' && i.intake.operator==='relief');
  if (!operators.length && !relief) return '';
  const id = e(incident.id);
  return `<div class="desk-delegate"><h3>${bilingual(s,'Delegar a entrevista','Delegate the interview')}</h3>
    ${operators.map(p=>button(staffPortrait(p) + e(p.name),'dispatch-delegate',`data-id="${id}" data-operator="${e(p.id)}"`,'secondary')).join('')}
    ${relief ? button(bilingual(s,'Pedir cobertura à central parceira','Request partner coverage'),'dispatch-delegate',`data-id="${id}" data-operator="relief"`,'secondary') : ''}
  </div>`;
}

function classification(s, incident) {
  const intake = incident.intake;
  const options = (choices, selected) => Object.entries(choices).map(([key, names]) =>
    `<option value="${key}" ${String(selected)===key?'selected':''}>${e(word(s,names))}</option>`).join('');
  return `<form class="desk-classify" data-dispatch-form data-id="${e(incident.id)}">
    <label>${bilingual(s,'Prioridade','Priority')}<select name="priority" required><option value="">${bilingual(s,'Selecione','Choose')}</option>${options(priorities,intake.priority)}</select></label>
    <label>${bilingual(s,'Serviço responsável','Responding agency')}<select name="agency" required><option value="">${bilingual(s,'Selecione','Choose')}</option>${options(agencies,intake.agency)}</select></label>
    <button class="button secondary" type="submit" ${s.career.status==='dismissed'?'disabled':''}>${bilingual(s,'Registrar triagem','Log triage')}</button>
  </form>`;
}

function workspace(s, incident) {
  if (!incident) return `<article class="desk-work"><div class="desk-ready">${icon('phone')}<h2>${bilingual(s,'Linha disponível','Line clear')}</h2>
    <p>${bilingual(s,'Quando uma chamada chegar, você poderá conversar com o morador ou passar o atendimento a alguém do plantão.','When a call comes in, speak to the resident yourself or pass the interview to the duty operator.')}</p>
    ${button(bilingual(s,'Aguardar próximo aviso','Wait for next alert'),'wait-next-event','','secondary')}</div></article>`;
  const intake = incident.intake;
  const id = e(incident.id);
  const profile = caseFor(incident);
  const interviewing = intake.phase === 'interview';
  const triaged = intake.phase === 'triaged';
  const title = intake.priority ? word(s,profile.title) : bilingual(s,'Chamada de serviço','Service call');
  const record = s.seasons.dossiers.find(item=>[item.firstId,item.returnId].includes(incident.id));
  const contact = record && seasons.find(season => season.id === record.id);
  const contactLabel = contact && intake.phase !== 'ringing' ? `<div class="season-contact desk-contact">${seasonPortrait(contact)}<b>${e(contact.contact)}</b></div>` : '';
  const dossierLink = record ? button(bilingual(s,'Ver dossiê do mandato','Open career dossier'),'navigate','data-screen="seasons"','text') : '';
  let actions = '';
  if (intake.phase === 'ringing') {
    actions = `${button(icon('phone')+bilingual(s,'Atender chamada','Answer call'),'dispatch-answer',`data-id="${id}"`)}${candidateOptions(s,incident)}`;
  } else if (interviewing || triaged) {
    actions = `${interviewing ? `<div class="desk-questions"><h3>${bilingual(s,'Perguntas ao morador','Questions for the caller')} <small>+2 min</small></h3>
      ${Object.entries(questions).map(([key, names]) => button(e(word(s,names)),'dispatch-question',
        `data-id="${id}" data-question="${key}" ${intake.questions.includes(key)?'disabled':''}`,'secondary')).join('')}</div>` : ''}
      ${classification(s,incident)}
      ${triaged ? `<div class="desk-action-row">
        ${intake.agency==='patrol' ? button(icon('fleet')+bilingual(s,'Selecionar viatura','Select a unit'),'open-incident',`data-id="${id}"`) :
          button(icon('arrow')+bilingual(s,'Transferir atendimento','Transfer call'),'dispatch-forward',`data-id="${id}"`)}
        ${badge(word(s,priorities[intake.priority]), intake.priority===1?'red':'blue')}
        ${intake.reroutes ? badge(bilingual(s,'Encaminhamento devolvido','Handoff returned'),'red') : ''}
      </div>` : candidateOptions(s,incident)}`;
  } else if (['delegated','forwarded'].includes(intake.phase)) {
    const operator = s.staff.find(p=>p.id===intake.operator);
    actions = `<p class="desk-pending">${intake.phase==='delegated'? e(operator?.name || bilingual(s,'Central parceira','Partner center')):e(word(s,agencies[intake.agency]))} · ${labelTime(s,intake.readyAt)}</p>
      ${button(bilingual(s,'Aguardar até a atualização','Wait for the update'),'dispatch-wait',`data-id="${id}"`,'secondary')}`;
  } else {
    actions = button(icon('map')+bilingual(s,'Acompanhar operação','Follow response'),'open-incident',`data-id="${id}"`);
  }
  return `<article class="desk-work"><header><span class="eyebrow">${id} · ${e(districtName(s,incident))}</span>
    <h2>${e(title)}</h2><span class="desk-status" role="status">${word(s,phaseNames[intake.phase])}</span>${dossierLink}${contactLabel}</header>
    ${intake.phase==='ringing' ? `<div class="desk-ring"><span>${icon('phone')}</span><p>${bilingual(s,'Linha de emergência municipal','Municipal emergency line')}</p></div>` : transcript(s,incident)}
    <div class="desk-actions">${actions}</div></article>`;
}

function rota(s) {
  const onDuty = s.staff.filter(isDispatcher);
  return `<section class="desk-section"><div class="desk-section-heading"><h2>${bilingual(s,'Escala da central','Dispatch rota')}</h2><small>${bilingual(s,'A 08–16h · B 16–00h · C 00–08h','A 08–16h · B 16–00h · C 00–08h')}</small></div>
    <div class="desk-rota">${onDuty.map(p=>{
      const busy = s.activeIncidents.some(i=>i.intake?.phase==='delegated' && i.intake.operator===p.id);
      const status = busy ? bilingual(s,'Atendendo','On a call') : p.status!=='available' ? bilingual(s,'Indisponível','Unavailable') :
        p.shift!==currentShift(s) ? bilingual(s,'Fora do plantão','Off duty') : p.fatigue>=80 ? bilingual(s,'Precisa descansar','Needs rest') : bilingual(s,'No plantão','On duty');
      return `<article><div class="desk-staffer">${staffPortrait(p)}<div><h3>${e(p.name)}</h3><small>${e(status)} · ${bilingual(s,'Turno','Shift')} ${e(p.shift)}</small></div></div>
        ${meter(bilingual(s,'Fadiga','Fatigue'),p.fatigue || 0,'gold')}
        <div class="desk-shifts" aria-label="${bilingual(s,'Designar turno','Assign shift')}">${['A','B','C'].map(shift=>button(shift,'dispatch-shift',`data-id="${e(p.id)}" data-shift="${shift}" ${p.shift===shift||busy?'disabled':''}`,'secondary')).join('')}</div>
      </article>`;
    }).join('')}</div>${button(bilingual(s,'Contratar ou treinar atendentes','Hire or train operators'),'navigate','data-screen="staff"','secondary')}</section>`;
}

function story(s) {
  const decisions = s.dispatch.decisions;
  const chapter = dispatchStory[decisions.length];
  return `<section class="desk-section desk-story"><div class="desk-section-heading"><h2>${bilingual(s,'Memória do plantão','The shift record')}</h2></div>
    ${decisions.length ? `<ul>${decisions.map(id=>`<li>${e(word(s,dispatchPolicies[id]))}</li>`).join('')}</ul>` : ''}
    ${chapter && s.day>=chapter.day ? `<h3>${e(word(s,chapter.title))}</h3><p>${e(word(s,chapter.body))}</p><div class="desk-policy-grid">
      ${chapter.choices.map(([id, price, detail])=>button(`<b>${e(word(s,dispatchPolicies[id]))}${price?' · '+e(amount(s,price)):''}</b><small>${e(word(s,detail))}</small>`,'dispatch-policy',
        `data-policy="${id}" ${price>s.finance.cash?'disabled':''}`,'choice')).join('')}</div>` :
      `<p>${chapter ? bilingual(s,'Próxima pauta no dia ','Next briefing on day ') + (chapter.day+1) : bilingual(s,'As políticas escolhidas continuam em vigor durante o mandato.','Your policies remain in force throughout the mandate.')}</p>`}
  </section>`;
}

function shiftLog(s) {
  const resolved = s.completedIncidents.filter(i=>i.intake?.phase==='closed').slice(0,6);
  return `<section class="desk-section"><div class="desk-section-heading"><h2>${bilingual(s,'Fechamento de turno','Shift report')}</h2></div>
    <ul class="desk-log">${s.dispatch.shifts.filter(record=>record.handled||record.missed).slice(0,4).map(record=>`<li><b>${bilingual(s,'Turno','Shift')} ${record.shift} · ${labelTime(s,record.at)}</b><span>${record.handled} ${bilingual(s,'concluídas','completed')} · ${record.missed} ${bilingual(s,'perdidas','missed')} · ${Math.round(record.rating/(record.handled+record.missed))}/100</span></li>`).join('')}</ul>
    <ul class="desk-log">${resolved.map(i=>`<li><b>${e(word(s,caseFor(i).title))}</b><span>${e(i.id)} · ${i.intake.score}/100${i.intake.reroutes ? ' · '+i.intake.reroutes+' '+bilingual(s,'devoluções','returns') : ''}</span></li>`).join('') || `<li>${bilingual(s,'As chamadas concluídas aparecem aqui.','Completed calls will appear here.')}</li>`}</ul>
  </section>`;
}

export function dispatchHTML(s, ui) {
  const list = openCalls(s);
  const selected = list.find(i=>i.id===ui.desk) || list[0];
  const locale = s.settings.dispatchLocale;
  return `<section class="desk ${selected?'desk-has-call':''}" lang="${locale}">
    <header class="desk-hero"><div><span class="eyebrow">${bilingual(s,'Plantão','Shift')} ${currentShift(s)} · ${e(clockText(s.minutes))}</span>
      <h1>${bilingual(s,'Central de atendimento','Emergency dispatch')}</h1>
      <p>${bilingual(s,'Escute o relato, confirme os dados e defina quem responde.','Listen to the caller, confirm the details and decide who responds.')}</p></div>
      <div class="desk-hero-actions">
        ${button(bilingual(s,'Passar turno','Next shift'),'dispatch-next-shift',`title="${e(labelTime(s,nextShiftAt(s)))}"`)}
        ${button(bilingual(s,'Mapa de operações','Operations map'),'navigate','data-screen="map"','secondary')}
        ${button(locale==='pt-BR'?'English':'Português','dispatch-language',`data-locale="${locale==='pt-BR'?'en-US':'pt-BR'}"`,'text')}
      </div>
    </header>
    <div class="desk-console">${workspace(s,selected)}${queue(s,list,selected)}</div>
    ${summary(s)}
    <div class="desk-administration">${rota(s)}${story(s)}${shiftLog(s)}</div>
  </section>`;
}

export function fleetUpgradesHTML(s) {
  return `<section class="workshop"><h2>Equipamentos de frota</h2><p>Durante a instalação, a viatura fica fora de serviço. O equipamento não substitui a revisão mecânica.</p>
    <div class="workshop-grid">${s.fleet.map(v=>`<article><h3>${e(v.name)}</h3>
      ${Object.entries(fleetUpgrades).map(([id,item])=>{
        const installed = v.upgrades?.includes(id);
        const fitting = v.pendingUpgrade===id;
        return `<div><b>${e(item.label)}</b><p>${e(item.detail)}</p>
          <small>${installed?'Instalado':fitting?'Instalação até '+labelTime(s,v.readyAt):e(formatCurrency(item.price))+' · +'+e(formatCurrency(item.upkeep))+'/mês · '+item.minutes+' min'}</small>
          ${installed||fitting?'':button('Instalar','fleet-upgrade',`data-id="${e(v.id)}" data-upgrade="${id}" ${v.status!=='available'||s.finance.cash<item.price?'disabled':''}`,'secondary')}
        </div>`;
      }).join('')}</article>`).join('')}</div></section>`;
}
