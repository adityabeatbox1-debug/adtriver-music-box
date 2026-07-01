export function createUi({ root, onStart }) {
  const hud = document.createElement("div");
  hud.className = "hud-pill";
  hud.innerHTML = `
    <div class="hud-index">1</div>
    <div class="hud-copy">
      <div class="hud-title"></div>
      <div class="hud-artist"></div>
    </div>
  `;

  const hint = document.createElement("div");
  hint.className = "hint-strip";
  hint.innerHTML = "<span>Loading the miniature...</span>";

  const overlay = document.createElement("button");
  overlay.type = "button";
  overlay.className = "start-overlay";
  overlay.innerHTML = `
    <div class="start-copy">
      <h1>Adtriver Sunset Music Box</h1>
      <p>Loading...</p>
    </div>
  `;
  overlay.disabled = true;

  root.append(hud, hint, overlay);

  overlay.addEventListener("click", () => {
    if (overlay.disabled) return;
    onStart();
  });

  function setTrack(track, index) {
    hud.querySelector(".hud-index").textContent = String(index + 1);
    hud.querySelector(".hud-title").textContent = track.title;
    hud.querySelector(".hud-artist").textContent = track.artist;
  }

  function setLoading() {
    overlay.disabled = true;
    overlay.querySelector("p").textContent = "Loading...";
    hint.querySelector("span").textContent = "Loading the miniature...";
  }

  function setReady() {
    overlay.disabled = false;
    overlay.querySelector("p").textContent = "Tap to enter";
    hint.querySelector("span").textContent = "Drag after the zoom-in. Press the button to play.";
  }

  function setError() {
    overlay.disabled = true;
    overlay.querySelector("p").textContent = "The music box could not load.";
    overlay.querySelector("p").classList.add("load-error");
    hint.querySelector("span").textContent = "Refresh to try again.";
  }

  function hideOverlay() {
    overlay.hidden = true;
  }

  function setPlaying(playing, track) {
    const action = playing ? "Playing" : "Paused";
    const effect = track.effect === "hearts" ? "hearts" : "golden dust";
    hint.querySelector("span").textContent = `${action} • ${effect} • Drag to orbit 360°`;
  }

  return { setTrack, setLoading, setReady, setError, hideOverlay, setPlaying };
}
