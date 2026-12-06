const byId = (id) => document.getElementById(id);
const stageOnly = location.pathname === '/stage';
document.body.classList.toggle('stage-only', stageOnly);

let room = new URLSearchParams(location.search).get('room');
if (!stageOnly && !/^[a-f0-9]{32}$/.test(room ?? '')) {
  try { room = sessionStorage.getItem('robo-bobo-room'); } catch {}
  if (!/^[a-f0-9]{32}$/.test(room ?? '')) {
    room = Array.from(crypto.getRandomValues(new Uint8Array(16)),
      (byte) => byte.toString(16).padStart(2, '0')).join('');
  }
  try { sessionStorage.setItem('robo-bobo-room', room); } catch {}
}
const query = new URLSearchParams({ room: room ?? '' }).toString();
const stageUrl = new URL('/stage?' + query, location.origin);
byId('open-stage').href = stageUrl.href;
const stage = document.querySelector('.stage');
const reaction = byId('reaction');
const connection = byId('connection');
const commentInput = byId('comment');
const activity = byId('activity');
let initialized = false;
let latestReaction;
let timer;
const sound = byId('sound');
let audioContext;
let audioSource;
let voiceClips;
let soundEnabled = false;
let reactionVersion = 0;
const dialogueClips = new Map();

function stopVoice() {
  audioSource?.stop();
  audioSource = undefined;
}

async function toggleSound() {
  if (soundEnabled) {
    stopVoice();
    soundEnabled = false;
    sound.setAttribute('aria-pressed', 'false');
    sound.textContent = 'Aktivizo zërin';
    return;
  }
  sound.disabled = true;
  try {
    audioContext ??= new AudioContext();
    const resume = audioContext.resume();
    voiceClips ??= Promise.all(['robo', 'bobo'].map(async (name) => {
      const response = await fetch('/' + name + '.mp3');
      if (!response.ok) throw new Error('Zëri nuk u ngarkua.');
      return [name, await audioContext.decodeAudioData(await response.arrayBuffer())];
    })).then(Object.fromEntries);
    const [, clips] = await Promise.all([resume, voiceClips]);
    soundEnabled = true;
    sound.setAttribute('aria-pressed', 'true');
    sound.textContent = 'Çaktivizo zërin';
    // Give immediate audio feedback from the same clips used for reactions.
    playVoice(clips.robo);
  } catch {
    voiceClips = undefined;
    sound.textContent = 'Provo përsëri zërin';
  } finally {
    sound.disabled = false;
  }
}

function playVoice(clip) {
  stopVoice();
  const source = audioContext.createBufferSource();
  source.buffer = clip;
  source.connect(audioContext.destination);
  source.onended = () => {
    source.disconnect();
    if (audioSource === source) audioSource = undefined;
  };
  source.start();
  audioSource = source;
}

sound.addEventListener('click', toggleSound);

function render(state) {
  byId('score-robo').textContent = state.robo;
  byId('score-bobo').textContent = state.bobo;
  byId('empty').hidden = state.events.length > 0;
  byId('reset').disabled = !state.events.length;
  activity.replaceChildren(...state.events.map((event) => {
    const row = document.createElement('li');
    const badge = document.createElement('span');
    badge.className = 'tag ' + (event.target ?? 'neutral');
    badge.textContent = event.target?.toUpperCase() ?? 'CHAT';
    const comment = document.createElement('span');
    comment.textContent = event.comment;
    row.append(badge, comment);
    return row;
  }));

  const event = state.events[0];
  if (!event || (initialized && event.id !== latestReaction && (event.target || event.dialogue))) {
    reactionVersion++;
    clearReaction();
    stopVoice();
  }
  if (initialized && event?.dialogue && event.id !== latestReaction) {
    playDialogue(event.dialogue, reactionVersion);
  }
  if (initialized && event?.target && event.id !== latestReaction) {
    stage.classList.add('react-' + event.target);
    reaction.className = 'reaction ' + event.target;
    reaction.textContent = event.target === 'robo'
      ? 'ϟ ROBO aktivizohet!' : '✦ BOBO të përshëndet!';
    reaction.hidden = false;
    if (soundEnabled) voiceClips.then((clips) => {
      if (soundEnabled && latestReaction === event.id) playVoice(clips[event.target]);
    });
    timer = setTimeout(clearReaction, 2600);
  }
  latestReaction = event?.id;
  initialized = true;
}

async function playDialogue(lines, version) {
  const clips = soundEnabled ? await Promise.all(lines.map(async (line) => {
    try {
      if (!dialogueClips.has(line.audio)) {
        const response = await fetch(line.audio);
        if (!response.ok) return undefined;
        dialogueClips.set(line.audio, await audioContext.decodeAudioData(await response.arrayBuffer()));
      }
      return dialogueClips.get(line.audio);
    } catch {
      return undefined;
    }
  })) : [];
  for (const [index, line] of lines.entries()) {
    if (version !== reactionVersion) return;
    clearReaction();
    stage.classList.add('react-' + line.speaker);
    reaction.className = 'reaction dialogue ' + line.speaker;
    reaction.textContent = line.speaker.toUpperCase() + ' · ' + line.text;
    reaction.hidden = false;
    const clip = soundEnabled ? clips[index] : undefined;
    if (clip) playVoice(clip);
    const duration = clip ? clip.duration * 1000 : Math.max(2800, line.text.length * 52);
    await new Promise((resolve) => setTimeout(resolve, duration + 250));
  }
  if (version === reactionVersion) clearReaction();
}

function clearReaction() {
  clearTimeout(timer);
  stage.classList.remove('react-robo', 'react-bobo');
  reaction.hidden = true;
}

if (/^[a-f0-9]{32}$/.test(room ?? '')) {
  const events = new EventSource('/events?' + query);
  events.onmessage = ({ data }) => {
    connection.textContent = 'Skena e lidhur';
    connection.classList.add('online');
    render(JSON.parse(data));
  };
  events.onerror = () => {
    connection.textContent = 'Po rilidhemi me skenën…';
    connection.classList.remove('online');
  };
}

async function submit(path, comment) {
  try {
    const response = await fetch(path + '?' + query, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ comment }),
    });
    if (!response.ok) {
      const result = await response.json();
      throw new Error(result.error ?? 'Veprimi nuk u krye.');
    }
    return true;
  } catch (error) {
    connection.textContent = error.message;
    connection.classList.remove('online');
    return false;
  }
}

document.querySelectorAll('[data-comment]').forEach((button) => {
  button.addEventListener('click', () => submit('/comment', button.dataset.comment));
});
byId('comment-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const original = commentInput.value;
  if (!original.trim()) {
    commentInput.focus();
    return;
  }
  if (await submit('/comment', original) && commentInput.value === original) commentInput.value = '';
});
byId('reset').addEventListener('click', () => submit('/reset'));
byId('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(stageUrl.href);
    connection.textContent = 'Lidhja e skenës u kopjua.';
  } catch {
    window.prompt('Kopjo lidhjen e skenës', stageUrl.href);
  }
});
