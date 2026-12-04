const artwork = document.querySelector("canvas");
if (artwork) {
  const context = artwork.getContext("2d");
  const draw = () => {
    const { width, height } = artwork.getBoundingClientRect();
    if (!width || !height || !context) return;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    artwork.width = width * ratio;
    artwork.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const scale = Math.min(width, height) * 0.38;
    const cx = width * 0.51;
    const cy = height * 0.48;
    const glow = context.createRadialGradient(cx, cy, 0, cx, cy, scale * 1.45);
    glow.addColorStop(0, "rgba(151,193,73,.2)");
    glow.addColorStop(1, "rgba(151,193,73,0)");
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);
    for (let line = 0; line < 45; line++) {
      const cross = line / 45 * Math.PI * 2;
      context.beginPath();
      for (let point = 0; point <= 178; point++) {
        const angle = point / 178 * Math.PI * 2;
        const band = 0.76 + 0.23 * Math.cos(cross + angle * 2);
        const x = Math.cos(angle) * band;
        const y = Math.sin(angle) * band * 0.64 + 0.26 * Math.sin(cross + angle * 2);
        context[point ? "lineTo" : "moveTo"](
          cx + scale * (0.89 * x - 0.45 * y),
          cy + scale * (0.45 * x + 0.89 * y),
        );
      }
      context.strokeStyle = `rgba(209,245,125,${0.17 + 0.31 * (line / 45)})`;
      context.lineWidth = line % 6 === 0 ? 1.2 : 0.65;
      context.stroke();
    }
    for (let i = 0; i < 36; i++) {
      const x = (Math.sin(i * 13.67) + 1) * width * 0.46 + width * 0.04;
      const y = (Math.cos(i * 5.37) + 1) * height * 0.39 + height * 0.07;
      context.fillStyle = i % 7 === 0 ? "#e8ffac" : "#9eb97855";
      context.fillRect(x, y, i % 7 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1);
    }
  };
  new ResizeObserver(draw).observe(artwork);
}
