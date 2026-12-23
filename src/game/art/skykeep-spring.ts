import * as T from "three";
import { picture } from "./skykeep-paint";

// The ring in the carving hides the outer 2 cm of this inset. The two
// counter-moving layers only animate while the game's own clock runs.
export function addSpring(root: T.Group, ramp: T.Texture) {
  const pool = picture(ramp, "spring-water", 768, 768, (c) => {
    c.translate(384, 384);
    const body = c.createRadialGradient(-42, -68, 0, 0, 0, 386);
    for (const [r, color] of [
      [0, "#94f1ce"],
      [0.48, "#38c6c6"],
      [0.78, "#2697ab"],
      [0.9, "#145673"],
      [1, "#0f374e"],
    ] as const)
      body.addColorStop(r, color);
    c.fillStyle = body;
    c.fillRect(-384, -384, 768, 768);
    c.lineCap = "round";
    for (let i = 0; i < 36; i++) {
      c.rotate(Math.PI / 18);
      c.fillStyle = i % 2 ? "#93f7d524" : "#02679122";
      c.beginPath();
      c.moveTo(125, 0);
      c.lineTo(380, 0);
      c.arc(0, 0, 380, 0, 0.168);
      c.lineTo(126, 21);
      c.fill();
    }
    // Broken turquoise mosaic bands beneath the surface.
    for (let i = 0; i < 6; i++) {
      c.strokeStyle = i % 2 ? "#0b566836" : "#aeffe163";
      c.lineWidth = 4;
      c.beginPath();
      c.arc(0, 0, [105, 111, 207, 213, 320, 328][i], 0, Math.PI * 2);
      c.stroke();
    }
    for (let i = 0; i < 140; i++) {
      const r = 45 + 287 * Math.sqrt((i * 0.6107) % 1);
      c.rotate(2.39996);
      c.beginPath();
      c.moveTo(r, 0);
      c.bezierCurveTo(r - 10, 22, r + 8, 33, r - 4, 52);
      c.bezierCurveTo(r - 4, 35, r - 17, 20, r, 0);
      c.fillStyle = i % 3 === 0 ? "#d1fbcb62" : "#b9f6ff38";
      c.fill();
    }
    // Cut limestone tesserae seen through the water. Break the concentric
    // rings with occasional jade chips and a dark edge facing the rim.
    for (let i = 0; i < 48; i++) {
      c.rotate(Math.PI / 24);
      c.beginPath();
      c.arc(0, 0, 349, 0.009, 0.118);
      c.arc(0, 0, 333, 0.118, 0.009, true);
      c.closePath();
      c.fillStyle = i % 6 === 0 ? "#ffc56fc9" : i % 3 === 0 ? "#85f2cac9" : "#42babead";
      c.fill();
      c.strokeStyle = "#17425770";
      c.lineWidth = 2;
      c.stroke();
    }
    const shine = c.createLinearGradient(0, -320, 0, 340);
    shine.addColorStop(0, "#cffcff70");
    shine.addColorStop(1, "#366f9600");
    c.fillStyle = shine;
    c.fillRect(-384, -384, 768, 768);
  });
  const disk = new T.CircleGeometry(1.2, 64).rotateX(-Math.PI / 2);
  const surface = new T.Mesh(disk, new T.MeshToonMaterial({ map: pool, gradientMap: ramp }));
  surface.name = "spring-water";
  surface.position.set(0, 0.946, 10);
  surface.receiveShadow = true;
  // The detached scene owns the pool even if painting the reflection fails.
  root.add(surface);
  const foam = picture(ramp, "spring-reflection", 512, 512, (c) => {
    c.translate(256, 256);
    c.lineCap = "round";
    for (const r of [66, 76, 168, 205]) {
      c.beginPath();
      c.ellipse(-15, 6, r, r * 0.96, -0.34, r * 0.1, r * 0.1 + 1.44);
      c.lineWidth = r === 66 ? 4 : 2;
      c.strokeStyle = "#edffedbb";
      c.stroke();
    }
    for (let i = 0; i < 38; i++) {
      c.rotate(2.39996);
      const r = 47 + ((i * 53) % 188);
      c.fillStyle = i % 4 === 0 ? "#fffedc" : "#c2fff6ae";
      c.beginPath();
      c.arc(0, 0, r, 0, 0.15 + (0.32 * (i % 5)) / 4);
      c.quadraticCurveTo(r - 5 - (i % 3) * 4, r * 0.14, r, 0);
      c.fill();
      if (i % 2) {
        c.beginPath();
        c.ellipse(r - 7, -12, 2, 4, 0, 0, Math.PI * 2);
        c.fill();
      }
    }
  });
  const current = new T.Mesh(
    disk,
    new T.MeshBasicMaterial({ map: foam, transparent: true, depthWrite: false }),
  );
  current.name = "spring-reflection";
  current.position.set(0, 0.948, 10);
  root.add(current);
  return (time: number, glow = 0) => {
    surface.material.emissive.setRGB(0.018 * glow, 0.16 * glow, 0.14 * glow);
    current.rotation.y = 0.14 * time + 0.04 * Math.sin(time * 1.8);
    current.scale.setScalar(0.954 + 0.04 * Math.sin(time * 2.2));
    surface.rotation.y = -0.065 * Math.sin(time * 0.74);
  };
}
