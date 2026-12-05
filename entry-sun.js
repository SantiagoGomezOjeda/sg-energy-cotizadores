(() => {
  const canvas = document.querySelector('.entry-sun');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const cover = canvas.parentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let size, points, reach, frame = 0, visible = true;
  let pointer = null;
  function queue() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function layout() {
    size = canvas.clientWidth;
    if (!size) return;
    const scale = Math.min(devicePixelRatio, 2);
    canvas.width = canvas.height = Math.round(size * scale);
    ctx.setTransform(canvas.width / size, 0, 0, canvas.height / size, 0, 0);
    const count = size < 430 ? 1350 : 3100;
    points = [];
    for (let i = 0; i < count; i++) {
      const y = 1 - 2 * (i + .5) / count;
      const ring = Math.sqrt(1 - y * y);
      const angle = i * 2.39996323 + .18 * Math.sin(7 * y);
      const x = ring * Math.cos(angle), z = ring * Math.sin(angle);
      const radius = size * .46 * (1 + .011 * Math.sin(12*y + 5*x));
      points.push({x:size/2 + x*radius, y:size/2 + y*radius, dx:0, dy:0,
        alpha:.13 + .59 * ((z+1)/2)**2, side:Math.max(.8,size*.0021) * (.75+.45*(z+1)/2)});
    }
    reach = Math.min(90, size * .18);
    queue();
  }
  function draw() {
    frame = 0;
    if (!points || !visible || document.hidden) return;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#fff';
    let settling = false;
    for (const p of points) {
      let dx = 0, dy = 0;
      if (pointer && !reduced.matches) {
        const x = p.x - pointer.x, y = p.y - pointer.y, d = Math.hypot(x,y);
        if (d < reach && d > 0) {
          const shift = reach * .17 * (1 - d/reach)**2 / d;
          dx = x * shift; dy = y * shift;
        }
      }
      p.dx += (dx-p.dx)*.21; p.dy += (dy-p.dy)*.21;
      if (Math.abs(dx-p.dx)+Math.abs(dy-p.dy) > .03) settling = true;
      else {p.dx = dx; p.dy = dy}
      ctx.globalAlpha = p.alpha;
      ctx.fillRect(p.x+p.dx,p.y+p.dy,p.side,p.side);
    }
    if (settling) queue();
  }
  function release() { pointer = null; queue(); }
  cover.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || reduced.matches) return;
    const rect = canvas.getBoundingClientRect();
    pointer = {x:event.clientX-rect.left,y:event.clientY-rect.top}; queue();
  },{passive:true});
  cover.addEventListener('pointerleave', release);
  reduced.addEventListener('change', layout);
  new ResizeObserver(layout).observe(canvas);
  new IntersectionObserver(([entry]) => {visible = entry.isIntersecting; if(visible) queue(); else pointer=null}).observe(cover);
  document.addEventListener('visibilitychange', queue);
  layout();
})();
