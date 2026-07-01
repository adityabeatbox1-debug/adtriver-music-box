import { createMusicBoxAudio } from "./audio.js";
import { createSceneInput } from "./input.js";
import { createMusicBoxScene, loadSceneAssets } from "./scene.js";
import { TRACKS, wrapTrackIndex } from "./tracks.js";
import { createUi } from "./ui.js";

export function createGame({ mount, sdk, ready, tweaks, assets }) {
  let cleanup = () => {};

  return {
    start() {
      const root = document.createElement("section");
      root.className = "music-box-shell";
      mount.replaceChildren(root);

      let sceneApi = null;
      let disposeInput = () => {};
      let frameId = 0;
      let lastTime = performance.now();
      let destroyed = false;
      let activated = false;
      let playing = false;
      let trackIndex = 0;

      const audio = createMusicBoxAudio({ sdk, assets, tracks: TRACKS });
      const ui = createUi({
        root,
        onStart: async () => {
          if (!sceneApi || activated) return;
          activated = true;
          try {
            await audio.unlock();
          } catch {
            // The visual toy still works if the host cannot unlock audio.
          }
          ui.hideOverlay();
          sceneApi.beginIntro();
          ui.setPlaying(false, TRACKS[trackIndex]);
        },
      });
      ui.setTrack(TRACKS[trackIndex], trackIndex);
      ui.setLoading();

      function pulseHaptics(pattern = 24) {
        try {
          if (sdk.device.haptics.isSupported()) sdk.device.haptics.vibrate(pattern);
        } catch {
          // Haptics are optional polish and should never block controls.
        }
      }

      function setTrack(nextIndex) {
        trackIndex = wrapTrackIndex(nextIndex);
        const track = TRACKS[trackIndex];
        sceneApi?.setTrack(trackIndex);
        audio.setTrack(trackIndex);
        ui.setTrack(track, trackIndex);
        ui.setPlaying(playing, track);
        pulseHaptics(18);
      }

      function togglePlay() {
        if (!sceneApi?.introComplete()) return;
        playing = !playing;
        sceneApi.setPlaying(playing);
        audio.playClick();
        if (playing) audio.play();
        else audio.pause();
        ui.setPlaying(playing, TRACKS[trackIndex]);
        pulseHaptics(playing ? [18, 26] : 18);
      }

      function animate(now) {
        if (destroyed) return;
        const delta = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        if (sceneApi) sceneApi.render(delta, now / 1000);
        frameId = requestAnimationFrame(animate);
      }

      loadSceneAssets(assets)
        .then((textures) => {
          if (destroyed) return;
          sceneApi = createMusicBoxScene({ mount: root, textures, tracks: TRACKS });
          disposeInput = createSceneInput({
            canvas: sceneApi.canvas,
            camera: sceneApi.camera,
            controls: sceneApi.controls,
            getTargets: sceneApi.getInteractiveTargets,
            enabled: () => activated && sceneApi.introComplete(),
            onButton: togglePlay,
            onKnob: (direction) => setTrack(trackIndex + direction),
          });
          ui.setReady();
        })
        .catch(() => {
          ui.setError();
        });

      frameId = requestAnimationFrame(animate);

      cleanup = () => {
        destroyed = true;
        cancelAnimationFrame(frameId);
        disposeInput();
        sceneApi?.dispose();
        audio.dispose();
        mount.replaceChildren();
      };
    },
    destroy() {
      cleanup();
      cleanup = () => {};
    },
    sdk,
    ready,
    tweaks,
    assets,
  };
}
