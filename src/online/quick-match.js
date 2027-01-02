// Quick match queue
// Quick match
let QMS = null;
async function quickMatch() {
  if (QMS) { if (NET.room && NET.room.send) NET.room.send({ t: 'qmx' }); QMS = null; $('qmBtn').textContent = 'Quick match'; $('onnote').textContent = 'Search cancelled.'; return; }
  const room = await ensureRoom();
  if (!room || !room.send) { $('onnote').textContent = 'Quick match needs the game server. Try again in a moment.'; return; }
  if (RKS) rankedMatch();
  QMS = { at: Date.now() }; room.onQM = netMsg; room.send({ t: 'qm', fmt: $('qmFmt').value });
  $('qmBtn').textContent = 'Cancel search'; $('onnote').textContent = 'Looking for players…';
}
function qmMsg(m) {
  if (!QMS) return;
  if (m.t === 'qm-wait') $('onnote').textContent = `Looking for players… (${m.n} searching)`;
  else if (m.t === 'qm-none') $('onnote').textContent = 'Not many players online right now. Keep waiting, or play Solo vs bots.';
  else if (m.t === 'qm-go') {
    QMS = null; $('qmBtn').textContent = 'Quick match';
    NET.qm = { code: m.code, n: m.n }; NET.rkm = null; myTeamPick = m.team ? 1 : 0; $('osize').value = String(m.sz || (m.n >= 4 ? 2 : 1));
    joinRoom(m.code).then(() => {
      const t0 = Date.now(), iv = setInterval(() => {
        if (!NET.on || state !== 'menu') return clearInterval(iv);
        if (netPeers().length >= m.n || Date.now() - t0 > 10000) { clearInterval(iv); renderLobby(); if (NET.host) { $('omap').value = 'random'; hostStart(); } }
      }, 400);
    });
  }
}
