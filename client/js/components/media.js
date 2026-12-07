// Decorative looping product films (muted, hidden from screen readers).
// The poster is shown first, and stays for visitors who prefer reduced motion.
export const ambientVideo = (name, { w = 600, h = 676 } = {}) =>
    `<video src="/assets/video/${name}.mp4" poster="/assets/images/${name}-poster.jpg" width="${w}" height="${h}"
        muted loop playsinline autoplay preload="metadata" aria-hidden="true" tabindex="-1" data-ambient></video>`;

export function settleAmbientVideos(root) {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.querySelectorAll('video[data-ambient]').forEach((v) => {
        if (still) { v.removeAttribute('autoplay'); v.pause(); return; }
        v.play().catch(() => { /* autoplay blocked: the poster stays */ });
    });
}

// Hanging drips for the "liquid" bands: purely decorative spans styled in theme.css.
export const drips = (n = 7) =>
    `<span class="drips" aria-hidden="true">${'<span class="drip"></span>'.repeat(n)}</span>`;
