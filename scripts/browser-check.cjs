const { chromium } = require('playwright');
const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.resolve(process.env.QA_ARTIFACT_DIR || path.join(ROOT, 'qa-artifacts'));
const BASE = 'https://comissario.test/COMISSARIO-CIDADE-EM-COLAPSO/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' };
const VIEWPORTS = [{ width: 1440, height: 1000 }, { width: 390, height: 844 }, { width: 360, height: 640 }];
const report = { version: '1.3.0', startedAt: new Date().toISOString(), environment: 'Chromium / desktop and mobile emulation; local files served through Playwright routes under GitHub Pages base path', serviceWorkerTested: false, devices: [], seasons: { result: 'NOT_RUN' }, portable: { result: 'NOT_REQUESTED' } };

async function serve(context) {
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (!url.href.startsWith(BASE)) return route.abort();
    let relative = decodeURIComponent(url.pathname.slice(new URL(BASE).pathname.length));
    if (!relative || relative.endsWith('/')) relative += 'index.html';
    const local = path.resolve(ROOT, relative);
    if (!local.startsWith(ROOT + path.sep)) return route.abort();
    try {
      await route.fulfill({ status: 200, contentType: TYPES[path.extname(local)] || 'application/octet-stream', body: await fs.readFile(local) });
    } catch {
      await route.fulfill({ status: 404, body: 'Not found: ' + relative });
    }
  });
}

async function saved(page, slot = 0) {
  return page.evaluate(async slotNumber => {
    const persistence = await import('./src/persistence.js');
    return persistence.loadGame(slotNumber);
  }, slot);
}

async function awaitSave(page, predicate, slot = 0) {
  let latest;
  for (let attempt = 0; attempt < 100; attempt++) {
    latest = await saved(page, slot);
    if (latest && predicate(latest)) return latest;
    await page.waitForTimeout(100);
  }
  assert.fail('O save não atingiu o estado esperado no arquivo ' + slot + ': ' + JSON.stringify(latest?.stats));
}

const gameTime = state => state.day * 1440 + state.minutes;
async function answerRingingCall(page) {
  const before = await saved(page);
  const call = before?.incomingCalls?.find(item => item.status === 'ringing');
  if (!call) return false;
  const dialog = page.locator('.incoming-call-dialog');
  if (!await dialog.count()) await page.locator('[data-action="answer-incoming"][data-id="' + call.id + '"]').first().click();
  await dialog.waitFor();
  await dialog.locator('[data-action="respond-incoming"]').first().click();
  await awaitSave(page, state => state.incomingCalls.some(item => item.id === call.id && item.status === 'answered'));
  const result=page.locator('.call-dialog [data-action="close-modal"]');
  if(await result.count())await result.first().click();
  return true;
}

async function advanceOnMapUntil(page, predicate, maximum = 48) {
  for (let count = 0; count < maximum; count++) {
    let state = await saved(page);
    if (predicate(state)) return state;
    await answerRingingCall(page);
    state = await saved(page);
    const before = gameTime(state);
    await page.locator('.header-actions [data-action="advance-time"]').click();
    await awaitSave(page, next => gameTime(next) > before);
  }
  assert.fail('A progressão cronológica não alcançou a condição esperada.');
}

async function noOverflow(page, label, device) {
  const dimensions = await page.evaluate(() => ({
    width: innerWidth, documentWidth: document.documentElement.scrollWidth, height: innerHeight,
    bodyHeight: document.body.scrollHeight
  }));
  device.layout.push({ label, ...dimensions });
  assert.ok(dimensions.documentWidth <= dimensions.width + 1, label + ': overflow horizontal global');
}

