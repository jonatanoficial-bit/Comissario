import { expandedLocalCases, linkedCases } from './season-cases.js';

// Fictional calls. The opening line is deliberately incomplete. Access and
// safety answers belong to the caller, while location comes from the world.
export const questions = {
  location: ['Onde você está? Confirme a entrada.', 'Where are you? Please confirm the entrance.'],
  safety: ['Alguém precisa de ajuda imediata?', 'Does anyone need immediate help?'],
  access: ['Onde a equipe pode encontrar você?', 'Where can responders meet you?']
};

export const agencies = {
  patrol: ['Patrulha municipal', 'Municipal patrol'],
  medical: ['Saúde e resgate', 'Medical and rescue'],
  city: ['Serviços da cidade', 'City services']
};

export const priorities = {
  1: ['P1 · Imediata', 'P1 · Immediate'],
  2: ['P2 · Urgente', 'P2 · Urgent'],
  3: ['P3 · Programável', 'P3 · Routine']
};

const cases = {
  traffic: [
    ['bridge', 'Darius Cole', 'Colisão no acesso da ponte', 'Crash at the bridge approach',
      'Ouvi um impacto. Está tudo parado e tem gente buzinando.', 'I heard a crash. Traffic has stopped and people are honking.',
      'Uma motorista está acordada, mas diz que não consegue sair do carro.', 'One driver is conscious but says she cannot get out of the car.',
      'Estou a pé na calçada. Há acesso pelo corredor de serviço.', 'I am on the sidewalk. There is access via the service lane.', 1, 'medical'],
    ['signals', 'Lena Price', 'Semáforos fora de serviço', 'Traffic signals out',
      'O trânsito travou na esquina. Achei que tinha ocorrido uma batida.', 'The intersection is jammed. I thought there had been a crash.',
      'Não vejo colisão nem feridos. Os semáforos dos dois lados estão apagados.', 'There is no crash or injury I can see. The lights are out in both directions.',
      'A zeladora tem contato com a equipe de manutenção. Estou na portaria.', 'The caretaker has the maintenance contact. I am at the front desk.', 3, 'city'],
    ['bus', 'Talia Monroe', 'Ônibus parado na faixa', 'Bus stopped in traffic',
      'O ônibus parou atravessado. A gente não sabe se pode descer.', 'The bus has stopped across a lane. We do not know if we can get off.',
      'Ninguém se machucou. Os passageiros estão longe do fluxo, mas os carros passam muito perto.', 'Nobody is hurt. Passengers are clear of traffic, but cars are passing very close.',
      'O motorista espera na calçada junto à parada seguinte.', 'The driver is waiting on the sidewalk by the next stop.', 2, 'patrol']
  ],
  protest: [
    ['plaza', 'Celia Ruiz', 'Saída de praça congestionada', 'Crowded plaza exit',
      'A praça está cheia e as pessoas estão tentando sair pelo mesmo lado.', 'The plaza is packed and everyone is trying to leave the same way.',
      'Uma pessoa caiu e não consegue se levantar. O grupo abriu espaço para ela.', 'Someone fell and cannot get up. People have made room around her.',
      'A organizadora está junto ao ponto de encontro na rua lateral.', 'The organizer is at the meeting point on the side street.', 1, 'medical'],
    ['march', 'Nadia Solis', 'Desvio para passeata', 'March needs a detour',
      'A marcha chegou mais cedo e a rua continua aberta para os carros.', 'The march arrived early and the street is still open to vehicles.',
      'O ato está tranquilo. Não há feridos. Precisamos combinar a travessia.', 'The march is peaceful. Nobody is injured. We need to coordinate the crossing.',
      'O responsável pelo evento está na esquina com crachá da organização.', 'The event lead is at the corner wearing an organizer badge.', 2, 'patrol'],
    ['cleanup', 'Robert Finn', 'Acesso bloqueado após evento', 'Access blocked after event',
      'O evento acabou, mas a entrada do centro comunitário ainda está bloqueada.', 'The event ended, but the community center entrance is still blocked.',
      'A área está vazia e ninguém está em perigo. As grades ficaram na calçada.', 'The area is empty and nobody is in danger. The barriers are on the sidewalk.',
      'O zelador aguarda na entrada e tem o inventário das grades.', 'The caretaker is at the entrance with the barrier inventory.', 3, 'city']
  ],
  robbery: [
    ['delivery', 'Evelyn Shaw', 'Carga comercial não localizada', 'Commercial shipment unaccounted for',
      'Uma remessa sumiu do depósito e o turno anterior já foi embora.', 'A shipment went missing from the warehouse and the previous shift has left.',
      'Ninguém ficou ferido. O sistema mostra entrega concluída, mas a conferência está em branco.', 'Nobody is hurt. The system shows delivery completed, but there is no check-in record.',
      'Estou na recepção com os comprovantes impressos.', 'I am at reception with the printed receipts.', 2, 'patrol'],
    ['witness', 'Luis Bennett', 'Funcionário encontrado ferido', 'Employee found injured',
      'Cheguei para abrir e o colega está no chão. Não sei o que aconteceu.', 'I came in to open up and my coworker is on the floor. I do not know what happened.',
      'Ele responde quando chamo, mas não consegue ficar em pé. Estamos em uma área segura.', 'He answers when I speak, but cannot stand. We are in a safe area.',
      'A porta principal está aberta e um segurança espera lá fora.', 'The main door is open and a guard is waiting outside.', 1, 'medical'],
    ['inventory', 'Mina Patel', 'Divergência de inventário', 'Inventory discrepancy',
      'A loja fechou e descobrimos uma divergência que pode ser de ontem.', 'The store closed and we found a discrepancy that may date to yesterday.',
      'Não há risco imediato. A supervisora quer registrar o que encontrou.', 'There is no immediate risk. The supervisor wants to document what she found.',
      'Posso aguardar no local e organizar as notas para a equipe.', 'I can stay here and organize the receipts for the team.', 3, 'patrol']
  ],
  missing: [
    ['station', 'Grace Walters', 'Adolescente não chegou em casa', 'Teenager has not returned home',
      'Minha filha saiu da estação e ainda não chegou. O telefone dela descarregou.', 'My daughter left the station but has not come home. Her phone is out of battery.',
      'Ela tem catorze anos. Uma amiga a viu pela última vez há quase uma hora.', 'She is fourteen. A friend last saw her almost an hour ago.',
      'A amiga está comigo perto da bilheteria e pode informar o horário exato.', 'Her friend is with me by the ticket office and knows the exact time.', 2, 'patrol'],
    ['care', 'Andre Morgan', 'Morador vulnerável desaparecido', 'Vulnerable resident missing',
      'Meu pai saiu sozinho do centro de convivência e não voltou.', 'My father left the day center alone and has not returned.',
      'Tem demência, está sem casaco e pode não conseguir dizer onde mora.', 'He has dementia, he has no coat, and he may not be able to say where he lives.',
      'A equipe da recepção está com uma foto recente e o registro de saída.', 'Reception has a recent photo and the sign-out log.', 1, 'patrol'],
    ['reunion', 'June Wallace', 'Ajuda para reunir visitante e família', 'Help reuniting visitor and family',
      'Uma senhora falou com a gente na biblioteca. Ela perdeu o contato do grupo.', 'A woman spoke to us at the library. She lost contact with her group.',
      'Ela está bem, orientada e quer ajuda para telefonar para o local da visita.', 'She is safe, alert and wants help contacting the venue.',
      'Pode falar conosco no balcão da biblioteca. Ela concordou que eu ligasse.', 'You can reach us at the library desk. She agreed to the call.', 3, 'city']
  ],
  health: [
    ['waiting', 'Reese Parker', 'Mal-estar em fila de atendimento', 'Medical distress in a waiting line',
      'Há fila do lado de fora da unidade. Uma pessoa pediu para sentar.', 'There is a line outside the clinic. Someone asked to sit down.',
      'Ela parece confusa e não consegue responder direito. A fila abriu espaço.', 'She seems confused and is struggling to answer. The line has made room.',
      'A enfermeira da triagem já está comigo na entrada coberta.', 'The triage nurse is with me at the covered entrance.', 1, 'medical'],
    ['clinic', 'Nora Fields', 'Acesso de serviço da clínica', 'Clinic service access',
      'Temos pacientes chegando e a via de acesso ficou bloqueada.', 'Patients are arriving and the access road is blocked.',
      'Não há emergência no local agora. Precisamos liberar a circulação para o transporte assistido.', 'There is no emergency on site right now. We need a clear route for assisted transport.',
      'O responsável da clínica aguarda perto da entrada de serviço.', 'The clinic manager is waiting by the service entrance.', 2, 'patrol'],
    ['shelter', 'Nell Kim', 'Abrigo precisa de transporte', 'Shelter needs transportation',
      'O abrigo está aberto, mas várias pessoas ficaram sem transporte para casa.', 'The shelter is open, but several people have no ride home.',
      'Todos estão abrigados. A equipe de saúde confirmou que não há atendimento urgente.', 'Everyone is indoors. The health team confirmed there is no urgent medical need.',
      'Temos uma lista de destinos e consentimento dos passageiros na recepção.', 'Reception has a list of destinations and the passengers have agreed.', 3, 'city']
  ],
  blackout: [
    ['elevator', 'Avery Kim', 'Elevador parado durante apagão', 'Elevator stalled in a blackout',
      'As luzes apagaram e alguém chamou de dentro do elevador.', 'The lights went out and someone called from inside the elevator.',
      'A pessoa fala comigo, mas está com falta de ar e pede ajuda.', 'The person is speaking to me but is short of breath and asking for help.',
      'A administração está no saguão com acesso à casa de máquinas.', 'Building management is in the lobby with access to the machine room.', 1, 'medical'],
    ['blocks', 'Caleb Hayes', 'Iluminação de bairro desligada', 'Neighborhood lighting outage',
      'A rua ficou toda escura de uma vez. As casas ainda têm energia.', 'The entire street went dark at once. The houses still have power.',
      'Estamos em segurança. Não há fios caídos nem pessoa ferida visível.', 'We are safe. There are no downed wires or visible injuries.',
      'Anotei os números de identificação dos postes para a equipe.', 'I wrote down the pole identification numbers for the crew.', 3, 'city'],
    ['crossing', 'Sam Brooks', 'Travessia sem iluminação', 'Unlit pedestrian crossing',
      'As luzes apagaram perto da estação e a travessia ficou confusa.', 'The lights went out near the station and the crossing has become confused.',
      'Ninguém se feriu, mas os passageiros precisam de ajuda para sair da estação.', 'Nobody has been injured, but passengers need assistance leaving the station.',
      'O supervisor do transporte espera na saída principal.', 'The transit supervisor is waiting at the main exit.', 2, 'patrol']
  ]
};

export const originalCases = Object.fromEntries(Object.entries(cases).map(([type, rows]) => [type,
  rows.map(([id, caller, ptTitle, enTitle, ptOpening, enOpening, ptSafety, enSafety, ptAccess, enAccess, priority, agency]) => ({
    id, caller, title: [ptTitle, enTitle], opening: [ptOpening, enOpening],
    safety: [ptSafety, enSafety], access: [ptAccess, enAccess], priority, agency
  }))
]));

export const incidentCases = Object.fromEntries(Object.entries(originalCases).map(([type, profiles]) => [
  type, [...profiles.map(entry => ({ ...entry, type, minDay: 0 })), ...expandedLocalCases[type]]
]));
export const localCasesById = Object.fromEntries(Object.values(incidentCases).flat().map(entry => [entry.id, entry]));
export const casesById = { ...localCasesById, ...linkedCases };
export const RECENT_CASE_LIMIT = 18;
