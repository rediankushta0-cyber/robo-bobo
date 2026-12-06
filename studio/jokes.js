const dialogues = {
  work: [
    'Unë kërkova rritje rroge. Shefi më rriti orarin.',
    'Edhe mua më thanë që jam i pazëvendësueshëm. Që atëherë s’më lënë të marr pushim.',
    'Po kur mbaron orari?',
    'Kur shefi më thotë natën e mirë. Me email. Nga plazhi.',
  ],
  food: [
    'Unë e porosita picën me bateri anash.',
    'Unë porosita një picë familjare. Kur erdhi korrieri, familja isha unë.',
    'Dhe e ndave picën në sa copa?',
    'Në katër. Tetë s’i haja dot.',
  ],
  money: [
    'Kontrollova llogarinë. Bankomati më pyeti a doja faturë apo një përqafim.',
    'Unë mora faturën. Ishte më e gjatë se rroga.',
    'Po çfarë bëre me faturën?',
    'E palosa dhe e futa në portofol. Tani të paktën duket sikur kam para.',
  ],
  sleep: [
    'Unë fle tetë orë, sipas manualit.',
    'Unë vë shtatë alarme. Gjashtë të parët vijnë vetëm për shoqëri.',
    'Po i shtati?',
    'Ai më zgjon që t’i vë edhe shtatë të tjerë.',
  ],
  default: [
    'Më jep një sekondë. Po e mendoj me të dy procesorët.',
    'Mos i ndiz të dy, ROBO. Herën e fundit na iku drita në gjithë lagjen.',
    'E kam zgjidhur atë problem. Kam blerë një zgjatues.',
    'E di. Na iku drita edhe në lagjen tjetër.',
  ],
};

export function comedyReply(comment) {
  const text = comment.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  const topic = /\b(pun\w*|shef\w*|zyr\w*)\b/.test(text) ? 'work'
    : /\b(ha|hani|ushq\w*|pic\w*|pizza|uri)\b/.test(text) ? 'food'
    : /\b(para\w*|lek\w*|rrog\w*|bank\w*)\b/.test(text) ? 'money'
    : /\b(fle\w*|gjum\w*|alarm\w*)\b/.test(text) ? 'sleep'
    : 'default';
  return dialogues[topic].map((line, index) => {
    const speaker = index % 2 === 0 ? 'robo' : 'bobo';
    return { speaker, text: line, audio: '/dialogue/' + topic + '-' + speaker + (index < 2 ? '' : '-2') + '.mp3' };
  });
}