async function testViewport(browser, viewport) {
  const device = { viewport, result: 'RUNNING', steps: [], layout: [], errors: [] };
  report.devices.push(device);
  const context = await browser.newContext({
    viewport, deviceScaleFactor: 1, isMobile: viewport.width < 600,
    hasTouch: viewport.width < 600, locale: 'pt-BR', timezoneId: 'UTC',
    serviceWorkers: 'block', acceptDownloads: true
  });
  await serve(context);
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror', error => device.errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400 && response.url().startsWith(BASE)) device.errors.push('HTTP ' + response.status() + ' ' + response.url());
  });
  const nav = async screen => {
    await page.locator('.nav-item[data-screen="' + screen + '"]').click();
    await page.locator('.nav-item[data-screen="' + screen + '"][aria-current="page"]').waitFor();
  };
  const screenshot = async name => page.screenshot({ path: path.join(OUT, viewport.width + '-' + name + '.png'), fullPage: true });
  try {
    await page.goto(BASE);
    await page.locator('[data-action="new-game"]').waitFor();
    assert.equal(await page.locator('[data-action="continue"]').isDisabled(), true);
    await noOverflow(page, 'title', device);
    await screenshot('title');
    // Click scrolls naturally; no forced click may conceal clipped or obscured controls.
    await page.locator('[data-action="new-game"]').click();
    await page.locator('.opening-choices').waitFor();
    await page.locator('.opening-choices button').last().scrollIntoViewIfNeeded();
    const lastChoice = await page.locator('.opening-choices button').last().boundingBox();
    assert.ok(lastChoice && lastChoice.y >= 0 && lastChoice.y + lastChoice.height <= viewport.height + 1, 'Última escolha deve ser alcançável por rolagem');
    await noOverflow(page, 'intro', device);
    await screenshot('intro');
    await page.locator('[data-choice="audit"]').click();
    await page.locator('.office-scene').waitFor();
    const opening = await awaitSave(page, state => state.storyStage === 'office');
    assert.equal(opening.activeIncidents.length, 0, 'A posse não pode gerar ocorrências simultâneas');
    assert.equal(opening.incomingCalls.filter(call => call.status === 'ringing').length, 0, 'A chamada deve aguardar o horário previsto');
    assert.equal(opening.activeCrisis, null, 'Crises não podem começar junto com a posse');
    assert.equal(opening.career.status, 'active');
    assert.ok(opening.director.nextCallAt > gameTime(opening));
    assert.ok(opening.director.nextIncidentAt > opening.director.nextCallAt);
    await page.locator('[data-action="set-speed"][data-speed="0"]').click();
    const pausedClock = await page.locator('.world-clock b').textContent();
    await page.waitForTimeout(2200);
    assert.equal(await page.locator('.world-clock b').textContent(), pausedClock, 'Pausa deve preservar o relógio enquanto a tela permanece aberta');
    await noOverflow(page, 'office', device);
    await screenshot('office');
    device.steps.push('Título, rolagem da introdução, posse tranquila e agenda futura persistida');

    await nav('dispatch');
    await page.locator('.desk-hero h1').waitFor();
    await noOverflow(page, 'dispatch-empty', device);
    await page.locator('[data-action="dispatch-language"]').click();
    assert.equal(await page.locator('.desk-hero h1').textContent(), 'Emergency dispatch');
    await page.locator('[data-action="dispatch-language"]').click();

    await nav('campaign');
    await page.locator('.career-panel').waitFor();
    await page.locator('[data-action="wait-next-event"]').first().click();
    const firstCallState = await awaitSave(page, state => state.incomingCalls.some(call => call.status === 'ringing'));
    const firstCall = firstCallState.incomingCalls.find(call => call.status === 'ringing');
    assert.ok(gameTime(firstCallState) > gameTime(opening), 'O relógio deve avançar antes da chamada');
    assert.equal(firstCallState.activeIncidents.length, 0, 'Chamada de orientação e ocorrência não devem chegar em bloco');
    assert.equal(firstCallState.speed, 0, 'Uma novidade importante deve pausar o avanço');
    await answerRingingCall(page);
    await noOverflow(page, 'career', device);
    await screenshot('career');
    device.steps.push('Espera interrompida pela primeira ligação e resposta persistente');

    await nav('phone');
    for (let index = 1; index <= 12; index++) {
      const id = 'P' + String(index).padStart(2, '0');
      await page.locator('.contact-row[data-id="' + id + '"]').click();
      await page.locator('.contact-hero [data-person="' + id + '"] svg image').waitFor();
      assert.ok(await page.locator('.topic-card').count() > 0, 'Contato sem pauta: ' + id);
    }
    await page.locator('.contact-row[data-id="P04"]').click();
    await page.locator('[data-person="P04"][data-topic="agenda"]').click();
    await page.locator('.call-dialog').waitFor();
    assert.equal(await page.evaluate(() => !!document.activeElement.closest('[role="dialog"]')), true, 'Foco inicial no diálogo');
    for (let index = 0; index < 5; index++) {
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => !!document.activeElement.closest('[role="dialog"]')), true, 'Foco deve permanecer no diálogo');
    }
    await screenshot('phone');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('[role="dialog"]').count(), 0);
    await page.locator('.contact-hero [data-person="P04"]').waitFor();
    await noOverflow(page, 'phone', device);
    device.steps.push('Doze personagens, pauta real, foco do modal e Escape');

    await nav('fleet');
    const fleetBefore = await page.locator('.fleet-table > article').count();
    await page.locator('[data-action="purchase"][data-type="sedan"]').click();
    assert.equal(await page.locator('.fleet-table > article').count(), fleetBefore + 1);
    await awaitSave(page, state => state.stats.purchases === 1);
    await nav('staff');
    const staffBefore = await page.locator('.staff-roster > article').count();
    await page.locator('[data-action="hire"]').first().click();
    assert.equal(await page.locator('.staff-roster > article').count(), staffBefore + 1);
    await awaitSave(page, state => state.stats.hires === 1);
    device.steps.push('Compra e contratação alteram inventários e saves');

    await nav('map');
    const firstIncidentState = await advanceOnMapUntil(page, state => state.activeIncidents.length > 0);
    assert.equal(firstIncidentState.activeIncidents.length, 1, 'A primeira ocorrência deve chegar sozinha');
    assert.ok(firstIncidentState.activeIncidents[0].spawnAt > firstCall.arrivedAt, 'Eventos precisam ter horários separados');
    assert.equal(firstIncidentState.activeCrisis, null);

    await nav('dispatch');
    const answerButton = page.locator('[data-action="dispatch-answer"]');
    if (viewport.width <= 390) {
      const box = await answerButton.boundingBox();
      assert.ok(box && box.y + box.height <= viewport.height - 88, 'Atender deve estar visível antes da rolagem no celular');
    }
    await answerButton.click();
    await page.locator('[data-action="dispatch-question"][data-question="location"]').click();
    await page.locator('[data-action="dispatch-question"][data-question="safety"]').click();
    await page.locator('[data-action="dispatch-question"][data-question="access"]').click();
    const interview = await awaitSave(page, state => state.activeIncidents[0]?.intake.questions.length === 3);
    assert.equal(gameTime(interview), gameTime(firstIncidentState)+6);
    await page.reload();
    await page.locator('[data-action="continue"]').click();
    await page.locator('.desk-transcript .desk-voice').nth(3).waitFor();
    assert.equal(await page.locator('.desk-transcript .desk-voice').count(), 4);
    await page.locator('.desk-classify select[name="priority"]').selectOption('2');
    await page.locator('.desk-classify select[name="agency"]').selectOption('patrol');
    await page.locator('.desk-classify button[type="submit"]').click();
    await awaitSave(page, state => state.activeIncidents[0]?.intake.phase === 'triaged');
    await noOverflow(page, 'dispatch-triage', device);
    await screenshot('dispatch-triage');
    device.steps.push('Central PT/EN, entrevista com custo de tempo, retomada em meio à chamada e classificação');
    await nav('map');
    const panButton = page.locator('[data-map-action="pan"]');
    if (await panButton.count()) {
      await panButton.click();
      assert.equal(await panButton.getAttribute('aria-pressed'), 'true');
      await panButton.click();
      assert.equal(await panButton.getAttribute('aria-pressed'), 'false');
    }
    await page.locator('[data-map-action="zoom-in"]').click();
    assert.equal(await page.locator('#zoom-level').textContent(), '120%');
    await page.locator('[data-map-action="reset"]').click();
    await page.locator('.incident-row').first().click();
    await page.locator('[data-action="dispatch"]').first().click();
    for (let step = 0; step < 30 && await page.locator('.incident-dialog [data-action="advance-time"]').count(); step++) {
      await page.locator('.incident-dialog [data-action="advance-time"]').click();
    }
    assert.ok(await page.locator('[data-action="resolve-incident"]').count() > 0, 'Unidade deve chegar ao local');
    await page.locator('[data-action="resolve-incident"]').first().click();
    await awaitSave(page, state => state.stats.incidentsResolved === 1);
    assert.equal(await page.locator('.incident-dialog').count(), 0);
    await screenshot('map');
    await noOverflow(page, 'map', device);
    device.steps.push('Mapa, zoom, alternância de toque, despacho, ETA e resolução');

    await nav('precinct');
    await page.locator('[data-action="select-room"][data-room="garage"]').click();
    await page.locator('[data-action="place-room"][data-x="8"][data-y="4"]').click();
    await awaitSave(page, state => state.stats.rooms === 1);
    await nav('case');
    await page.locator('[data-action="case-task"][data-id="cameras"]').click();
    await nav('map');
    await advanceOnMapUntil(page, state => state.caseFile.actions.includes('cameras') && state.garageCapacity > 4);
    device.steps.push('Construção e diligência concluem após tempo de jogo');

    await nav('settings');
    await page.locator('[data-setting="highContrast"]').check();
    await page.locator('[data-setting="reducedMotion"]').check();
    await page.locator('[data-setting="sound"]').uncheck();
    assert.equal(await page.locator('html').getAttribute('class').then(value => value.includes('high-contrast') && value.includes('reduced-motion')), true);
    await noOverflow(page, 'settings', device);
    await nav('gallery');
    assert.equal(await page.locator('.art-card').count(), 10);
    await page.locator('[data-action="view-art"][data-id="C10"]').click();
    await page.locator('.art-lightbox').waitFor();
    await page.locator('.art-lightbox img').evaluate(image => image.decode());
    await screenshot('gallery');
    await page.keyboard.press('Escape');
    await page.locator('.gallery-grid').waitFor();
    device.steps.push('Preferências acessíveis no celular e dez artes da Bíblia');

    await nav('saves');
    assert.equal(await page.locator('[data-action="load-slot"][data-slot="0"]').isDisabled(), false);
    await page.locator('[data-action="save-slot"][data-slot="2"]').click();
    const manual = await awaitSave(page, state => state.stats.purchases === 1 && state.stats.hires === 1, 2);
    const downloadPromise = page.waitForEvent('download');
    await page.locator('[data-action="export-save"]').click();
    const download = await downloadPromise;
    const backupPath = path.join(OUT, viewport.width + '-save.json');
    await download.saveAs(backupPath);
    const exported = JSON.parse(await fs.readFile(backupPath, 'utf8'));
    assert.ok(exported.checksum && exported.payload, 'Backup precisa de envelope com checksum');
    await page.locator('#import-save').setInputFiles(backupPath);
    await page.getByRole('dialog', { name: 'Importar campanha' }).waitFor();
    await page.locator('[data-action="confirm-import"][data-slot="3"]').click();
    await awaitSave(page, state => state.stats.purchases === manual.stats.purchases, 3);
    await nav('saves');
    await page.locator('[data-action="load-slot"][data-slot="2"]').click();
    await page.locator('.office-scene').waitFor();
    await page.reload();
    await page.locator('[data-action="continue"]:not(:disabled)').waitFor();
    await page.locator('[data-action="new-game"]').click();
    await page.getByRole('dialog', { name: 'Iniciar outra gestão?' }).waitFor();
    await page.locator('[data-action="close-modal"]').click();
    await page.locator('.title-screen').waitFor();
    await page.locator('[data-action="continue"]').click();
    await page.locator('.office-scene').waitFor();
    await page.locator('[data-action="quick-save"]').click();
    const restored = await awaitSave(page, state => state.stats.purchases === 1 && state.stats.hires === 1 && state.stats.incidentsResolved === 1, 1);
    assert.equal(restored.fleet.length, manual.fleet.length);
    assert.equal(restored.staff.length, manual.staff.length);
    assert.equal(restored.buildings.length, manual.buildings.length);
    assert.deepEqual(restored.caseFile.actions, manual.caseFile.actions);
    assert.equal(restored.settings.highContrast, true);
    assert.equal((await saved(page, 2)).lastSavedAt, manual.lastSavedAt, 'Autosave não pode substituir arquivo manual 2');
    await noOverflow(page, 'restored', device);
    device.steps.push('Arquivo manual, autosave separado, export/import, confirmação e retomada');

    // Import a real legacy-shaped save through the UI: the new director must not
    // reroll incident RNG or inject a burst on resuming an older career.
    const legacy = structuredClone(manual);
    legacy.schemaVersion = 3; legacy.version = '1.0.0';
    for (const key of ['career', 'director', 'incomingCalls', 'activeCrisis', 'crisisHistory']) delete legacy[key];
    const legacyPath = path.join(OUT, viewport.width + '-legacy-v3.json');
    await fs.writeFile(legacyPath, JSON.stringify(legacy));
    await nav('saves');
    await page.locator('#import-save').setInputFiles(legacyPath);
    await page.locator('[data-action="confirm-import"][data-slot="3"]').click();
    const migrated = await awaitSave(page, state => state.schemaVersion === 6, 3);
    assert.equal(migrated.rngState, manual.rngState);
    assert.equal(migrated.activeIncidents.length, manual.activeIncidents.length);
    assert.ok(migrated.director.nextIncidentAt > gameTime(migrated));
    assert.ok(migrated.director.nextCallAt > gameTime(migrated));
    assert.deepEqual(migrated.fleet, manual.fleet);
    device.steps.push('Importação v3 preserva frota, RNG e espaça novos eventos');

    // Construct a deliberately poor long-running administration through the same
    // simulation API, then verify the career's terminal UI and saved reasons.
    const reviewReady = await page.evaluate(async () => {
      const { loadGame, saveGame } = await import('./src/persistence.js');
      const { advanceWorld } = await import('./src/sim.js');
      let state = await loadGame(3);
      for (const key of ['trust', 'integrity', 'security', 'health', 'morale']) state.city[key] = 10;
      state.contacts.P07.trust = 10; state.operationsReadiness = 10;
      state.finance.arrears = 1000000;
      state = advanceWorld(state, 60 * 1440);
      state.day = Math.floor((state.career.nextReviewAt - 1) / 1440);
      state.minutes = (state.career.nextReviewAt - 1) % 1440;
      state.activeIncidents = []; state.incomingCalls = []; state.activeCrisis = null;
      state.career.plans = [];
      for (const key of ['nextCallAt', 'nextIncidentAt', 'nextCrisisAt']) state.director[key] = state.career.nextReviewAt + 1440;
      state.speed = 0;
      await saveGame(state, 3, 'test-career-review');
      return { status: state.career.status, reviews: state.career.reviews.length };
    });
    assert.equal(reviewReady.status, 'probation');
    assert.equal(reviewReady.reviews, 2);
    await nav('saves');
    await page.locator('[data-action="load-slot"][data-slot="3"]').click();
    await nav('campaign');
    await page.locator('[data-action="advance-time"][data-minutes="15"]').click();
    const dismissed = await awaitSave(page, state => state.career.status === 'dismissed');
    assert.ok(dismissed.career.dismissal.reasons.length);
    const safety = await awaitSave(page, state => state.career.status === 'probation', 4);
    assert.equal(safety.career.reviews.length, 2, 'Recuperação preserva estado anterior à avaliação terminal');
    assert.equal((await saved(page, 3)).career.status, 'probation', 'Arquivo manual não pode ser substituído pela demissão');
    await page.locator('.dismissal-panel').waitFor();
    await noOverflow(page, 'dismissal', device);
    await screenshot('dismissal');
    await nav('saves');
    await page.locator('.career-safety [data-action="load-slot"][data-slot="4"]').click();
    await awaitSave(page, state => state.career.status === 'probation');
    device.steps.push('Demissão pela interface, recuperação pré-avaliação e preservação dos arquivos manuais');

    assert.deepEqual(device.errors, [], 'Erros no navegador');
    device.result = 'PASS';
  } catch (error) {
    device.result = 'FAIL';
    device.failure = { message: error.message, stack: error.stack };
    await screenshot('FAIL').catch(() => {});
    console.error(viewport.width + 'px FAIL: ' + error.message);
  } finally {
    await context.close();
    await fs.writeFile(path.join(OUT, 'browser-report.json'), JSON.stringify(report, null, 2));
  }
}

