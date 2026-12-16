import React, { useEffect, useRef } from 'react';

export default function FallingDots() {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        let animationFrameId;
        let width = (canvas.width = window.innerWidth);
        let height = (canvas.height = window.innerHeight);

        const mouse = { x: null, y: null, active: false };
        const count = Math.min(38, Math.max(16, Math.floor((width * height) / 52000)));

        const dots = Array.from({ length: count }, () => ({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 0.25,
            vy: 0.25 + Math.random() * 0.45,
            r: 1.5 + Math.random() * 1.5,
        }));

        const handleResize = () => {
            width = canvas.width = window.innerWidth;
            height = canvas.height = window.innerHeight;
        };

        const handleMouseMove = (e) => {
            mouse.x = e.clientX;
            mouse.y = e.clientY;
            mouse.active = true;
        };

        const handleMouseLeave = () => {
            mouse.active = false;
        };

        window.addEventListener('resize', handleResize);
        window.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseleave', handleMouseLeave);

        const draw = () => {
            ctx.clearRect(0, 0, width, height);
            const dotColor =
                getComputedStyle(document.documentElement).getPropertyValue('--dot-color').trim() ||
                'rgba(22, 163, 74, 0.3)';

            const maxDist = 200;

            for (let i = 0; i < dots.length; i += 1) {
                const d = dots[i];
                let dist = null;

                if (!reducedMotion) {
                    if (mouse.active && mouse.x !== null && mouse.y !== null) {
                        const dx = mouse.x - d.x;
                        const dy = mouse.y - d.y;
                        const distSq = dx * dx + dy * dy;
                        if (distSq < maxDist * maxDist) {
                            dist = Math.sqrt(distSq) || 1;
                            const pull = (1 - dist / maxDist) * 0.08;
                            d.vx += (dx / dist) * pull;
                            d.vy += (dy / dist) * pull;
                        }
                    }

                    d.vx *= 0.96;
                    d.vy = d.vy * 0.96 + 0.015;
                    d.vy = Math.min(1.3, Math.max(-1.1, d.vy));

                    d.x += d.vx;
                    d.y += d.vy;

                    if (d.y > height + 10) {
                        d.y = -10;
                        d.x = Math.random() * width;
                        d.vy = 0.25 + Math.random() * 0.45;
                        d.vx = (Math.random() - 0.5) * 0.25;
                    } else if (d.y < -15) {
                        d.y = height + 8;
                    }

                    if (d.x < -15) d.x = width + 12;
                    if (d.x > width + 15) d.x = -12;
                }

                if (
                    !reducedMotion &&
                    mouse.active &&
                    mouse.x !== null &&
                    mouse.y !== null &&
                    dist !== null
                ) {
                    ctx.save();
                    ctx.beginPath();
                    ctx.moveTo(d.x, d.y);
                    ctx.lineTo(mouse.x, mouse.y);
                    ctx.strokeStyle = dotColor;
                    ctx.globalAlpha = Math.max(0.15, Math.min(0.7, (1 - dist / maxDist) * 0.7));
                    ctx.lineWidth = 1;
                    ctx.stroke();
                    ctx.restore();
                }

                ctx.beginPath();
                ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
                ctx.fillStyle = dotColor;
                ctx.fill();
            }

            if (!reducedMotion) {
                animationFrameId = window.requestAnimationFrame(draw);
            }
        };

        draw();

        return () => {
            window.removeEventListener('resize', handleResize);
            window.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseleave', handleMouseLeave);
            if (animationFrameId) window.cancelAnimationFrame(animationFrameId);
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="print:hidden fixed inset-0 z-0 pointer-events-none"
        />
    );
}