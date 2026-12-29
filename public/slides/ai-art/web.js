// build --web で書き出したスライドを見せる。
//   one:  1 枚ずつ画面いっぱいに出す（PC、横向きのスマートフォン）
//   read: 縦に並べて、文字の大きさを画面に合わせる（縦向きのスマートフォン）
(() => {
  const W = 1280, H = 720;
  const root = document.documentElement;
  const frames = [...document.querySelectorAll('.leaf')];
  const bar = document.getElementById('bar');
  const seek = document.getElementById('seek');
  const pos = document.getElementById('pos');
  const full = document.getElementById('full');
  const narrow = matchMedia('(max-width: 700px) and (orientation: portrait)');
  const last = frames.length - 1;
  const reading = () => root.classList.contains('read');
  let now = 0;

  const fromHash = () => {
    const n = parseInt(location.hash.slice(1), 10);
    return n >= 1 && n <= frames.length ? n - 1 : null;
  };

  // 動画は、見えているスライドだけで動かす。
  // 作品の動きを見せる資料なので、OS で動きを減らす設定でも最初から動かす。ボタンで止めたら、次に開いたときも止めておく
  const auto = [...document.querySelectorAll('video[data-auto]')];
  const moves = [...document.querySelectorAll('img[data-still]')];
  moves.forEach(i => { i.dataset.anim = i.getAttribute('src'); });
  const motion = document.getElementById('motion');
  // claude.ai の artifact など、保存できない枠の中では localStorage に触れただけで例外になる
  const store = f => { try { return f(localStorage); } catch { return null; } };
  let moving = store(s => s.getItem('motion')) !== 'off';
  const play = v => { if (moving) v.play().catch(() => {}); };
  const drawMotion = () => {
    motion.textContent = moving ? '動きを止める' : '動きを再生';
    moves.forEach(i => {
      const src = moving ? i.dataset.anim : i.dataset.still;
      if (i.getAttribute('src') !== src) i.src = src;
    });
  };
  const stop = f => f.querySelectorAll('video, audio').forEach(v => v.pause());

  const load = f => {
    f.querySelectorAll('img[loading="lazy"]').forEach(i => { i.loading = 'eager'; });
    f.querySelectorAll('video[data-auto]').forEach(v => { if (v.preload === 'none') v.preload = 'auto'; });
  };

  const show = n => {
    const from = now;
    now = Math.max(0, Math.min(last, n));
    if (from !== now) stop(frames[from]);
    frames.forEach((f, i) => f.classList.toggle('on', i === now));
    seek.value = now + 1;
    pos.textContent = `${now + 1} / ${frames.length}`;
    [now, now + 1, now + 2, now - 1].forEach(i => frames[i] && load(frames[i]));
    frames[now].querySelectorAll('video[data-auto]').forEach(play);
    history.replaceState(null, '', `#${now + 1}`);
  };

  const fit = () => {
    if (reading()) return;
    const h = innerHeight - bar.offsetHeight;
    const k = Math.min(innerWidth / W, h / H);
    root.style.setProperty('--k', k);
    root.style.setProperty('--x', `${(innerWidth - W * k) / 2}px`);
    root.style.setProperty('--y', `${(h - H * k) / 2}px`);
  };

  // 縦に並べたとき: 見えた動画だけを動かし、いま読んでいる枚数を覚える
  const seen = new Set();
  const videos = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target);
    if (!reading()) return;
    if (e.isIntersecting) play(e.target); else e.target.pause();
  }), { threshold: 0.3 });
  auto.forEach(v => videos.observe(v));
  // 回転させても同じスライドに戻れるよう、scrollIntoView でそろう上端の近くを見る
  let turned = 0; // 向きを変えた直後は、並べ直している途中の位置が届くので読まない
  const top = new IntersectionObserver(es => es.forEach(e => {
    if (reading() && e.isIntersecting && performance.now() - turned > 400) {
      now = frames.indexOf(e.target);
      history.replaceState(null, '', `#${now + 1}`);
    }
  }), { rootMargin: '-15% 0px -85% 0px' });
  frames.forEach(f => top.observe(f));

  motion.onclick = () => {
    moving = !moving;
    store(s => s.setItem('motion', moving ? 'on' : 'off'));
    drawMotion();
    if (!moving) auto.forEach(v => v.pause());
    else if (reading()) seen.forEach(play);
    else show(now);
  };

  const layout = () => {
    const keep = now;
    turned = performance.now();
    root.classList.toggle('read', narrow.matches);
    root.classList.toggle('one', !narrow.matches);
    if (narrow.matches) frames[keep].scrollIntoView();
    else {
      frames.forEach((f, i) => { if (i !== keep) stop(f); });
      scrollTo(0, 0); fit(); show(keep);
    }
  };

  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else root.requestFullscreen().catch(() => {});
  };
  full.hidden = !document.fullscreenEnabled;

  addEventListener('keydown', e => {
    if (reading() || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === ' ' && e.target.closest('button, video, audio')) return;
    const to = {
      ArrowRight: now + 1, ArrowDown: now + 1, PageDown: now + 1, ' ': now + (e.shiftKey ? -1 : 1),
      ArrowLeft: now - 1, ArrowUp: now - 1, PageUp: now - 1, Home: 0, End: last,
    }[e.key];
    if (to !== undefined) { e.preventDefault(); show(to); }
    else if (e.key === 'f') toggleFull();
  }, true);

  document.getElementById('prev').onclick = () => show(now - 1);
  document.getElementById('next').onclick = () => show(now + 1);
  seek.oninput = () => show(seek.value - 1);
  full.onclick = toggleFull;

  // スライドの右側を押すと次へ、左の 4 分の 1 を押すと前へ。文字を選んだときと、再生ボタンのある動画は除く
  document.getElementById('deck').addEventListener('click', e => {
    if (reading() || swiped || e.target.closest('video[controls], audio, a') || !getSelection().isCollapsed) return;
    show(now + (e.clientX < innerWidth / 4 ? -1 : 1));
  });
  let start = null, swiped = false;
  addEventListener('touchstart', e => {
    swiped = false;
    start = e.touches.length === 1 && !e.target.closest('#bar') ? e.touches[0] : null;
  }, { passive: true });
  addEventListener('touchend', e => {
    if (reading() || !start) return;
    const dx = e.changedTouches[0].clientX - start.clientX, dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(dy)) { swiped = true; show(now + (dx < 0 ? 1 : -1)); }
  }, { passive: true });

  addEventListener('hashchange', () => { const n = fromHash(); if (n !== null && !reading()) show(n); });
  addEventListener('resize', fit);
  narrow.addEventListener('change', layout);

  now = fromHash() ?? 0;
  drawMotion();
  layout();
})();