async function testSeasons(browser) {
  const result = report.seasons = { result:'RUNNING', errors:[], layout:[], steps:[], viewport:{width:360,height:640} };
  const context = await browser.newContext({ viewport:result.viewport, isMobile:true, hasTouch:true, serviceWorkers:'block' });
  await serve(context);
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror',error=>result.errors.push(error.message));
  const tap = selector => page.locator(selector).tap();
  const current = state => state?.seasons?.dossiers.at(-1);
  const pressSeason = () => tap('.nav-item[data-screen="seasons"]');
  try {
    await page.goto(BASE);
    await tap('[data-action="new-game"]');
    await tap('[data-choice="audit"]');
    await pressSeason();
    await noOverflow(page,'season-choice',result);
    await page.locator('.season-contact img').evaluate(async img => img.decode());
    assert.equal(await page.locator('.season-contact img').evaluate(img => img.naturalWidth),360);
    await page.screenshot({path:path.join(OUT,'360-season-choice.png'),fullPage:true});
    await tap('.season-view [data-action="dispatch-language"]');
    assert.equal(await page.locator('.season-hero h1').textContent(),'Career seasons');
    await tap('.season-view [data-action="dispatch-language"]');
    await tap('[data-action="season-decision"][data-choice="hospital-care"]');
    let state = await awaitSave(page,s=>current(s)?.stage==='planned');
    result.steps.push('Decisão PT/EN por toque, custo e dossiê salvo');
    for (let i=0; i<6 && current(state).stage !== 'live'; i++) {
      await answerRingingCall(page);
      const before = gameTime(state);
      await tap('.season-progress [data-action="wait-next-event"]');
      state = await awaitSave(page,s=>gameTime(s)>before);
    }
    assert.equal(current(state).stage,'live');
    assert.equal(state.activeIncidents.find(item=>item.id===current(state).firstId).intake.caseId,'rampa-care');
    await tap('[data-action="season-open-call"]');
    await tap('[data-action="dispatch-answer"]');
    for (const question of ['location','safety','access']) await tap('[data-action="dispatch-question"][data-question="'+question+'"]');
    assert.match(await page.locator('.desk-transcript').textContent(),/Elena Morris/);
    await page.locator('.desk-classify select[name="priority"]').selectOption('1');
    await page.locator('.desk-classify select[name="agency"]').selectOption('medical');
    await tap('.desk-classify button[type="submit"]');
    await tap('[data-action="dispatch-forward"]');
    await tap('[data-action="dispatch-wait"]');
    state = await awaitSave(page,s=>current(s)?.stage==='return-planned');
    assert.equal(current(state).firstResult,'confirmed');
    result.steps.push('Dossiê chega à central, entrevista completa e confirmação agendada');
    await pressSeason();
    await tap('.top-hud [data-action="quick-save"]');
    await awaitSave(page,s=>s.screen==='seasons'&&current(s)?.stage==='return-planned',1);
    await page.reload();
    await tap('[data-action="continue"]');
    await page.locator('.season-progress').waitFor();
    assert.match(await page.locator('.season-progress').textContent(),/Retorno agendado/);
    await noOverflow(page,'season-follow-up-scheduled',result);
    result.steps.push('Retomada do save preserva escolha e prazo de retorno');
    // Advance the exact scheduled interval without unrelated seeded calls.
    await page.evaluate(async () => {
      const { saveGame, loadGame } = await import('./src/persistence.js');
      const { advanceWorld, worldTime } = await import('./src/sim.js');
      const state = await loadGame(0);
      const nextAt = state.seasons.dossiers.at(-1).nextAt;
      for (const key of ['nextIncidentAt','nextCallAt','nextCrisisAt']) state.director[key] = nextAt + 1440;
      const advanced = advanceWorld(state,nextAt-worldTime(state));
      await saveGame(advanced,2,'test-season-calendar');
    });
    await tap('.nav-item[data-screen="saves"]');
    await tap('[data-action="load-slot"][data-slot="2"]');
    await tap('[data-action="season-open-call"]');
    await tap('[data-action="dispatch-answer"]');
    assert.match(await page.locator('.desk-transcript').textContent(),/Elena Morris/);
    assert.match(await page.locator('.desk-transcript').textContent(),/primeiro chamado foi atendido/);
    await noOverflow(page,'season-follow-up-call',result);
    assert.deepEqual(result.errors,[]);
    result.steps.push('Retorno chega no horário com a mesma pessoa e relato diferente');
    result.result = 'PASS';
  } catch (error) {
    result.result = 'FAIL';
    result.failure = {message:error.message,stack:error.stack};
    console.error('Seasons FAIL: '+error.message);
    await page.screenshot({path:path.join(OUT,'seasons-FAIL.png'),fullPage:true}).catch(()=>{});
  } finally {
    await context.close();
    await fs.writeFile(path.join(OUT,'browser-report.json'),JSON.stringify(report,null,2));
  }
}

