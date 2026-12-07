import { casesById } from './dispatch-cases.js';
import { clockText } from './dispatch.js';
import { formatCurrency } from './i18n.js';
import { icon } from './icons.js';
import { nextSeason, seasonDay, seasonEndings, seasons } from './seasons.js';
import { badge, button, e, sceneDetail } from './view-helpers.js';

const labels = {
  planned: ['Chamada agendada', 'Call scheduled'],
  live: ['Chamada na central', 'Call at dispatch'],
  'return-planned': ['Retorno agendado', 'Follow-up scheduled'],
  'return-live': ['Retorno na central', 'Follow-up at dispatch'],
  closed: ['Dossiê concluído', 'File closed']
};
const locale = state => state.settings.dispatchLocale;
const say = (state, portuguese, english) => locale(state) === 'en-US' ? english : portuguese;
const caption = (state, words) => say(state, ...words);
export const seasonPortrait = season => `<img class="dispatch-portrait" src="./assets/portraits/${season.avatar}.webp" alt="" width="56" height="56">`;
const waitAt = (s, when) => say(s, 'Dia ', 'Day ') + (Math.floor(when / 1440) + 1) + ' · ' + clockText(when);

function seasonChoice(s, season, choice) {
  const cost = formatCurrency(choice.cost, locale(s));
  const label = '<span><b>' + e(caption(s, choice.title)) + '</b><small>' +
    e(caption(s, choice.detail)) + ' · ' + e(cost) + '</small></span>';
  const attrs = `data-id="${season.id}" data-choice="${choice.id}" ${s.finance.cash < choice.cost ? 'disabled' : ''}`;
  return button(label + icon('arrow'), 'season-decision', attrs, 'choice');
}

function decisionsHTML(s, season) {
  if (seasonDay(s) < season.day) {
    return `<p class="season-unlock">${say(s, 'A próxima pauta fica disponível no dia ', 'The next briefing opens on day ')}${season.day+1}${say(s, ' do mandato.', ' of your term.')}</p>`;
  }
  return `<div class="season-options">${season.choices.map(choice => seasonChoice(s,season,choice)).join('')}</div>`;
}

function resultLabel(s, value) {
  return value === 'confirmed' ? say(s,'Atendimento confirmado','Response confirmed') : say(s,'Resposta insuficiente','Response incomplete');
}

function progressHTML(s, season, record) {
  const chosen = season.choices.find(choice => choice.id === record.choiceId);
  const firstTitle = caption(s, casesById[chosen.first].title);
  const returnCase = record.firstResult === 'confirmed' ? season.confirm : season.reopen;
  const openCallId = record.stage === 'return-live' ? record.returnId : record.stage === 'live' ? record.firstId : null;
  return `<div class="season-progress"><h3>${e(caption(s,chosen.title))}</h3>
    <ol>
      <li><strong>${e(firstTitle)}</strong><span>${e(record.firstResult ? resultLabel(s,record.firstResult) : caption(s,labels[record.stage]))}</span></li>
      <li><strong>${record.firstResult ? e(caption(s,casesById[returnCase].title)) : say(s,'Retorno ao bairro','District follow-up')}</strong>
        <span>${record.returnResult ? e(resultLabel(s,record.returnResult)) :
          record.firstResult ? e(caption(s,labels[record.stage])) : say(s,'Depende do primeiro atendimento','Depends on the first response')}</span></li>
    </ol>
    ${openCallId ? button(icon('phone')+say(s,'Abrir a chamada','Open the call'),'season-open-call',`data-id="${e(openCallId)}"`) : ''}
    ${Number.isFinite(record.nextAt) ? `<small>${say(s,'Previsto para ','Expected on ')}${e(waitAt(s,record.nextAt))}</small>
      ${button(say(s,'Aguardar próximo aviso','Wait for the next alert'),'wait-next-event','','secondary')}` : ''}
  </div>`;
}

