function midiToFrequency(midi) {
  return 440 * 2 ** ((midi - 69) / 12);
}

function resolveAsset(assets, key) {
  if (!key || !assets) return "";
  try {
    return assets.get(key) || "";
  } catch {
    return "";
  }
}

export function createMusicBoxAudio({ sdk, assets, tracks }) {
  let audioHandle = null;
  let context = null;
  let master = null;
  let delay = null;
  let feedback = null;
  let timer = 0;
  let step = 0;
  let trackIndex = 0;
  let playing = false;
  let usingGeneratedTrack = false;

  const players = tracks.map((track) => {
    const url = resolveAsset(assets, track.audioKey);
    if (!url) return null;
    const player = new Audio(url);
    player.preload = "auto";
    player.loop = true;
    player.volume = 0.72;
    return player;
  });

  async function unlock() {
    if (!audioHandle) {
      audioHandle = await sdk.audio.getContext();
      context = audioHandle.context;
      master = context.createGain();
      master.gain.value = 0.34;

      delay = context.createDelay(1.2);
      delay.delayTime.value = 0.34;
      feedback = context.createGain();
      feedback.gain.value = 0.26;
      delay.connect(feedback);
      feedback.connect(delay);
      delay.connect(master);
      master.connect(context.destination);
    }
    await audioHandle.unlock();
  }

  function stopGeneratedPlayers() {
    for (const player of players) {
      if (!player) continue;
      player.pause();
    }
  }

  function playTone(midi, time, duration, velocity = 0.75) {
    if (!context || !master) return;
    const frequency = midiToFrequency(midi);
    const voice = context.createGain();
    voice.gain.setValueAtTime(0.0001, time);
    voice.gain.exponentialRampToValueAtTime(0.11 * velocity, time + 0.028);
    voice.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    const bell = context.createOscillator();
    bell.type = "sine";
    bell.frequency.setValueAtTime(frequency, time);

    const tine = context.createOscillator();
    tine.type = "sine";
    tine.frequency.setValueAtTime(frequency * 2.005, time);
    tine.detune.setValueAtTime(7, time);

    const air = context.createOscillator();
    air.type = "triangle";
    air.frequency.setValueAtTime(frequency * 3.01, time);

    const tineGain = context.createGain();
    tineGain.gain.setValueAtTime(0.05 * velocity, time);
    tineGain.gain.exponentialRampToValueAtTime(0.0001, time + duration * 0.58);

    const airGain = context.createGain();
    airGain.gain.setValueAtTime(0.018 * velocity, time);
    airGain.gain.exponentialRampToValueAtTime(0.0001, time + duration * 0.28);

    bell.connect(voice);
    tine.connect(tineGain);
    air.connect(airGain);
    tineGain.connect(voice);
    airGain.connect(voice);
    voice.connect(master);
    if (delay) voice.connect(delay);
    bell.start(time);
    tine.start(time);
    air.start(time);
    bell.stop(time + duration + 0.04);
    tine.stop(time + duration + 0.04);
    air.stop(time + duration + 0.04);
  }

  function playClick() {
    if (!context || !master) return;
    const time = context.currentTime;
    const click = context.createOscillator();
    const gain = context.createGain();
    click.type = "sine";
    click.frequency.setValueAtTime(210, time);
    click.frequency.exponentialRampToValueAtTime(92, time + 0.06);
    gain.gain.setValueAtTime(0.052, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.08);
    click.connect(gain);
    gain.connect(master);
    click.start(time);
    click.stop(time + 0.09);
  }

  function scheduleFallback() {
    if (!playing || !context || usingGeneratedTrack) return;
    const track = tracks[trackIndex];
    const time = context.currentTime + 0.02;
    const note = track.rootMidi + track.pattern[step % track.pattern.length];
    playTone(note, time, track.tempo * 2.15, step % 4 === 0 ? 0.9 : 0.66);
    if (step % 6 === 0) playTone(note - 12, time + 0.02, track.tempo * 2.6, 0.28);
    step += 1;
    timer = window.setTimeout(scheduleFallback, track.tempo * 1000 * 1.15);
  }

  async function playGeneratedTrack() {
    const player = players[trackIndex];
    if (!player) return false;
    stopGeneratedPlayers();
    try {
      await player.play();
      usingGeneratedTrack = true;
      return true;
    } catch {
      usingGeneratedTrack = false;
      return false;
    }
  }

  function play() {
    if (playing) return;
    playing = true;
    step = 0;
    window.clearTimeout(timer);
    playGeneratedTrack().then((ok) => {
      if (!ok && playing) scheduleFallback();
    });
  }

  function pause() {
    playing = false;
    usingGeneratedTrack = false;
    stopGeneratedPlayers();
    window.clearTimeout(timer);
  }

  function setTrack(index) {
    trackIndex = index;
    step = 0;
    playClick();
    if (playing) {
      window.clearTimeout(timer);
      playGeneratedTrack().then((ok) => {
        if (!ok && playing) scheduleFallback();
      });
    }
  }

  async function dispose() {
    pause();
    for (const player of players) {
      if (!player) continue;
      player.removeAttribute("src");
      player.load();
    }
    if (audioHandle) await audioHandle.dispose();
    audioHandle = null;
    context = null;
  }

  return { unlock, play, pause, setTrack, playClick, dispose };
}
