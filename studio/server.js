import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { comedyReply } from './jokes.js';

const assets = new Map([
  ['/', ['index.html', 'text/html']],
  ['/stage', ['index.html', 'text/html']],
  ['/style.css', ['style.css', 'text/css']],
  ['/app.js', ['app.js', 'text/javascript']],
  ['/robo.mp3', ['robo.mp3', 'audio/mpeg']],
  ['/bobo.mp3', ['bobo.mp3', 'audio/mpeg']],
  ['/stage.webp', ['stage.webp', 'image/webp']],
]);
const channels = new Map();
const emptyState = () => ({ robo: 0, bobo: 0, events: [] });
const send = (res, status, data) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
};
const emit = (client, state) => {
  if (client.writableLength > 65536) return client.destroy();
  client.write('data: ' + JSON.stringify(state) + '\n\n');
};

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const route = url.pathname;
  const asset = assets.get(route) ?? (
    /^\/dialogue\/(work|food|money|sleep|default)-(robo|bobo)(?:-2)?\.mp3$/.test(route)
      ? [route.slice(1), 'audio/mpeg'] : undefined
  );
  if (req.method === 'GET' && asset) {
    const [file, type] = asset;
    try {
      const content = await readFile(new URL('./public/' + file, import.meta.url));
      res.writeHead(200, { 'Content-Type': type.startsWith('text/') ? type + '; charset=utf-8' : type });
      return res.end(content);
    } catch (error) {
      console.error(error.message);
      return send(res, 500, { error: 'Skedari nuk u ngarkua.' });
    }
  }
  if (!['/events', '/comment', '/reset'].includes(route)) return send(res, 404, {});
  const room = url.searchParams.get('room');
  if (!room || !/^[a-f0-9]{32}$/.test(room)) return send(res, 400, {});
  const streaming = req.method === 'GET' && route === '/events';
  if (!streaming && (req.method !== 'POST' || route === '/events')) return send(res, 405, {});
  let channel = channels.get(room);
  if (!channel && streaming && channels.size < 1000) {
    channel = { state: emptyState(), clients: new Set(), cleanup: undefined };
    channels.set(room, channel);
  }
  if (!channel) return send(res, 404, { error: 'Dhoma nuk është aktive.' });
  if (streaming) {
    if (channel.clients.size >= 16) return send(res, 429, {});
    clearTimeout(channel.cleanup);
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    });
    channel.clients.add(res);
    emit(res, channel.state);
    const heartbeat = setInterval(() => res.write(': heartbeat\n\n'), 20000);
    res.on('close', () => {
      clearInterval(heartbeat);
      channel.clients.delete(res);
      if (!channel.clients.size) {
        channel.cleanup = setTimeout(() => channels.delete(room), 3600000);
        channel.cleanup.unref();
      }
    });
    return;
  }
  if (route === '/reset') {
    channel.state = emptyState();
  } else {
    if (req.headers['content-type'] !== 'application/json') return send(res, 415, {});
    let body;
    try {
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 4096) return send(res, 413, {});
        chunks.push(chunk);
      }
      body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
      return send(res, 400, {});
    }
    const comment = typeof body?.comment === 'string' ? body.comment.trim() : '';
    if (!comment || comment.length > 120) return send(res, 400, { error: 'Shkruaj 1–120 karaktere.' });
    const target = /^!(robo|bobo)(?=\s|$)/i.exec(comment)?.[1].toLowerCase();
    if (target) channel.state[target]++;
    const dialogue = !target && !comment.startsWith('!') ? comedyReply(comment) : undefined;
    channel.state.events.unshift({ comment, target, dialogue, id: crypto.randomUUID(), time: Date.now() });
    channel.state.events.length = Math.min(channel.state.events.length, 20);
  }
  for (const client of channel.clients) emit(client, channel.state);
  return send(res, 200, channel.state);
});
server.listen(Number(process.env.PORT ?? 3000), process.env.HOST ?? '0.0.0.0');
