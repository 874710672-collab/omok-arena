// 棋盘渲染：Canvas 2D，高 DPI 适配
import { SIZE, BLACK, WHITE, EMPTY, idx, coordToName } from './board.js';

export class BoardRenderer {
  constructor(canvas, opts) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.opts = opts || {};
    this.dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.size = 0;
    this.pad = 0;
    this.cell = 0;
    this.hover = null;        // {x,y} 悬停（桌面）
    this.lastMove = null;     // {x,y}
    this.hint = null;         // {x,y} 闪烁提示（对手思考时的光标/或无效点击抖动）
    this.winLine = null;      // [{x,y}...]
    this.stars = [[3, 3], [11, 3], [7, 7], [3, 11], [11, 11]];
    this._raf = 0;
    this.resize();
    window.addEventListener('resize', () => this.resize());
    if (window.ResizeObserver) {
      // 只监听卡片容器；画布尺寸由 resize() 自己写入，不监听画布避免反馈回环
      const wrapEl = canvas.closest('.board-wrap') || canvas.parentElement;
      let raf = 0;
      new ResizeObserver(() => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; this.resize(); }); }).observe(wrapEl);
    }
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250));
  }

  resize() {
    const parent = this.canvas.parentElement;
    const wrap = this.canvas.closest('.board-wrap') || parent;
    const wr = wrap.getBoundingClientRect();
    const wcs = getComputedStyle(wrap);
    const padX = (parseFloat(wcs.paddingLeft) || 0) + (parseFloat(wcs.paddingRight) || 0) + (parseFloat(wcs.borderLeftWidth) || 0) + (parseFloat(wcs.borderRightWidth) || 0);
    const padY = (parseFloat(wcs.paddingTop) || 0) + (parseFloat(wcs.paddingBottom) || 0) + (parseFloat(wcs.borderTopWidth) || 0) + (parseFloat(wcs.borderBottomWidth) || 0);
    const statusEl = wrap.querySelector('.status');
    const statusCS = statusEl ? getComputedStyle(statusEl) : null;
    // 横屏时状态行改成绝对定位浮层，不占高度
    const statusH = (statusEl && statusCS.position !== 'absolute') ? statusEl.getBoundingClientRect().height + (parseFloat(statusCS.marginBottom) || 0) : 0;
    // 可用宽度：卡片内宽（或容器宽）。取容器宽度——它由 CSS grid 决定，不随画布变化
    // 可用宽度：卡片内宽（而不是 .board-container 的宽度——后者会被 canvus 自身撑住/锁死）
    const availW = wr.width - padX;
    // 竖屏（W <= H）：卡片是块级元素且宽度 auto，但卡片宽会被画布宽撑住；用页面可用宽度作为上限
    const pageW = Math.min(document.documentElement.clientWidth, window.innerWidth || document.documentElement.clientWidth) - 24;
    // 可用高度：卡片内高 - 状态行；卡片本身按视口撑开（横屏/桌面）
    let availH = wr.height - padY - statusH;
    const W = document.documentElement.clientWidth, H = window.innerHeight || document.documentElement.clientHeight;
    let limitW = availW;
    if (W <= H) {
      // 竖屏（手机）：卡片是 auto 高度，按视口剩余来算；宽度按页面宽度 - 卡片左右 padding
      const top = wrap.getBoundingClientRect().top;
      availH = Math.max(240, H - top - 160);
      limitW = pageW - padX;
    }
    // 横屏时棋盘可以比卡片内宽略大（卡片 max-width 已由 CSS 限制在高度附近）
    const cssSize = Math.max(220, Math.floor(Math.min(limitW, availH)));
    this._avail = { availW, availH, limitW, wrW: wr.width, wrH: wr.height };
    if (cssSize === this.size && Math.abs((this._dpr || 0) - (window.devicePixelRatio || 1)) < 1e-3) { this.redraw(); return; }
    this.size = cssSize;
    this._dpr = window.devicePixelRatio || 1;
    this.dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.canvas.width = Math.round(cssSize * this.dpr);
    this.canvas.height = Math.round(cssSize * this.dpr);
    this.canvas.style.width = cssSize + 'px';
    this.canvas.style.height = cssSize + 'px';
    this.canvas.style.maxWidth = 'none';
    this.canvas.style.maxHeight = 'none';
    this.pad = cssSize * 0.058;
    this.cell = (cssSize - this.pad * 2) / (SIZE - 1);
    this.redraw();
  }

  // 屏幕坐标 -> 棋盘坐标；返回 null 或 {x,y}
  hitTest(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    const px = (clientX - r.left) * (this.size / r.width);
    const py = (clientY - r.top) * (this.size / r.height);
    const fx = (px - this.pad) / this.cell;
    const fy = (py - this.pad) / this.cell;
    const x = Math.round(fx), y = Math.round(fy);
    if (x < 0 || x >= SIZE || y < 0 || y >= SIZE) return null;
    // 命中半径：约 0.48 格以内
    const dx = Math.abs(fx - x), dy = Math.abs(fy - y);
    if (dx > 0.5 || dy > 0.5) return null;
    return { x, y };
  }

  gx(x) { return this.pad + x * this.cell; }
  gy(y) { return this.pad + y * this.cell; }

  redraw(board) {
    if (board) this.board = board;
    const ctx = this.ctx, s = this.size, d = this.dpr;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.clearRect(0, 0, s, s);

    // 木纹底
    const g = ctx.createLinearGradient(0, 0, s, s);
    g.addColorStop(0, '#e0bb85');
    g.addColorStop(0.5, '#d6ab73');
    g.addColorStop(1, '#c8985c');
    ctx.fillStyle = g;
    roundRect(ctx, 0, 0, s, s, s * 0.02);
    ctx.fill();

    // 轻微木纹
    ctx.save();
    ctx.globalAlpha = 0.05;
    for (let i = 0; i < 26; i++) {
      const yy = (i / 26) * s + (i % 3) * 2;
      ctx.strokeStyle = '#5b3d1a';
      ctx.lineWidth = 1 + (i % 3) * 0.6;
      ctx.beginPath();
      ctx.moveTo(0, yy);
      ctx.bezierCurveTo(s * 0.3, yy + 6, s * 0.6, yy - 8, s, yy + 2);
      ctx.stroke();
    }
    ctx.restore();

    // 网格
    const pad = this.pad, cell = this.cell;
    ctx.strokeStyle = 'rgba(74,52,24,.82)';
    ctx.lineWidth = Math.max(1, s * 0.0014);
    for (let i = 0; i < SIZE; i++) {
      ctx.beginPath();
      ctx.moveTo(this.gx(0), this.gy(i));
      ctx.lineTo(this.gx(SIZE - 1), this.gy(i));
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(this.gx(i), this.gy(0));
      ctx.lineTo(this.gx(i), this.gy(SIZE - 1));
      ctx.stroke();
    }
    // 粗边框
    ctx.lineWidth = Math.max(1.4, s * 0.0022);
    ctx.strokeRect(this.gx(0), this.gy(0), cell * (SIZE - 1), cell * (SIZE - 1));

    // 星位
    ctx.fillStyle = 'rgba(60,40,16,.9)';
    for (const [sx, sy] of this.stars) {
      ctx.beginPath();
      ctx.arc(this.gx(sx), this.gy(sy), Math.max(2, s * 0.0062), 0, Math.PI * 2);
      ctx.fill();
    }

    // 坐标
    const fs = Math.max(9, s * 0.025);
    ctx.font = `600 ${fs}px -apple-system, "PingFang SC", sans-serif`;
    ctx.fillStyle = 'rgba(70,48,20,.78)';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = 0; i < SIZE; i++) {
      ctx.fillText(String.fromCharCode(65 + i), this.gx(i), pad * 0.45);
      ctx.fillText(String(i + 1), pad * 0.42, this.gy(i));
    }

    if (!this.board) return;
    // 棋子
    const r = cell * 0.435;
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const v = this.board[idx(x, y)];
      if (v === EMPTY) continue;
      this._stone(ctx, this.gx(x), this.gy(y), r, v);
    }
    // 最后一手标记
    if (this.lastMove && this.board[idx(this.lastMove.x, this.lastMove.y)] !== EMPTY) {
      const lx = this.gx(this.lastMove.x), ly = this.gy(this.lastMove.y);
      ctx.strokeStyle = 'rgba(255, 92, 92, .95)';
      ctx.lineWidth = Math.max(1.5, s * 0.0035);
      ctx.beginPath(); ctx.arc(lx, ly, r * 0.42, 0, Math.PI * 2); ctx.stroke();
    }
    // 胜利连线
    if (this.winLine && this.winLine.length) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 80, 80, .9)';
      ctx.lineWidth = Math.max(2.5, s * 0.006);
      ctx.lineCap = 'round';
      ctx.shadowColor = 'rgba(255,60,60,.6)'; ctx.shadowBlur = 12;
      const a = this.winLine[0], b = this.winLine[this.winLine.length - 1];
      ctx.beginPath();
      ctx.moveTo(this.gx(a.x), this.gy(a.y));
      ctx.lineTo(this.gx(b.x), this.gy(b.y));
      ctx.stroke();
      ctx.restore();
    }
    // 悬停提示
    if (this.hover && this.board[idx(this.hover.x, this.hover.y)] === EMPTY) {
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#1b2436';
      ctx.beginPath(); ctx.arc(this.gx(this.hover.x), this.gy(this.hover.y), r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    // hint 闪烁圈
    if (this.hint && this.board[idx(this.hint.x, this.hint.y)] === EMPTY) {
      ctx.save();
      ctx.strokeStyle = 'rgba(120, 170, 255, .95)';
      ctx.lineWidth = Math.max(2, s * 0.004);
      ctx.setLineDash([s * 0.012, s * 0.01]);
      ctx.beginPath(); ctx.arc(this.gx(this.hint.x), this.gy(this.hint.y), r * 1.02, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }

  _stone(ctx, cx, cy, r, color) {
    // 阴影
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.35)';
    ctx.shadowBlur = r * 0.5;
    ctx.shadowOffsetY = r * 0.16;
    const g = ctx.createRadialGradient(cx - r * 0.36, cy - r * 0.4, r * 0.1, cx, cy, r);
    if (color === BLACK) {
      g.addColorStop(0, '#6d7686'); g.addColorStop(0.35, '#2b313d'); g.addColorStop(1, '#0b0d12');
    } else {
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#f1f3f8'); g.addColorStop(1, '#c3cad8');
    }
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // 高光
    ctx.save();
    if (color === WHITE) {
      ctx.strokeStyle = 'rgba(120,130,150,.35)'; ctx.lineWidth = Math.max(1, r * 0.05);
      ctx.beginPath(); ctx.arc(cx, cy, r - ctx.lineWidth / 2, 0, Math.PI * 2); ctx.stroke();
    } else {
      const hg = ctx.createRadialGradient(cx - r * 0.32, cy - r * 0.36, 0, cx - r * 0.32, cy - r * 0.36, r * 0.55);
      hg.addColorStop(0, 'rgba(255,255,255,.35)'); hg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export { coordToName };
