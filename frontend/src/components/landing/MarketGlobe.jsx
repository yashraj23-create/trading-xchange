import { useEffect, useRef } from "react";

const hubs = [
  [-74, 41], [-0.1, 51.5], [8.7, 50.1], [72.9, 19.1],
  [103.8, 1.3], [114.2, 22.3], [139.7, 35.7],
];
const links = [[0, 1], [1, 2], [1, 3], [2, 6], [3, 4], [4, 5], [5, 6], [0, 6]];

// Simplified coastline silhouettes sampled onto the surface of the globe.
const land = [
  [[-168,65],[-157,72],[-118,72],[-98,80],[-60,80],[-57,67],[-78,57],[-58,50],[-74,41],[-81,26],[-97,20],[-84,14],[-79,8],[-90,14],[-105,21],[-118,33],[-125,51],[-146,58]],
  [[-81,10],[-62,12],[-50,4],[-35,-6],[-46,-23],[-57,-37],[-68,-56],[-75,-48],[-71,-20],[-80,-5]],
  [[-73,60],[-54,60],[-31,70],[-18,77],[-31,84],[-66,83]],
  [[-17,35],[1,37],[14,32],[33,32],[43,12],[52,11],[41,-12],[36,-24],[20,-35],[8,-27],[-1,-7],[-12,4],[-18,16]],
  [[-10,36],[-9,44],[-3,48],[7,53],[16,56],[27,71],[47,70],[67,72],[83,77],[123,73],[144,72],[178,66],[172,58],[153,57],[141,48],[130,41],[122,30],[109,20],[104,4],[98,8],[94,21],[87,23],[80,8],[72,19],[66,25],[58,26],[54,15],[45,13],[36,29],[28,41],[16,41],[11,44],[1,42]],
  [[112,-22],[114,-33],[130,-35],[142,-39],[153,-28],[145,-13],[134,-12],[129,-17],[120,-17]],
  [[96,5],[105,0],[118,5],[123,0],[116,-7],[129,-5],[140,-3],[151,-8],[142,-10],[119,-9],[105,-7]],
  [[130,32],[135,34],[141,40],[146,44],[142,45],[137,38]],
  [[45,-13],[50,-14],[48,-25],[44,-26]], [[-8,50],[-5,59],[0,56],[2,51]],
];
const rad = Math.PI / 180;

function onLand(lon, lat) {
  return land.some(polygon => {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const [a, b] = polygon[i];
      const [c, d] = polygon[j];
      if ((b > lat) !== (d > lat) && lon < (c - a) * (lat - b) / (d - b) + a) inside = !inside;
    }
    return inside;
  });
}

function surface(lon, lat) {
  const ring = Math.cos(lat * rad);
  return [ring * Math.sin(lon * rad), Math.sin(lat * rad), ring * Math.cos(lon * rad)];
}

const points = [];
for (let lat = -67; lat < 84; lat += 1.45) {
  const step = 1.45 / Math.cos(lat * rad);
  for (let lon = -180; lon < 180; lon += step) {
    if (onLand(lon, lat)) points.push(surface(lon, lat));
  }
}
const stations = hubs.map(([lon, lat]) => surface(lon, lat));
const connections = links.map(([from, to]) => {
  const a = stations[from];
  const b = stations[to];
  const angle = Math.acos(a.reduce((sum, n, i) => sum + n * b[i], 0));
  return Array.from({ length: 49 }, (_, i) => {
    const t = i / 48;
    const lift = 1 + Math.sin(Math.PI * t) * angle * .16;
    return a.map((n, k) => lift * (n * Math.sin((1-t) * angle) + b[k] * Math.sin(t * angle)) / Math.sin(angle));
  });
});

