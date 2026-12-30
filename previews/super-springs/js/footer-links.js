(() => {
  function showTarget() {
    const target = document.getElementById(location.hash.slice(1));
    if (!target) return;
    if (target.dataset.productPanel) {
      document.querySelectorAll('[data-product-panel]').forEach(panel =>
        panel.classList.toggle('is-active', panel === target));
      document.querySelectorAll('.product-index-item').forEach(item =>
        item.classList.toggle('active', item.dataset.product === target.dataset.productPanel));
    } else if (!['quality', 'industries', 'locations'].includes(target.id)) return;
    requestAnimationFrame(() => {
      const scroll = window.productScroll || window.sectionScroll;
      if (scroll && document.documentElement.classList.contains('has-scroll-smooth')) {
        scroll.update();
        scroll.scrollTo(target, {offset: -85, duration: 450});
      } else {
        target.style.scrollMarginTop = '85px';
        target.scrollIntoView();
      }
    });
  }
  window.addEventListener('load', showTarget);
  window.addEventListener('hashchange', showTarget);
  document.querySelectorAll('.footer a').forEach(link => {
    link.addEventListener('click', event => {
      if (link.hash && link.href === location.href && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        showTarget();
      }
    });
  });
})();
