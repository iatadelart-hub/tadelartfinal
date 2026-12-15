/* Tarjeta «Sigue explorando» del blog: 3 grupos de 3 enlaces de zona.
   Los 9 enlaces ya vienen en el HTML; esto solo cambia el grupo visible. */
(function () {
  'use strict';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('[data-cta-pager]').forEach(function (pager) {
    var pages = Array.prototype.slice.call(pager.querySelectorAll('[data-cta-page]'));
    var controls = pager.querySelector('[data-cta-controls]');
    var prev = pager.querySelector('[data-cta-prev]');
    var more = pager.querySelector('[data-cta-more]');
    var nums = Array.prototype.slice.call(pager.querySelectorAll('[data-cta-goto]'));
    var status = pager.querySelector('[data-cta-status]');
    if (pages.length < 2 || !controls) return;

    var current = 0;
    var animating = false;
    controls.hidden = false;

    function render() {
      pages.forEach(function (page, i) {
        page.hidden = i !== current;
        page.classList.toggle('is-active', i === current);
      });
      nums.forEach(function (num, i) {
        num.classList.toggle('is-active', i === current);
        if (i === current) num.setAttribute('aria-current', 'true');
        else num.removeAttribute('aria-current');
      });
      prev.disabled = current === 0;
      var last = current === pages.length - 1;
      more.innerHTML = last
        ? 'Volver <span aria-hidden="true">&#8635;</span>'
        : 'Ver más <span aria-hidden="true">&#8594;</span>';
      more.setAttribute('aria-label', last ? 'Volver al primer grupo de zonas' : 'Ver más zonas');
      if (status) {
        status.textContent = 'Zonas ' + (current * 3 + 1) + ' a ' + (current * 3 + 3) +
          ' de ' + (pages.length * 3);
      }
    }

    function goTo(next) {
      if (animating || next === current || next < 0 || next >= pages.length) return;
      if (reduceMotion) {
        current = next;
        render();
        return;
      }
      animating = true;
      var leaving = pages[current];
      leaving.classList.add('is-leaving');
      window.setTimeout(function () {
        leaving.classList.remove('is-leaving');
        current = next;
        render();
        var entering = pages[current];
        entering.classList.add('is-entering');
        /* Fuerza el reflow para que la transición de entrada se vea. */
        void entering.offsetWidth;
        entering.classList.remove('is-entering');
        animating = false;
      }, 190);
    }

    prev.addEventListener('click', function () { goTo(current - 1); });
    more.addEventListener('click', function () {
      goTo(current === pages.length - 1 ? 0 : current + 1);
    });
    nums.forEach(function (num, i) {
      num.addEventListener('click', function () { goTo(i); });
    });

    render();
  });
})();
