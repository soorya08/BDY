// main.js — minimal restore for countdown and wishes
(function(){
  // Use DD/MM/YYYY or D/M/YYYY format
  const birthdayStr = '28/6/2006';
  function parseDOB(s){
    const p = s.split('/').map(Number);
    return new Date(p[2], p[1]-1, p[0]);
  }

  const birthday = parseDOB(birthdayStr);

  function pad(n){ return String(n).padStart(2,'0'); }

  // Compute age since DOB in years, months, days
  function computeAge(dob, now){
    let y = now.getFullYear() - dob.getFullYear();
    let m = now.getMonth() - dob.getMonth();
    let d = now.getDate() - dob.getDate();
    if(d < 0){
      const daysInPrevMonth = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
      d += daysInPrevMonth;
      m -= 1;
    }
    if(m < 0){ m += 12; y -= 1; }
    return { years: y, months: m, days: d, hours: now.getHours(), minutes: now.getMinutes(), seconds: now.getSeconds() };
  }

  function updateCountdown(){
    const now = new Date();
    const age = computeAge(birthday, now);
    const el = id => document.getElementById(id);
    if(el('age-num')) el('age-num').textContent = age.years;
    if(el('cd-years')) el('cd-years').textContent = age.years;
    if(el('cd-months')) el('cd-months').textContent = age.months;
    if(el('cd-days')) el('cd-days').textContent = age.days;
    if(el('cd-hours')) el('cd-hours').textContent = String(age.hours).padStart(2,'0');
    if(el('cd-minutes')) el('cd-minutes').textContent = String(age.minutes).padStart(2,'0');
    if(el('cd-seconds')) el('cd-seconds').textContent = String(age.seconds).padStart(2,'0');
  }

  document.addEventListener('DOMContentLoaded', ()=>{
    updateCountdown();
    setInterval(updateCountdown, 1000);

    // Check if they've reached 20 years - if not, hide all sections except countdown and hero
    let lastCheckedAge = -1;
    (function checkAgeAndHideSections(){
      const now = new Date();
      const age = computeAge(birthday, now);
      
      // Only update visibility if age changed
      if(age.years !== lastCheckedAge){
        lastCheckedAge = age.years;
        
        if(age.years < 20){
          // Hide all sections except hero and countdown
          const sections = document.querySelectorAll('section');
          sections.forEach(s => {
            if(s.id !== 'hero' && s.id !== 'countdown'){
              s.style.display = 'none';
            }
          });
          // Hide footer
          const footer = document.querySelector('footer, .footer, [role="contentinfo"]');
          if(footer) footer.style.display = 'none';
        } else {
          // Show all sections when they reach 20 years
          const sections = document.querySelectorAll('section');
          sections.forEach(s => s.style.display = '');
          const footer = document.querySelector('footer, .footer, [role="contentinfo"]');
          if(footer) footer.style.display = '';
        }
      }
    })();
    
    // Check every minute if age changed
    setInterval(()=>{
      const now = new Date();
      const age = computeAge(birthday, now);
      if(age.years !== lastCheckedAge){
        lastCheckedAge = age.years;
        const sections = document.querySelectorAll('section');
        if(age.years < 20){
          sections.forEach(s => {
            if(s.id !== 'hero' && s.id !== 'countdown') s.style.display = 'none';
          });
          const footer = document.querySelector('footer, .footer, [role="contentinfo"]');
          if(footer) footer.style.display = 'none';
        } else {
          sections.forEach(s => s.style.display = '');
          const footer = document.querySelector('footer, .footer, [role="contentinfo"]');
          if(footer) footer.style.display = '';
        }
      }
    }, 60000);

    const setStagger = ()=> document.querySelectorAll('.wish-card').forEach((c,i)=> c.style.setProperty('--i', i+1));
    setStagger();

    // Reveal observer for general elements with data-reveal
    const ro = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          const siblings = Array.from(e.target.parentNode ? e.target.parentNode.children : []);
          const idx = siblings.indexOf(e.target);
          setTimeout(() => e.target.classList.add('visible'), (idx < 0 ? 0 : idx) * 110);
          ro.unobserve(e.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('[data-reveal]').forEach(el => ro.observe(el));

    // Separate observer for wish cards (keeps previous stagger behavior)
    const wishObs = new IntersectionObserver((entries)=>{
      entries.forEach(en=>{ if(en.isIntersecting) en.target.classList.add('show'); });
    }, {threshold: 0.1});
    document.querySelectorAll('.wish-card').forEach(c => wishObs.observe(c));

    // Show gallery and play hug animation when Surprise button is clicked
    window.triggerGallery = function(){
      const gallery = document.getElementById('photoGallery');
      if(!gallery) return;
      gallery.style.display = 'block';
      gallery.scrollIntoView({ behavior: 'smooth' });

      // create hug animation element
      const hug = document.createElement('div');
      hug.className = 'hug-anim';
      hug.textContent = '🤗';
      document.body.appendChild(hug);
      setTimeout(()=>{ hug.classList.add('hug-fade'); }, 50);

      // floating hearts for extra effect
      const hearts = [];
      for(let i=0;i<6;i++){
        const h = document.createElement('div');
        h.className = 'hug-heart';
        h.style.left = `calc(50% + ${Math.round((Math.random()-0.5)*220)}px)`;
        h.style.top = `calc(40% + ${Math.round((Math.random()-0.5)*60)}px)`;
        h.textContent = ['💛','✨','💫','🌟'][Math.floor(Math.random()*4)];
        document.body.appendChild(h);
        hearts.push(h);
        setTimeout(()=>{ h.remove(); }, 2600 + Math.random()*800);
      }

      setTimeout(()=>{ hug.remove(); hearts.forEach(h=>h.remove()); }, 3200);
      // initialize page-snap behavior for the Surprise gallery
      try{
        const grid = gallery.querySelector('.photo-grid');
        if(grid && !grid.dataset.paged){
          grid.classList.add('page-snap');
          initPageSnapGrid(grid);
        }
      }catch(e){console.error(e);}
    };

    // Show swipe hint if gallery is scrollable or has multiple images
    function showSwipeHintsForGrid(grid){
      if(!grid) return;
      const hint = grid.parentNode.querySelector('.swipe-hint');
      const isScrollable = grid.scrollWidth > grid.clientWidth + 8;
      const cards = grid.querySelectorAll('.photo-card').length;
      if(hint){
        if(isScrollable || cards > 3){
          hint.classList.add('show');
          // hide after a few seconds unless the user interacts
          setTimeout(()=> hint.classList.remove('show'), 4200);
        } else {
          hint.classList.remove('show');
        }
      }

      // show sparkle on touch
      let touchHandler = (e)=>{
        const touches = e.touches && e.touches[0] ? [e.touches[0]] : (e.changedTouches || []);
        touches.forEach(t=>{
          const s = document.createElement('div');
          s.className = 'sparkle';
          s.textContent = '✨';
          s.style.left = (t.clientX) + 'px';
          s.style.top = (t.clientY) + 'px';
          document.body.appendChild(s);
          setTimeout(()=> s.remove(), 900);
        });
        if(hint)
          hint.classList.remove('show');
      };

      grid.addEventListener('touchstart', touchHandler, {passive:true});
      grid.addEventListener('pointerdown', touchHandler, {passive:true});
      grid.addEventListener('scroll', ()=>{ if(hint) hint.classList.remove('show'); }, {passive:true});
      window.addEventListener('resize', ()=> showSwipeHintsForGrid(grid));
    }

    // initialize for all photo grids on page
    document.querySelectorAll('.photo-grid').forEach(g=> showSwipeHintsForGrid(g));

    // Initialize a page-snap grid (reused from photos page behavior)
    function initPageSnapGrid(grid){
      if(!grid) return;
      const cards = Array.from(grid.querySelectorAll('.photo-item, .photo-card'));
      if(cards.length === 0) return;
      const parent = grid.parentNode;
      let dotsWrap = parent.querySelector('.vertical-dots');
      if(!dotsWrap){
        dotsWrap = document.createElement('div');
        dotsWrap.className = 'vertical-dots';
        parent.appendChild(dotsWrap);
      }
      dotsWrap.innerHTML = '';

      cards.forEach((c,i)=>{
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'dot';
        b.setAttribute('aria-label','Photo '+(i+1));
        b.addEventListener('click', ()=>{ c.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
        dotsWrap.appendChild(b);
      });
      document.body.classList.add('photos-snap');
      if(parent && parent.classList) parent.classList.add('page-snap-active');

      function updateActiveGlobal(){
        const cy = window.scrollY + window.innerHeight/2;
        let closest = 0; let best = Infinity;
        cards.forEach((c,i)=>{
          const rect = c.getBoundingClientRect();
          const top = window.scrollY + rect.top;
          const center = top + rect.height/2;
          const dist = Math.abs(center - cy);
          if(dist < best){ best = dist; closest = i; }
        });
        const dots = dotsWrap ? Array.from(dotsWrap.children) : [];
        dots.forEach((d,idx)=> d.classList.toggle('active', idx === closest));
      }

      let timer = null;
      window.addEventListener('scroll', ()=>{ clearTimeout(timer); timer = setTimeout(updateActiveGlobal, 80); }, {passive:true});
      window.addEventListener('resize', ()=> { setTimeout(updateActiveGlobal, 120); });
      setTimeout(updateActiveGlobal, 180);

      window.addEventListener('keydown', (e)=>{
        if(['ArrowDown','PageDown'].includes(e.key)){
          e.preventDefault(); window.scrollBy({ top: window.innerHeight * 0.95, behavior: 'smooth' });
        } else if(['ArrowUp','PageUp'].includes(e.key)){
          e.preventDefault(); window.scrollBy({ top: -window.innerHeight * 0.95, behavior: 'smooth' });
        }
      });

      grid.dataset.paged = '1';
    }

    // Page-level snapping (viewport scroll moves between full-page photo cards)
    document.querySelectorAll('.photo-grid.page-snap').forEach(grid => {
      const cards = Array.from(grid.querySelectorAll('.photo-card'));
      const dotsWrap = grid.parentNode.querySelector('.vertical-dots');
      if(dotsWrap){
        dotsWrap.innerHTML = '';
        cards.forEach((c,i)=>{
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'dot';
          b.setAttribute('aria-label', 'Photo '+(i+1));
          b.addEventListener('click', ()=>{ c.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
          dotsWrap.appendChild(b);
        });
      }

      // enable snapping only for this page
      document.body.classList.add('photos-snap');

      function updateActiveGlobal(){
        const cy = window.scrollY + window.innerHeight/2;
        let closest = 0; let best = Infinity;
        cards.forEach((c,i)=>{
          const rect = c.getBoundingClientRect();
          const top = window.scrollY + rect.top;
          const center = top + rect.height/2;
          const dist = Math.abs(center - cy);
          if(dist < best){ best = dist; closest = i; }
        });
        const dots = dotsWrap ? Array.from(dotsWrap.children) : [];
        dots.forEach((d,idx)=> d.classList.toggle('active', idx === closest));
      }

      let timer = null;
      window.addEventListener('scroll', ()=>{ clearTimeout(timer); timer = setTimeout(updateActiveGlobal, 80); }, {passive:true});
      window.addEventListener('resize', ()=> { setTimeout(updateActiveGlobal, 120); });
      setTimeout(updateActiveGlobal, 180);

      // keyboard navigation on window
      window.addEventListener('keydown', (e)=>{
        if(['ArrowDown','PageDown'].includes(e.key)){
          e.preventDefault(); window.scrollBy({ top: window.innerHeight * 0.95, behavior: 'smooth' });
        } else if(['ArrowUp','PageUp'].includes(e.key)){
          e.preventDefault(); window.scrollBy({ top: -window.innerHeight * 0.95, behavior: 'smooth' });
        }
      });
    });

    // Glitter
    // blow-off particle spawn on pointer/tap inside photo container
    function spawnGlitterAt(container, clientX, clientY, count){
      if(!container) return;
      const rect = container.getBoundingClientRect();
      const layer = container.querySelector('.glitter-layer');
      if(!layer) return;
      count = count || 10;
      for(let i=0;i<count;i++){
        const p = document.createElement('span');
        p.className = 'glitter-particle';
        const size = Math.round(4 + Math.random()*8);
        p.style.width = p.style.height = size + 'px';
        p.style.left = (clientX - rect.left) + 'px';
        p.style.top = (clientY - rect.top) + 'px';
        const colors = ['#fff6e0','#ffe8a8','#d4a843'];
        const c = colors[Math.floor(Math.random()*colors.length)];
        p.style.background = `radial-gradient(circle at 30% 30%, #ffffff, ${c})`;
        layer.appendChild(p);
        const angle = Math.random() * Math.PI * 2;
        const dist = 40 + Math.random() * 140;
        const dx = Math.cos(angle) * dist;
        const dy = -(20 + Math.random() * 120);
        const rot = (Math.random() * 360) + 'deg';
        const dur = 700 + Math.random() * 700;
        p.animate([
          { transform: 'translate(0,0) scale(1)', opacity: 1 },
          { transform: `translate(${dx}px, ${dy}px) rotate(${rot}) scale(0.4)`, opacity: 0 }
        ], { duration: dur, easing: 'cubic-bezier(.12,.9,.24,1)' });
        setTimeout(()=> { try{ p.remove(); }catch(e){} }, dur + 120);
      }
    }

    // Attach handlers to each photo container
    document.querySelectorAll('.photo-container').forEach(pc => {
      pc.addEventListener('pointerdown', (ev) => { spawnGlitterAt(pc, ev.clientX, ev.clientY, 12); }, { passive: true });
      pc.addEventListener('touchstart', (ev) => { const t = ev.touches && ev.touches[0]; if(t) spawnGlitterAt(pc, t.clientX, t.clientY, 14); }, { passive: true });
    });

    const form = document.getElementById('wishForm');
    const container = document.getElementById('wishes');
    if(form && container){
      form.addEventListener('submit', e=>{
        e.preventDefault();
        const input = form.querySelector('input[name="wish"]') || form.querySelector('textarea[name="wish"]');
        const text = input && input.value.trim();
        if(!text) return;
        const card = document.createElement('div');
        card.className = 'wish-card';
        card.style.setProperty('--i', document.querySelectorAll('.wish-card').length + 1);
        const p = document.createElement('p'); p.className = 'wish-text'; p.textContent = text;
        card.appendChild(p);
        container.prepend(card);
        // observe the new wish card so it animates into view
        wishObs.observe(card);
        setStagger();
        form.reset();
        if(typeof confetti === 'function') try{ confetti(); }catch(e){}
      });
    }

    // Photo upload preview + size/shape options (support multiple files)
    const photoFileInput = document.getElementById('photoFileInput');
    const photoSizeSelect = document.getElementById('photoSizeSelect');
    const photoShapeSelect = document.getElementById('photoShapeSelect');
    const previewGrid = document.getElementById('uploadPreviewGrid');
    function createPreviewFrame(dataUrl, size, shape){
      const frame = document.createElement('div');
      frame.className = 'preview-frame size-' + size + ' shape-' + shape;
      const img = document.createElement('img');
      img.src = dataUrl;
      frame.appendChild(img);
      return frame;
    }
    function refreshPreviewClasses(){
      if(!previewGrid) return;
      const size = (photoSizeSelect && photoSizeSelect.value) || 'medium';
      const shape = (photoShapeSelect && photoShapeSelect.value) || 'rect';
      Array.from(previewGrid.children).forEach(ch => { ch.className = 'preview-frame size-' + size + ' shape-' + shape; });
    }
    if(photoFileInput){
      photoFileInput.addEventListener('change', e=>{
        const files = Array.from(e.target.files || []);
        if(!previewGrid) return;
        previewGrid.innerHTML = '';
        if(files.length === 0){ previewGrid.style.display = 'none'; return; }
        files.forEach(file => {
          const reader = new FileReader();
          reader.onload = ev => {
            const size = (photoSizeSelect && photoSizeSelect.value) || 'medium';
            const shape = (photoShapeSelect && photoShapeSelect.value) || 'rect';
            const frame = createPreviewFrame(ev.target.result, size, shape);
            previewGrid.appendChild(frame);
          };
          reader.readAsDataURL(file);
        });
        previewGrid.style.display = 'flex';
      },{passive:true});
    }

    // Auto-submit for Beautiful Moments upload on Surprise partial
    const beautifulFileInput = document.getElementById('beautifulFileInput');
    const beautifulForm = document.getElementById('beautifulUploadForm');
    if(beautifulFileInput && beautifulForm){
      beautifulFileInput.addEventListener('change', e=>{
        if((e.target.files || []).length > 0){
          beautifulForm.submit();
        }
      }, {passive:true});
    }

    if(photoSizeSelect) photoSizeSelect.addEventListener('change', refreshPreviewClasses, {passive:true});
    if(photoShapeSelect) photoShapeSelect.addEventListener('change', refreshPreviewClasses, {passive:true});

    // Gallery shape & size controls (applies to displayed photos)
    const shapeBtns = document.querySelectorAll('.shape-btn');
    const sizeBtns = document.querySelectorAll('.size-btn');
    function applyGalleryClasses(shape, size){
      const cards = document.querySelectorAll('.photo-card');
      cards.forEach((c, i)=>{
        c.classList.remove('shape-circle','shape-square','shape-rounded','shape-heart','shape-rect');
        c.classList.remove('size-small','size-medium','size-large','size-full');
        if(shape && shape !== 'rect') c.classList.add('shape-' + shape);
        if(!shape || shape === 'rect') { }
        c.classList.add('size-' + (size || 'medium'));
        const container = c.querySelector('.photo-container');
        if(container){
          const speed = Math.random() > 0.6 ? 'fast' : (Math.random() > 0.4 ? 'slow' : '');
          if(speed) container.setAttribute('data-float-speed', speed);
          container.style.animationDelay = (Math.random()*0.8) + 's';
        }
      });
    }
    shapeBtns.forEach(b=> b.addEventListener('click', e=>{
      const s = b.getAttribute('data-shape');
      shapeBtns.forEach(x=> x.classList.remove('active'));
      b.classList.add('active');
      applyGalleryClasses(s, document.querySelector('.size-btn.active')?.getAttribute('data-size') || 'medium');
    }));
    sizeBtns.forEach(b=> b.addEventListener('click', e=>{
      const sz = b.getAttribute('data-size');
      sizeBtns.forEach(x=> x.classList.remove('active'));
      b.classList.add('active');
      applyGalleryClasses(document.querySelector('.shape-btn.active')?.getAttribute('data-shape') || 'rect', sz);
    }));
    const defaultShape = 'rect';
    const defaultSize = 'medium';
    document.querySelectorAll('.shape-btn').forEach(b=>{ if(b.getAttribute('data-shape')===defaultShape) b.classList.add('active'); });
    document.querySelectorAll('.size-btn').forEach(b=>{ if(b.getAttribute('data-size')===defaultSize) b.classList.add('active'); });
    applyGalleryClasses(defaultShape, defaultSize);

    // Surprise passkey modal handling
    (function(){
      const surpriseBtn = document.getElementById('surpriseBtn');
      const modal = document.getElementById('passModal');
      const input = document.getElementById('passInput');
      const submit = document.getElementById('passSubmit');
      const cancel = document.getElementById('passCancel');
      const error = document.getElementById('passError');
      const card = modal ? modal.querySelector('.pass-modal-card') : null;
      if(!surpriseBtn || !modal || !input || !submit || !cancel) return;

      function openModal(){
        modal.setAttribute('aria-hidden','false');
        input.value = '';
        error.textContent = '';
        setTimeout(()=> input.focus(), 60);
      }
      function closeModal(){
        modal.setAttribute('aria-hidden','true');
        input.value = '';
        error.textContent = '';
      }

      function indicateError(msg){
       if(error) error.textContent = msg || 'Wrong passkey';
        if(card){card.classList.add('shake'); setTimeout(()=> card.classList.remove('shake'), 520); }
        input.focus();
      }

      surpriseBtn.addEventListener('click', (e)=>{ e.preventDefault(); openModal(); });
      cancel.addEventListener('click', (e)=>{ e.preventDefault(); closeModal(); });

      function trySubmit(){
        const val = (input.value||'').trim();
        if(val === '0228'){
          closeModal();
          try{ window.triggerGallery(); }catch(e){ console.error(e); }
        } else {
          indicateError('Incorrect passkey — try again');
        }
      }

      submit.addEventListener('click', (e)=>{ e.preventDefault(); trySubmit(); });
      input.addEventListener('keydown', (e)=>{ if(e.key === 'Enter') { e.preventDefault(); trySubmit(); } if(e.key === 'Escape'){ closeModal(); } });
      modal.addEventListener('pointerdown', (ev)=>{ if(ev.target === modal.querySelector('.pass-modal-backdrop')) closeModal(); });
    })();

    // Zig-zag connectors for flowchart timeline
    (function(){
      const flow = document.querySelector('.flowchart');
      const svg = document.getElementById('flow-svg');
      if(!flow || !svg) return;
      function clearSVG(){ while(svg.firstChild) svg.removeChild(svg.firstChild); }
      function drawConnectors(){
        clearSVG();
        const nodes = Array.from(document.querySelectorAll('.flow-node'));
        if(nodes.length < 2) return;
        const svgRect = svg.getBoundingClientRect();
        svg.setAttribute('viewBox', `0 0 ${svgRect.width} ${svgRect.height}`);
        nodes.forEach((n, i) => {
          if(i === nodes.length - 1) return;
          const a = nodes[i].getBoundingClientRect();
          const b = nodes[i+1].getBoundingClientRect();
          const ax = a.left + a.width/2 - svgRect.left;
          const ay = a.top + a.height/2 - svgRect.top;
          const bx = b.left + b.width/2 - svgRect.left;
          const by = b.top + b.height/2 - svgRect.top;
          const dx = bx - ax;
          const cp1x = ax + dx * 0.35;
          const cp2x = ax + dx * 0.65;
          const verticalOffset = (i % 2 === 0) ? -48 : 48;
          const cp1y = ay + verticalOffset;
          const cp2y = by - verticalOffset;
          const pathData = `M ${ax} ${ay} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${bx} ${by}`;
          const p = document.createElementNS('http://www.w3.org/2000/svg','path');
          p.setAttribute('d', pathData);
          p.setAttribute('fill','none');
          p.setAttribute('class','connector-glow');
          p.style.strokeDasharray = '1000';
          p.style.strokeDashoffset = '1000';
          svg.appendChild(p);
          requestAnimationFrame(()=>{ p.style.transition = 'stroke-dashoffset 900ms ease'; p.style.strokeDashoffset = '0'; });
        });
      }
      const fo = new IntersectionObserver(entries=>{ entries.forEach(en=>{ if(en.isIntersecting){ flow.classList.add('visible'); drawConnectors(); fo.unobserve(flow); } }); }, {threshold: 0.15});
      fo.observe(flow);
      let resizeTimer = null;
      window.addEventListener('resize', ()=>{ clearTimeout(resizeTimer); resizeTimer = setTimeout(drawConnectors, 180); });
    })();
  });
})();
