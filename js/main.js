(function () {
  'use strict';

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Utility: clamp
  function clamp(n, min, max){ return Math.max(min, Math.min(max, n)); }

  // Generic slider class supporting x, y, or both
  class Slider {
    constructor(root, options={}){
      this.root = root;
      this.viewport = root.querySelector('.carousel__viewport');
      this.grid = root.querySelector('.carousel__grid');
      this.track = root.querySelector('.carousel__track');
      this.status = root.querySelector('.carousel__status');
      this.axis = options.axis || root.dataset.axis || root.dataset.direction || 'x'; // 'x' | 'y' | 'both'
      this.autoplay = !prefersReduced && (options.autoplay ?? (root.dataset.autoplay === 'true'));
      this.interval = options.interval || 4500;
      this.timer = null;
      this.indexX = 0;
      this.indexY = 0;

      // Dimensions
      this.cols = this.grid ? parseInt(getComputedStyle(this.grid).getPropertyValue('--cols')) || 1 : 1;
      this.rows = this.grid ? parseInt(getComputedStyle(this.grid).getPropertyValue('--rows')) || 1 : 1;
      this.maxX = this.cols - 1;
      this.maxY = this.rows - 1;

      // Bind controls
      this.bindControls();
      this.bindHoverFocus();
      this.bindKeys();
      this.bindSwipe();
      this.update();
      if (this.autoplay) this.start();
    }

    bindControls(){
      const prevX = this.root.querySelector('.carousel__prevX');
      const nextX = this.root.querySelector('.carousel__nextX');
      const prevY = this.root.querySelector('.carousel__prevY');
      const nextY = this.root.querySelector('.carousel__nextY');
      const pause = this.root.querySelector('.carousel__pause');

      if (prevX) prevX.addEventListener('click', () => this.go(-1, 0));
      if (nextX) nextX.addEventListener('click', () => this.go(1, 0));
      if (prevY) prevY.addEventListener('click', () => this.go(0, -1));
      if (nextY) nextY.addEventListener('click', () => this.go(0, 1));
      if (pause) {
        pause.addEventListener('click', () => {
          if (this.timer) { this.stop(); pause.setAttribute('aria-pressed', 'false'); pause.textContent = 'Play'; }
          else { this.start(); pause.setAttribute('aria-pressed', 'true'); pause.textContent = 'Pause'; }
        });
        pause.setAttribute('aria-pressed', this.autoplay ? 'true' : 'false');
      }
    }

    bindHoverFocus(){
      this.root.addEventListener('mouseenter', () => this.stop());
      this.root.addEventListener('mouseleave', () => this.autoplay && this.start());
      this.root.addEventListener('focusin', () => this.stop());
      this.root.addEventListener('focusout', () => this.autoplay && this.start());
    }

    bindKeys(){
      this.root.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') { this.go(1, 0); }
        if (e.key === 'ArrowLeft')  { this.go(-1, 0); }
        if (e.key === 'ArrowDown')  { this.go(0, 1); }
        if (e.key === 'ArrowUp')    { this.go(0, -1); }
        if (e.key === 'Home') { this.indexX = 0; this.indexY = 0; this.update(); }
        if (e.key === 'End')  { this.indexX = this.maxX; this.indexY = this.maxY; this.update(); }
      });
      this.root.tabIndex = 0;
    }

    bindSwipe(){
      let startX=0, startY=0, dx=0, dy=0, touching=false;
      const threshold=30;

      this.root.addEventListener('touchstart', (e)=>{
        if (!e.touches[0]) return;
        touching = true;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        this.stop();
      }, {passive: true});

      this.root.addEventListener('touchmove', (e)=>{
        if (!touching || !e.touches[0]) return;
        dx = e.touches[0].clientX - startX;
        dy = e.touches[0].clientY - startY;
      }, {passive: true});

      this.root.addEventListener('touchend', ()=>{
        if (!touching) return;
        if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > threshold) {
          this.go(dx < 0 ? 1 : -1, 0);
        } else if (Math.abs(dy) > threshold) {
          this.go(0, dy < 0 ? 1 : -1);
        }
        touching = false; dx=dy=0;
        if (this.autoplay) this.start();
      });
    }

    start(){
      this.stop();
      this.timer = setInterval(()=>{
        if (this.axis === 'both') {
          // advance horizontally; on wrap, advance vertically
          if (this.indexX < this.maxX) this.indexX++;
          else { this.indexX = 0; this.indexY = (this.indexY < this.maxY) ? this.indexY + 1 : 0; }
        } else if (this.axis === 'y') {
          this.indexY = (this.indexY < this.maxY) ? this.indexY + 1 : 0;
        } else {
          this.indexX = (this.indexX < this.maxX) ? this.indexX + 1 : 0;
        }
        this.update();
      }, this.interval);
    }
    stop(){
      if (this.timer) clearInterval(this.timer);
      this.timer = null;
    }

    go(dx, dy){
      if (this.axis === 'x') dy = 0;
      if (this.axis === 'y') dx = 0;
      this.indexX = clamp(this.indexX + dx, 0, this.maxX);
      this.indexY = clamp(this.indexY + dy, 0, this.maxY);
      this.update();
    }

    update(){
      if (this.grid) {
        const x = -this.indexX * 100;
        const y = -this.indexY * 100;
        this.grid.style.transform = `translate(${x}%, ${y}%)`;
      } else if (this.track) {
        const x = -this.indexX * 100;
        this.track.style.transform = `translateX(${x}%)`;
      }
      if (this.status) {
        let idx = this.indexY * (this.maxX + 1) + this.indexX + 1;
        let total = (this.maxX + 1) * (this.maxY + 1);
        if (this.axis !== 'both') { total = this.maxX + 1; idx = this.indexX + 1; }
        this.status.textContent = `Slide ${idx} of ${total}`;
      }
    }
  }

  // Instantiate sliders
  window.addEventListener('DOMContentLoaded', function(){
    // Hero dual-axis
    const heroRoot = document.querySelector('.carousel--dual');
    if (heroRoot) new Slider(heroRoot, { axis: 'both', autoplay: heroRoot.dataset.autoplay === 'true' });

    // Exhibition (horizontal)
    const exhibitRoot = document.querySelector('.carousel--exhibit');
    if (exhibitRoot) {
      const ex = new Slider(exhibitRoot, { axis: 'x', autoplay: false });
      const toggleBtn = document.querySelector('.exhibit__toggle-autoplay');
      if (toggleBtn) {
        toggleBtn.addEventListener('click', ()=>{
          const pressed = toggleBtn.getAttribute('aria-pressed') === 'true';
          if (pressed) {
            ex.stop();
            toggleBtn.setAttribute('aria-pressed','false');
            toggleBtn.textContent = 'Autoplay: Off';
          } else {
            if (!prefersReduced) ex.start();
            toggleBtn.setAttribute('aria-pressed','true');
            toggleBtn.textContent = 'Autoplay: On';
          }
        });
      }
    }

    // Choose → mobile slider with dots
    const chooseGrid = document.querySelector('[data-mobile-slider]');
    const dotsWrap = document.querySelector('.choose__pagination');
    function setupChoose(){
      const isMobile = window.matchMedia('(max-width: 640px)').matches;
      if (!chooseGrid) return;
      if (isMobile){
        chooseGrid.style.display = 'grid';
        chooseGrid.style.gridAutoFlow = 'column';
        chooseGrid.style.gridAutoColumns = '100%';
        chooseGrid.style.overflow = 'hidden';
        let idx = 0;
        const cards = Array.from(chooseGrid.children);
        function renderDots(){
          if (!dotsWrap) return;
          dotsWrap.innerHTML = '';
          cards.forEach((_, i)=>{
            const b = document.createElement('button');
            b.className = 'btn btn--ghost';
            b.setAttribute('aria-label', `Go to slide ${i+1}`);
            b.textContent = '•';
            b.addEventListener('click', ()=>{ idx = i; update(); });
            dotsWrap.appendChild(b);
          });
        }
        function update(){
          chooseGrid.style.transform = `translateX(${-idx*100}%)`;
          const buttons = dotsWrap.querySelectorAll('button');
          buttons.forEach((b,i)=> b.disabled = (i===idx));
        }
        renderDots();
        update();
        let startX=0, dx=0, touch=false;
        chooseGrid.addEventListener('touchstart', (e)=>{
          if (!e.touches[0]) return;
          touch = true;
          startX = e.touches[0].clientX;
        }, {passive:true});
        chooseGrid.addEventListener('touchmove', (e)=>{
          if (!touch || !e.touches[0]) return;
          dx = e.touches[0].clientX - startX;
        }, {passive:true});
        chooseGrid.addEventListener('touchend', ()=>{
          if (!touch) return;
          if (Math.abs(dx) > 30){
            if (dx < 0 && idx < chooseGrid.children.length - 1) idx++;
            if (dx > 0 && idx > 0) idx--;
            update();
          }
          touch = false; dx = 0;
        });
      } else {
        // reset inline styles when leaving mobile
        chooseGrid.style.display = '';
        chooseGrid.style.gridAutoFlow = '';
        chooseGrid.style.gridAutoColumns = '';
        chooseGrid.style.transform = '';
        chooseGrid.style.overflow = '';
        if (dotsWrap) dotsWrap.innerHTML = '';
      }
    }
    setupChoose();
    window.addEventListener('resize', setupChoose);

    // Current year
    const y = document.getElementById('year');
    if (y) y.textContent = new Date().getFullYear();
  });

})();