async function testPortable(browser) {
  if (!process.env.BROWSER_PORTABLE_FILE) return;
  report.portable = { result: 'RUNNING', errors: [], networkRequests: [] };
  const routed = process.env.BROWSER_PORTABLE_ROUTED === '1';
  const portablePath = path.resolve(process.env.BROWSER_PORTABLE_FILE);
  const entry = routed ? 'https://comissario.test/JOGAR.html' : pathToFileURL(portablePath).href;
  report.portable.mode = routed ? 'HTML integral servido ao navegador sem rede externa' : 'file:// com rede desativada';
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, offline: !routed, serviceWorkers: 'block' });
  if (routed) await context.route('**/*', route => route.request().url() === entry ?
    route.fulfill({ contentType: 'text/html', path: portablePath }) : route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror', error => report.portable.errors.push(error.message));
  page.on('request', request => { if (/^https?:/.test(request.url()) && request.url() !== entry) report.portable.networkRequests.push(request.url()); });
  try {
    await page.goto(entry);
    await page.locator('[data-action="new-game"]').waitFor();
    await page.screenshot({ path: path.join(OUT, 'portable-title.png'), fullPage: true });
    await page.locator('[data-action="new-game"]').click();
    await page.locator('[data-choice="audit"]').click();
    await page.locator('.office-scene').waitFor();
    await page.locator('.nav-item[data-screen="phone"]').click();
    assert.equal(await page.locator('.contact-row').count(), 12);
    await page.locator('.contact-row[data-id="P04"]').click();
    await page.locator('[data-person="P04"][data-topic="agenda"]').click();
    await page.locator('.call-dialog').waitFor();
    await page.screenshot({ path: path.join(OUT, 'portable-phone.png'), fullPage: true });
    await page.keyboard.press('Escape');
    await page.locator('.nav-item[data-screen="dispatch"]').click();
    await page.locator('.desk-hero h1').waitFor();
    await page.locator('.desk-staffer img').first().waitFor();
    assert.ok(await page.locator('.desk-staffer img').first().evaluate(img=>img.complete && img.naturalWidth===360));
    await page.locator('[data-action="dispatch-language"]').click();
    assert.equal(await page.locator('.desk-hero h1').textContent(), 'Emergency dispatch');
    await page.locator('.desk-ready [data-action="wait-next-event"]').click();
    const institutional = page.locator('.incoming-alert [data-action="answer-incoming"]');
    await institutional.click();
    await page.locator('.incoming-call-dialog [data-action="respond-incoming"]').first().click();
    await page.locator('.call-dialog .modal-close').click();
    await page.locator('.desk-ready [data-action="wait-next-event"]').click();
    await page.locator('[data-action="dispatch-answer"]').click();
    await page.locator('[data-action="dispatch-question"][data-question="safety"]').click();
    assert.equal(await page.locator('.desk-transcript .desk-voice').count(), 2);
    await page.screenshot({ path: path.join(OUT, 'portable-dispatch.png'), fullPage: true });
    await page.locator('.nav-item[data-screen="seasons"]').click();
    await page.locator('.season-hero h1').waitFor();
    assert.equal(await page.locator('.season-hero h1').textContent(),'Career seasons');
    assert.deepEqual(report.portable.errors, []);
    assert.deepEqual(report.portable.networkRequests, [], 'HTML portátil não pode depender de rede');
    report.portable.result = 'PASS';
  } catch (error) {
    report.portable.result = 'FAIL';
    report.portable.failure = { message: error.message, stack: error.stack };
    await page.screenshot({ path: path.join(OUT, 'portable-FAIL.png'), fullPage: true }).catch(() => {});
    console.error('Portable FAIL: ' + error.message);
  } finally { await context.close(); }
}

(async () => {
  await fs.mkdir(OUT, { recursive: true });
  let browser;
  try {
    browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
    for (const viewport of VIEWPORTS) await testViewport(browser, viewport);
    await testSeasons(browser);
    await testPortable(browser);
  } catch (error) {
    report.infrastructureFailure = { message: error.message, stack: error.stack };
    console.error(error);
  } finally {
    if (browser) await browser.close();
    report.finishedAt = new Date().toISOString();
    report.result = !report.infrastructureFailure && report.devices.length === VIEWPORTS.length && report.devices.every(device => device.result === 'PASS') && report.seasons.result === 'PASS' && (!process.env.BROWSER_PORTABLE_FILE || report.portable.result === 'PASS') ? 'PASS' : 'FAIL';
    await fs.writeFile(path.join(OUT, 'browser-report.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
    if (report.result !== 'PASS') process.exitCode = 1;
  }
})();
