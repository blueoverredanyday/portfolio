(() => {
    // Native autoscroll remains available when the browser owns the scrollbar.
    const container = document.querySelector('[data-scroll-container]');
    if (!container) return;

    document.addEventListener('mousedown', event => {
        if (event.button !== 1 || event.defaultPrevented ||
            !document.documentElement.classList.contains('has-scroll-smooth') ||
            event.target.closest('a,button,input,textarea,select,label,[contenteditable],.c-scrollbar')) return;

        event.preventDefault();
        const origin = event.clientY;
        const marker = document.createElement('div');
        marker.setAttribute('aria-hidden', 'true');
        marker.textContent = '↕';
        marker.style.cssText = 'position:fixed;z-index:2147483647;pointer-events:none;transform:translate(-50%,-50%);background:white;color:#171819;border:1px solid #555;border-radius:50%;width:30px;height:30px;text-align:center;font:22px/28px Arial;box-shadow:0 1px 6px #0003';
        marker.style.left = event.clientX + 'px';
        marker.style.top = origin + 'px';
        document.body.append(marker);
        const listeners = new AbortController();
        const options = { capture: true, signal: listeners.signal };
        const oldCursor = document.body.style.cursor;
        document.body.style.cursor = 'all-scroll';
        let distance = 0;
        let dragged = false;
        let frame;
        let last = performance.now();

        function stop() {
            listeners.abort();
            cancelAnimationFrame(frame);
            marker.remove();
            document.body.style.cursor = oldCursor;
        }

        function tick(now) {
            const elapsed = Math.min(40, now - last);
            last = now;
            // Feed the same smoothing pipeline as the wheel, with a neutral zone.
            const speed = Math.min(3, Math.max(0, Math.abs(distance) - 8) ** 1.4 / 800);
            if (speed) {
                const deltaY = Math.sign(distance) * speed * elapsed;
                const wheel = new WheelEvent('wheel', { deltaY });
                // Locomotive reads the legacy property first, with the opposite sign.
                Object.defineProperty(wheel, 'wheelDeltaY', { value: -deltaY });
                container.dispatchEvent(wheel);
            }
            frame = requestAnimationFrame(tick);
        }

        window.addEventListener('mousemove', e => {
            distance = e.clientY - origin;
            if (Math.abs(distance) > 8) dragged = true;
        }, options);
        window.addEventListener('mouseup', e => {
            if (e.button === 1 && dragged) stop();
        }, options);
        window.addEventListener('mousedown', e => {
            stop();
            e.preventDefault();
            e.stopPropagation();
        }, options);
        for (const name of ['blur', 'pagehide', 'keydown', 'wheel', 'touchstart']) {
            window.addEventListener(name, e => { if (e.isTrusted) stop(); }, options);
        }
        frame = requestAnimationFrame(tick);
    });
})();
