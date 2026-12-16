document.addEventListener('DOMContentLoaded', () => {
  
  /* 1. SCROLL-DRIVEN PROGRESS BAR & PREDICTIVE HEADER */
  const progressBar = document.querySelector('.progress-bar');
  const header = document.querySelector('header');
  
  const handleScrollEffects = () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const scrollHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    
    // Mathematically link top progress bar width to scroll position
    if (scrollHeight > 0 && progressBar) {
      const progressPercent = (scrollTop / scrollHeight) * 100;
      progressBar.style.width = `${progressPercent}%`;
    }
    
    // Predictive header glassmorphism transition
    if (header) {
      if (scrollTop > 50) {
        header.classList.add('scrolled');
      } else {
        header.classList.remove('scrolled');
      }
    }
  };

  window.addEventListener('scroll', handleScrollEffects);
  handleScrollEffects(); // run once on load

  /* 2. MOBILE NAVIGATION HAMBURGER MENU */
  const menuToggle = document.querySelector('.menu-toggle');
  const navMenu = document.querySelector('.nav-menu');
  
  if (menuToggle && navMenu) {
    const openMenu = () => {
      menuToggle.classList.add('active');
      navMenu.classList.add('active');
      document.body.classList.add('menu-open');
    };
    const closeMenu = () => {
      menuToggle.classList.remove('active');
      navMenu.classList.remove('active');
      document.body.classList.remove('menu-open');
    };
    const toggleMenu = (e) => {
      e.stopPropagation();
      if (navMenu.classList.contains('active')) {
        closeMenu();
      } else {
        openMenu();
      }
    };

    menuToggle.addEventListener('click', toggleMenu);

    // Close menu when a link is clicked
    navMenu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => closeMenu());
    });

    // Close menu when clicking/tapping on the overlay (outside the menu panel)
    document.addEventListener('click', (e) => {
      if (!navMenu.classList.contains('active')) return;
      // If click is outside navMenu AND outside menuToggle, close it
      if (!navMenu.contains(e.target) && !menuToggle.contains(e.target)) {
        closeMenu();
      }
    });

    // Close menu when pressing Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMenu();
    });

    // Ensure menu is closed on resize to desktop
    window.addEventListener('resize', () => {
      if (window.innerWidth > 768) closeMenu();
    });
  }

  /* 3. SCROLLYTELLING PINNED DIAPOSITIVES */
  const scrollyContainer = document.querySelector('.scrolly-container');
  if (scrollyContainer) {
    const slides = scrollyContainer.querySelectorAll('.scrolly-slide');
    const numSlides = slides.length;

    /* CONGELAR EL CONTENEDOR EN PÍXELES (anti-saltos Firefox iOS):
       Firefox iOS redimensiona el VIEWPORT DE LAYOUT con su barra, así que
       vh/svh/lvh miden todos lo mismo y cambian con ella: el contenedor
       400svh cambia ~368 px de golpe y la página salta. En Safari el layout
       no se toca y por eso no salta. Congelando el contenedor en px una sola
       vez al cargar, nada cambia de tamaño con la barra y el bucle muere.
       El héroe (.scrolly-sticky) se deja en 100lvh: llena el viewport
       visible y que cambie con la barra está bien, porque no mueve nada
       debajo del contenedor. Solo se recalcula si cambia el ANCHO
       (giro de pantalla); un cambio solo de altura (la barra) se ignora. */
    let lastWidth = document.documentElement.clientWidth;
    const lockScrollyHeights = () => {
      scrollyContainer.style.height = '';
      const h = Math.round(scrollyContainer.getBoundingClientRect().height);
      if (h > 0) scrollyContainer.style.height = h + 'px';
    };
    lockScrollyHeights();
    let lockRaf = null;
    window.addEventListener('resize', () => {
      if (document.documentElement.clientWidth === lastWidth) return; // solo cambia la altura (barra) -> ignorar
      lastWidth = document.documentElement.clientWidth;
      cancelAnimationFrame(lockRaf);
      lockRaf = requestAnimationFrame(() => requestAnimationFrame(lockScrollyHeights));
    }, { passive: true });

    const updateScrollytelling = () => {
      const containerTop = scrollyContainer.offsetTop;
      const containerHeight = scrollyContainer.offsetHeight;
      const scrollTop = window.scrollY;

      // Cada diapositiva ocupa containerHeight / (numSlides + 1) de recorrido:
      // los límites no dependen de la altura de la ventana, así que la
      // barra del navegador ya no mueve el cambio de diapositiva.
      // Son numSlides + 1 tramos: la última diapositiva queda activa en los
      // dos últimos tramos, así se ve entera una pantalla completa antes de
      // que la página siga bajando.
      if (containerHeight <= 0) return;

      // Calculate relative progress (0 to 1) inside scrollytelling container
      let progress = (scrollTop - containerTop) / containerHeight;
      progress = Math.max(0, Math.min(1, progress));

      // Determine active slide index (la última se mantiene en el tramo final)
      let activeIndex = Math.floor(progress * (numSlides + 1));
      if (activeIndex >= numSlides) activeIndex = numSlides - 1;

      slides.forEach((slide, idx) => {
        if (idx === activeIndex) {
          slide.classList.add('active');
          
          // Apply extra physical movement on-scroll internally to make it dynamic
          const slideProgress = Math.max(0, Math.min(1, (progress * (numSlides + 1)) - idx)); // 0 to 1 within this slide
          const content = slide.querySelector('.slide-content');
          
          // Subtle zoom effect on scroll for a premium feel, avoiding any spatial displacement
          const scale = 1.05 - (0.05 * Math.max(0, Math.min(1, slideProgress)));
          slide.style.transform = `scale(${scale})`;
        } else {
          slide.classList.remove('active');
          slide.style.transform = '';
        }
      });
    };

    window.addEventListener('scroll', updateScrollytelling);
    window.addEventListener('resize', updateScrollytelling);
    updateScrollytelling(); // run once on load
  }

  /* 4. INTERACTIVE BEFORE-AFTER SLIDER */
  const sliders = document.querySelectorAll('.before-after-container');
  
  sliders.forEach(slider => {
    const afterImg = slider.querySelector('.image-after');
    const handle = slider.querySelector('.slider-handle');
    let isDragging = false;

    const setPosition = (clientX) => {
      const rect = slider.getBoundingClientRect();
      const positionX = clientX - rect.left;
      let percentage = (positionX / rect.width) * 100;
      
      // Keep boundaries between 0% and 100%
      percentage = Math.max(0, Math.min(100, percentage));
      
      // Update clip-path and handle position
      afterImg.style.clipPath = `polygon(0 0, ${percentage}% 0, ${percentage}% 100%, 0 100%)`;
      handle.style.left = `${percentage}%`;
    };

    // Mouse events
    handle.addEventListener('mousedown', (e) => {
      isDragging = true;
      e.preventDefault();
    });

    window.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      setPosition(e.clientX);
    });

    window.addEventListener('mouseup', () => {
      isDragging = false;
    });

    // Touch events for mobile responsiveness
    handle.addEventListener('touchstart', (e) => {
      isDragging = true;
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
      if (!isDragging) return;
      if (e.touches.length > 0) {
        setPosition(e.touches[0].clientX);
      }
    });

    window.addEventListener('touchend', () => {
      isDragging = false;
    });

    // Support clicking on the container to move the slider
    slider.addEventListener('click', (e) => {
      if (e.target !== handle && !handle.contains(e.target)) {
        setPosition(e.clientX);
      }
    });
  });

  /* 5. FORM GOOGLE CONNECTION & POPUPS */
  // Create hidden iframe for Google Forms submission
  const iframe = document.createElement('iframe');
  iframe.name = 'gform_iframe';
  iframe.id = 'gform_iframe';
  iframe.style.display = 'none';
  document.body.appendChild(iframe);

  // Helper to add the mandatory privacy checkbox dynamically
  const addPrivacyCheckbox = (form) => {
    // If form already has any checkbox, do NOT add another one
    if (form.querySelector('input[type="checkbox"]')) {
      return;
    }
    
    const wrapper = document.createElement('div');
    wrapper.className = 'privacy-checkbox-wrapper';
    wrapper.style.display = 'flex';
    wrapper.style.alignItems = 'flex-start';
    wrapper.style.gap = '8px';
    wrapper.style.marginTop = '12px';
    wrapper.style.marginBottom = '15px';
    wrapper.style.textAlign = 'left';
    
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.required = true;
    checkbox.id = 'privacy_' + Math.random().toString(36).substr(2, 9);
    checkbox.style.width = 'auto';
    checkbox.style.marginTop = '4px';
    checkbox.style.cursor = 'pointer';
    
    const label = document.createElement('label');
    label.htmlFor = checkbox.id;
    label.innerText = 'usaremos estos datos únicamente para ponernos en contacto por los servicios interesados.';
    label.style.fontSize = '11px';
    label.style.color = '#ccc';
    label.style.lineHeight = '1.3';
    label.style.cursor = 'pointer';
    
    wrapper.appendChild(checkbox);
    wrapper.appendChild(label);
    
    const submitBtn = form.querySelector('button[type="submit"], button:not([type="button"])');
    if (submitBtn) {
      form.insertBefore(wrapper, submitBtn);
    } else {
      form.appendChild(wrapper);
    }
  };

  // Helper to show custom popup modals
  const showCustomModal = (message, isDownload = false) => {
    const existing = document.querySelector('.custom-modal-overlay');
    if (existing) existing.remove();
    
    const overlay = document.createElement('div');
    overlay.className = 'custom-modal-overlay';
    
    const content = document.createElement('div');
    content.className = 'custom-modal-content';
    
    const closeBtn = document.createElement('button');
    closeBtn.className = 'custom-modal-close';
    closeBtn.innerHTML = '&times;';
    closeBtn.setAttribute('aria-label', 'Cerrar');
    closeBtn.onclick = () => {
      overlay.classList.remove('active');
      setTimeout(() => overlay.remove(), 400);
    };
    
    content.appendChild(closeBtn);
    
    if (isDownload) {
      const title = document.createElement('h3');
      title.innerText = 'Descargar PDF';
      title.style.fontSize = '22px';
      title.style.color = 'var(--gold)';
      title.style.fontFamily = 'var(--font-subtitle)';
      title.style.textTransform = 'uppercase';
      title.style.marginBottom = '15px';
      content.appendChild(title);
      
      const desc = document.createElement('p');
      desc.innerText = 'Tu Guía de Precios de Reformas 2027 en Madrid está lista para descargar.';
      desc.style.color = '#ddd';
      desc.style.fontSize = '15px';
      desc.style.marginBottom = '25px';
      desc.style.lineHeight = '1.4';
      content.appendChild(desc);
      
      const btn = document.createElement('a');
      btn.className = 'custom-modal-btn';
      btn.innerText = 'Descargar PDF';
      btn.href = 'Guia-de-Precios-2027-Madrid.pdf';
      btn.download = 'Guia-de-Precios-2027-Madrid.pdf';
      btn.style.background = 'var(--gold)';
      btn.style.color = '#0a0a0a';
      btn.style.fontWeight = 'bold';
      btn.style.padding = '14px 32px';
      btn.style.fontSize = '15px';
      btn.style.borderRadius = '4px';
      btn.style.textDecoration = 'none';
      btn.style.display = 'inline-block';
      btn.style.textTransform = 'uppercase';
      btn.style.boxShadow = '0 4px 15px rgba(212, 175, 55, 0.4)';
      btn.style.border = 'none';
      
      btn.onclick = () => {
        // Direct download trigger
        const a = document.createElement('a');
        a.href = 'Guia-de-Precios-2027-Madrid.pdf';
        a.download = 'Guia-de-Precios-2027-Madrid.pdf';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        setTimeout(() => {
          overlay.classList.remove('active');
          setTimeout(() => overlay.remove(), 400);
        }, 800);
      };
      content.appendChild(btn);
    } else {
      const msg = document.createElement('div');
      msg.className = 'custom-modal-message';
      msg.innerText = message;
      content.appendChild(msg);
      
      const btn = document.createElement('button');
      btn.className = 'custom-modal-btn';
      btn.innerText = 'Aceptar';
      btn.onclick = () => {
        overlay.classList.remove('active');
        setTimeout(() => overlay.remove(), 400);
      };
      content.appendChild(btn);
    }
    
    overlay.appendChild(content);
    document.body.appendChild(overlay);
    
    setTimeout(() => {
      overlay.classList.add('active');
    }, 50);
  };

  // Configure form mappings & behaviors
  const formsList = document.querySelectorAll('form');
  formsList.forEach(form => {
    let formType = '';
    
    if (form.classList.contains('lead-form')) {
      formType = 'lead';
      form.action = 'https://docs.google.com/forms/d/e/1FAIpQLScXt4YYgjvcWYlt4nP8-fJCvJEfRSDcsytKSW5V4inzsGYkbQ/formResponse';
      
      const textInput = form.querySelector('input[type="text"]');
      if (textInput) {
        textInput.name = 'entry.997645229';
        textInput.required = true;
      }
    } 
    else if (form.querySelector('#join-role')) {
      formType = 'candidate';
      form.action = 'https://docs.google.com/forms/d/e/1FAIpQLSdJ7-wEVBYvUNSLGJ0AHi_LcQ_sVFAh_D1w2tN2s8aBhQJrlg/formResponse';
      
      const name = form.querySelector('#join-name');
      if (name) { name.name = 'entry.1652273970'; name.required = true; }
      
      const contact = form.querySelector('#join-contact');
      if (contact) { contact.name = 'entry.1535491410'; contact.required = true; }
      
      const role = form.querySelector('#join-role');
      if (role) { role.name = 'entry.262148178'; role.required = true; }
      
      const msg = form.querySelector('#join-msg');
      if (msg) { msg.name = 'entry.1969336787'; msg.required = true; }
    } 
    else if (form.querySelector('#c-budget')) {
      formType = 'contact_page';
      form.action = 'https://docs.google.com/forms/d/e/1FAIpQLSfqmsBPKdG0KJbKLL_vSh1Z_tnLBV63Vd6gtk3wDcNzq8o84g/formResponse';
      
      const name = form.querySelector('#c-name');
      if (name) { name.name = 'entry.1079688453'; name.required = true; }
      
      const phone = form.querySelector('#c-phone');
      if (phone) { phone.name = 'entry.672232064'; phone.required = true; }
      
      const email = form.querySelector('#c-email');
      if (email) { email.name = 'entry.681741124'; }
      
      const budget = form.querySelector('#c-budget');
      if (budget) { budget.name = 'entry.88726842'; }
      
      const msg = form.querySelector('#c-msg');
      if (msg) { msg.name = 'entry.629796201'; }
    } 
    else {
      formType = 'contact_section';
      form.action = 'https://docs.google.com/forms/d/e/1FAIpQLSfaS3fzk3zd5_e_cB5tNKd2u6xI4JSUDDFXEXC9MZASKewlMg/formResponse';
      
      const nameInput = form.querySelector('input[id*="name"], input[placeholder*="Juan"]');
      if (nameInput) {
        nameInput.name = 'entry.1731645459';
        nameInput.required = true;
      }
      
      const contactInput = form.querySelector('input[id*="contact"], input[placeholder*="juan@email.com"], input[placeholder*="600000000"]');
      if (contactInput) {
        contactInput.name = 'entry.732917638';
        contactInput.required = true;
      }
      
      const typeSelect = form.querySelector('select');
      if (typeSelect) {
        typeSelect.name = 'entry.714157714';
        typeSelect.required = true;
      }
      
      const msgTextarea = form.querySelector('textarea');
      if (msgTextarea) {
        msgTextarea.name = 'entry.1615714854';
      }
    }
    
    form.method = 'POST';
    form.target = 'gform_iframe';
    // Anti-spam sencillo: guardar cuando se cargó el formulario
    form.dataset.loadedAt = Date.now().toString();
    
    // Add privacy checkbox
    addPrivacyCheckbox(form);
    
    // Handle submission event
    form.addEventListener('submit', (e) => {
      // Anti-spam: si se envía en menos de 3 segundos, es un bot. No enviar.
      if (Date.now() - parseInt(form.dataset.loadedAt || '0', 10) < 3000) {
        e.preventDefault();
        return;
      }
      if (formType === 'lead') {
        showCustomModal('', true);
      } 
      else if (formType === 'candidate') {
        showCustomModal('Gracias por ponerte en contacto con nosotros, puedes adjuntar tu CV a nuestro WhatsApp.');
      } 
      else {
        showCustomModal('Gracias por ponerte en contacto con nosotros en menos de 24h nos pondremos en contacto contigo.');
      }
      
      // Reset form after short delay
      setTimeout(() => {
        form.reset();
      }, 500);
    });
  });
  
});