export function seasonsShortcut(s) {
  if (s.career.status === 'dismissed') return '';
  const pending = s.seasons.dossiers.at(-1);
  const available = nextSeason(s);
  const waiting = ['live','return-live'].includes(pending?.stage);
  if (!waiting && (!available || seasonDay(s) < available.day)) return '';
  const current = waiting ? seasons.find(season => season.id === pending.id) : available;
  return `<section class="season-shortcut" lang="${locale(s)}"><div><span class="eyebrow">${waiting ? say(s,'Dossiê em atendimento','Active dossier') : say(s,'Pauta de temporada','Season briefing')}</span><b>${e(caption(s,current.title))}</b></div>
    ${button(say(s,'Abrir temporadas','Open seasons'),'navigate','data-screen="seasons"','secondary')}</section>`;
}

export function seasonsHTML(s) {
  const latest = s.seasons.dossiers.at(-1);
  const upcoming = nextSeason(s);
  const selected = latest?.stage !== 'closed' && latest ? seasons.find(item => item.id===latest.id) : upcoming;
  const ending = s.seasons.ending;
  const elapsed = seasonDay(s);
  const record = selected && s.seasons.dossiers.find(item => item.id === selected.id);
  const district = selected && s.city.districts.find(item=>item.id===selected.district)?.name;
  return `<section class="season-view" lang="${locale(s)}">
    <header class="season-hero"><div><span class="eyebrow">${say(s,'Dia ','Day ')}${elapsed+1} ${say(s,'do mandato','of your term')}</span><h1>${say(s,'Temporadas da carreira','Career seasons')}</h1>
      <p>${say(s,'Decisões que voltam ao seu plantão.','Decisions that come back to your desk.')}</p></div>
      ${button(locale(s)==='pt-BR'?'English':'Português','dispatch-language',`data-locale="${locale(s)==='pt-BR'?'en-US':'pt-BR'}"`,'text')}
    </header>
    ${ending ? `<section class="season-ending">
      ${badge(say(s,'Audiência encerrada','Hearing concluded'),'green')}<h2>${e(caption(s,seasonEndings[ending.id].title))}</h2>
      <p>${e(caption(s,seasonEndings[ending.id].detail))}</p>
      <dl><div><dt>${say(s,'Retornos confirmados','Successful follow-ups')}</dt><dd>${ending.successfulReturns}/4</dd></div>
      <div><dt>${say(s,'Confiança na audiência','Trust at the hearing')}</dt><dd>${ending.trust}/100</dd></div>
      <div><dt>${say(s,'Integridade na audiência','Integrity at the hearing')}</dt><dd>${ending.integrity}/100</dd></div></dl>
      ${button(say(s,'Continuar na central de atendimento','Continue at dispatch'),'navigate','data-screen="dispatch"')}
    </section>` : ''}
    ${selected ? `<article class="season-main">
      <div class="season-story"><div>
        <div class="season-contact">${seasonPortrait(selected)}<div><span class="eyebrow">${e(district)}</span><b>${e(selected.contact)}</b></div></div>
        <h2>${e(caption(s,selected.title))}</h2>
        <p>${e(caption(s,selected.description))}</p></div>
        ${sceneDetail(selected.scene, '0 80 1672 730', say(s,'Cena do departamento','Department scene'),'season-art')}
      </div>
      ${record ? progressHTML(s, selected, record) : decisionsHTML(s,selected)}
    </article>` : ''}
    <section class="season-history"><h2>${say(s,'Histórico do mandato','Term record')}</h2>
      <ol>${seasons.map((season,index) => {
        const item = s.seasons.dossiers[index];
        const summary = item ? caption(s,labels[item.stage]) : say(s,'Dia ','Day ') + (season.day+1);
        const result = item?.returnResult ? '<small>' + e(resultLabel(s,item.returnResult)) + '</small>' : '';
        return `<li${season===selected?' aria-current="step"':''}><span>${e(summary)}</span><strong>${e(caption(s,season.title))}</strong>${result}</li>`;
      }).join('')}</ol>
    </section>
  </section>`;
}
