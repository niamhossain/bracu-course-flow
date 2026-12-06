import React, { useEffect, useRef } from 'react';

/*
 * Falling-dots background.
 *
 * Physics (per dot, time-step normalised to 60fps):
 *   - gravity with linear drag  ->  dv = g - k*v, k = g / terminalSpeed,
 *     so each dot accelerates smoothly and settles at its own terminal velocity
 *   - pointer attraction: a soft pull toward the pointer inside POINTER_RADIUS,
 *     strongest at mid-range and faded out up close so dots never snap onto it.
 *     The vertical part is deliberately weaker than gravity, so dots always
 *     keep falling while they drift sideways toward the pointer.
 *   - horizontal drag so the sideways drift stays smooth
 *   - only dots inside the radius get a line to the pointer (alpha ~ closeness)
 */

const POINTER_RADIUS = 170;
const GRAVITY = 0.03;          // px / frame^2
const PULL = 0.06;             // max attraction accel (px / frame^2)
const VERTICAL_PULL_SCALE = 0.3; // keeps pull weaker than gravity
const SIDE_DRAG = 0.05;        // horizontal damping per frame
const MIN_DOTS = 40;
const MAX_DOTS = 150;
const AREA_PER_DOT = 13000;    // px^2 of screen per dot

function resolveColor(cssVar) {
    const el = document.createElement('span');
    el.style.color = `var(${cssVar})`;
    el.style.display = 'none';
    document.documentElement.appendChild(el);
    const color = getComputedStyle(el).color;
    el.remove();
    return color;
}

export default function FallingDots() {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return undefined;
        const ctx = canvas.getContext('2d');
        if (!ctx) return undefined;

        let w = 0;
        let h = 0;
        let raf = 0;
        let last = performance.now();
        let dots = [];
        const pointer = { x: 0, y: 0, active: false };
        let colors = { dot: 'gray', accent: 'green' };

        const readColors = () => {
            colors = {
                dot: resolveColor('--color-base-content'),
                accent: resolveColor('--color-primary'),
            };
        };

        const makeDot = (spread) => {
            const depth = 0.4 + Math.random() * 0.6; // 0.4 (far) .. 1 (near)
            return {
                x: Math.random() * w,
                y: spread ? Math.random() * h : -Math.random() * 40,
                vx: (Math.random() - 0.5) * 0.15,
                vy: spread ? 0.35 + depth * 0.9 : 0,
                r: 0.8 + depth * 1.4,
                term: 0.35 + depth * 0.9, // terminal speed, px / frame
                depth,
                near: 0,
            };
        };

        const targetCount = () =>
            Math.max(MIN_DOTS, Math.min(MAX_DOTS, Math.round((w * h) / AREA_PER_DOT)));

        const resize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            w = window.innerWidth;
            h = window.innerHeight;
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            const n = targetCount();
            while (dots.length < n) dots.push(makeDot(true));
            if (dots.length > n) dots.length = n;
        };

        const draw = () => {
            ctx.clearRect(0, 0, w, h);

            // Lines first, so dots sit on top of them
            if (pointer.active) {
                ctx.strokeStyle = colors.accent;
                ctx.lineWidth = 1;
                for (let i = 0; i < dots.length; i++) {
                    const d = dots[i];
                    if (d.near > 0) {
                        ctx.globalAlpha = d.near * 0.55;
                        ctx.beginPath();
                        ctx.moveTo(pointer.x, pointer.y);
                        ctx.lineTo(d.x, d.y);
                        ctx.stroke();
                    }
                }
            }

            for (let i = 0; i < dots.length; i++) {
                const d = dots[i];
                if (d.near > 0) {
                    ctx.fillStyle = colors.accent;
                    ctx.globalAlpha = 0.45 + d.near * 0.55;
                } else {
                    ctx.fillStyle = colors.dot;
                    ctx.globalAlpha = 0.28 + d.depth * 0.32;
                }
                ctx.beginPath();
                ctx.arc(d.x, d.y, d.r * (1 + d.near * 0.6), 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
        };

        const step = (now) => {
            const dt = Math.min((now - last) / 16.667, 3);
            last = now;
            const R2 = POINTER_RADIUS * POINTER_RADIUS;
            const sideDamp = Math.pow(1 - SIDE_DRAG, dt);

            for (let i = 0; i < dots.length; i++) {
                const d = dots[i];

                // gravity with drag -> smooth approach to terminal velocity
                d.vy += GRAVITY * (1 - d.vy / d.term) * dt;

                d.near = 0;
                if (pointer.active) {
                    const dx = pointer.x - d.x;
                    const dy = pointer.y - d.y;
                    const dist2 = dx * dx + dy * dy;
                    if (dist2 < R2) {
                        const dist = Math.sqrt(dist2) || 0.001;
                        const t = 1 - dist / POINTER_RADIUS; // 1 at pointer, 0 at edge
                        const soft = Math.min(1, dist / 36);  // fade pull up close
                        const f = PULL * t * t * soft;
                        d.vx += (dx / dist) * f * dt;
                        d.vy += (dy / dist) * f * VERTICAL_PULL_SCALE * dt;
                        d.near = t;
                    }
                }

                d.vx *= sideDamp;
                d.x += d.vx * dt;
                d.y += d.vy * dt;

                if (d.y > h + 10) {
                    d.x = Math.random() * w;
                    d.y = -10;
                    d.vx = 0;
                    d.vy = 0;
                } else if (d.x < -10) d.x = w + 10;
                else if (d.x > w + 10) d.x = -10;
            }

            draw();
            raf = requestAnimationFrame(step);
        };

        const onMove = (e) => {
            pointer.x = e.clientX;
            pointer.y = e.clientY;
            pointer.active = true;
        };
        const onLeaveWindow = (e) => {
            if (!e.relatedTarget) pointer.active = false;
        };
        const onTouchEnd = (e) => {
            if (e.pointerType === 'touch') pointer.active = false;
        };

        readColors();
        resize();
        window.addEventListener('resize', resize);

        const observer = new MutationObserver(() => {
            readColors();
        });
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

        window.addEventListener('pointermove', onMove, { passive: true });
        window.addEventListener('pointerdown', onMove, { passive: true });
        window.addEventListener('pointerup', onTouchEnd, { passive: true });
        window.addEventListener('pointercancel', onTouchEnd, { passive: true });
        window.addEventListener('mouseout', onLeaveWindow);
        raf = requestAnimationFrame(step);

        return () => {
            cancelAnimationFrame(raf);
            observer.disconnect();
            window.removeEventListener('resize', resize);
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerdown', onMove);
            window.removeEventListener('pointerup', onTouchEnd);
            window.removeEventListener('pointercancel', onTouchEnd);
            window.removeEventListener('mouseout', onLeaveWindow);
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="fixed inset-0 z-0 w-full h-full pointer-events-none print:hidden"
        />
    );
}