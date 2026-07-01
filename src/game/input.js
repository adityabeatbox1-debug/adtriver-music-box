import * as THREE from "three";

function findActionObject(object) {
  let current = object;
  while (current) {
    if (current.userData?.action) return current;
    current = current.parent;
  }
  return null;
}

export function createSceneInput({ canvas, camera, controls, getTargets, enabled, onButton, onKnob }) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let down = null;
  let knobDrag = false;
  let knobMoved = false;
  let accumulated = 0;

  function hitTest(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(getTargets(), true);
    return hits.length > 0 ? findActionObject(hits[0].object) : null;
  }

  function onPointerDown(event) {
    if (!enabled()) return;
    const target = hitTest(event);
    down = { x: event.clientX, y: event.clientY, target };
    accumulated = 0;
    knobMoved = false;
    knobDrag = target?.userData.action === "knob";
    if (target?.userData.action === "button" || knobDrag) {
      controls.enabled = false;
      canvas.setPointerCapture(event.pointerId);
    }
  }

  function onPointerMove(event) {
    if (!down || !knobDrag) return;
    const delta = event.movementX || event.clientX - down.x;
    accumulated += delta;
    down.x = event.clientX;
    if (Math.abs(accumulated) >= 34) {
      onKnob(accumulated > 0 ? 1 : -1);
      knobMoved = true;
      accumulated = 0;
    }
  }

  function onPointerUp(event) {
    if (!down) return;
    const distance = Math.hypot(event.clientX - down.x, event.clientY - down.y);
    const action = down.target?.userData.action;
    if (action === "button" && distance < 16) onButton();
    if (action === "knob" && !knobMoved && Math.abs(accumulated) < 10) onKnob(1);
    controls.enabled = true;
    knobDrag = false;
    down = null;
  }

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);

  return () => {
    canvas.removeEventListener("pointerdown", onPointerDown);
    canvas.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerup", onPointerUp);
    canvas.removeEventListener("pointercancel", onPointerUp);
  };
}