export default function MarketGlobe() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame, width, height, scale, visible = false;
    let elapsed = 0;
    let last = 0;

    function draw(now) {
      frame = undefined;
      if (last && !motion.matches) elapsed += Math.min(now - last, 50);
      last = now;
      if (!width || !height) return;
      const t = elapsed / 1000;
      const radius = Math.min(width, height) * .383;
      const cx = width / 2;
      const cy = height * .49;
      const angle = -.95 + t * .068;
      const cos = Math.cos(angle), sin = Math.sin(angle);
      const project = ([x, y, z]) => {
        const axis = z * cos - x * sin;
        return [cx + (x * cos + z * sin) * radius, cy - (y * .95 - axis * .312) * radius, axis * .95 + y * .312];
      };

      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const glow = ctx.createRadialGradient(cx, cy, radius * .92, cx, cy, radius * 1.28);
      glow.addColorStop(0, "#1b83c079");
      glow.addColorStop(.32, "#11549328");
      glow.addColorStop(1, "#07132200");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      const ocean = ctx.createRadialGradient(cx - radius * .43, cy - radius * .6, 0, cx, cy, radius);
      ocean.addColorStop(0, "#193f65");
      ocean.addColorStop(.55, "#0b2342");
      ocean.addColorStop(1, "#071424");
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = ocean;
      ctx.fill();
      ctx.strokeStyle = "#66c4f366";
      ctx.lineWidth = 1;
      ctx.stroke();

      for (let layer = 0; layer < 4; layer++) {
        ctx.beginPath();
        ctx.fillStyle = ["#1d577e", "#286e97", "#3896bf", "#58b8dd"][layer];
        for (const point of points) {
          const [x, y, z] = project(point);
          if (z <= 0 || Math.min(3, Math.floor(z * 4)) !== layer) continue;
          const size = Math.max(.65, radius * .0054) * (.4 + z * .6);
          ctx.rect(x, y, size, size);
        }
        ctx.fill();
      }

      connections.forEach((arc, index) => {
        ctx.beginPath();
        let drawing = false;
        arc.forEach(point => {
          const [x, y, z] = project(point);
          if (z < 0 && Math.hypot(x - cx, y - cy) < radius) {
            drawing = false;
            return;
          }
          if (drawing) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
          drawing = true;
        });
        ctx.strokeStyle = index % 3 === 0 ? "#69f8ce82" : "#54caff90";
        ctx.stroke();
        const [x, y, z] = project(arc[Math.floor(((t * .31 + index * .167) % 1) * arc.length)]);
        if (z < 0 && Math.hypot(x - cx, y - cy) < radius) return;
        ctx.beginPath();
        ctx.arc(x, y, 2.4, 0, Math.PI * 2);
        ctx.fillStyle = "#c8fff4";
        ctx.fill();
      });

      stations.forEach((point, index) => {
        const [x, y, z] = project(point);
        if (z < 0) return;
        const pulse = (t * .55 + index * .21) % 1;
        ctx.beginPath();
        ctx.arc(x, y, 3 + 7 * pulse, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(104,231,255,${.55 * (1 - pulse)})`;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y, 2.1, 0, Math.PI * 2);
        ctx.fillStyle = "#a4f8ff";
        ctx.fill();
      });
      schedule();
    }

    function schedule() {
      if (frame === undefined && visible && !document.hidden && !motion.matches) frame = requestAnimationFrame(draw);
    }

    function stop() {
      cancelAnimationFrame(frame);
      frame = undefined;
      last = 0;
    }

    const resize = new ResizeObserver(([entry]) => {
      ({ width, height } = entry.contentRect);
      scale = Math.min(devicePixelRatio, 1.6);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      stop();
      draw(performance.now());
    });
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) schedule();
      else stop();
    });
    function updateMotion() {
      stop();
      if (!document.hidden && visible) draw(performance.now());
    }
    resize.observe(canvas);
    intersection.observe(canvas);
    motion.addEventListener("change", updateMotion);
    document.addEventListener("visibilitychange", updateMotion);
    return () => {
      stop();
      resize.disconnect();
      intersection.disconnect();
      motion.removeEventListener("change", updateMotion);
      document.removeEventListener("visibilitychange", updateMotion);
    };
  }, []);
  return <canvas ref={ref} className="ax-globe-canvas" />;
}
