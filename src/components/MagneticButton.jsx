/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';

export default function MagneticButton({
  children,
  className = '',
  onClick,
  id,
  type = 'button',
  disabled = false,
}) {
  const ref = useRef(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const rafRef = useRef(null);

  const [isTouchDevice] = useState(() => {
    if (typeof window === 'undefined') return false;
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.matchMedia('(hover: none)').matches;
  });

  if (isTouchDevice) {
    return (
      <button
        ref={ref}
        id={id}
        type={type}
        disabled={disabled}
        onClick={onClick}
        className={`relative inline-flex justify-center items-center font-button text-sm tracking-wider uppercase py-3 px-6 rounded-lg font-semibold transition-transform duration-100 active:scale-95 text-pine-text-heading bg-pine-btn border border-pine-border shadow-lg disabled:opacity-50 disabled:pointer-events-none ${className}`}
      >
        <span className="relative z-10 pointer-events-none">{children}</span>
      </button>
    );
  }

  const handleMouseMove = (e) => {
    if (!ref.current || disabled || window.matchMedia('(hover: none)').matches) return;

    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }

    const clientX = e.clientX;
    const clientY = e.clientY;

    rafRef.current = requestAnimationFrame(() => {
      if (!ref.current) return;
      const { left, top, width, height } = ref.current.getBoundingClientRect();
      const centerX = left + width / 2;
      const centerY = top + height / 2;
      const offsetX = clientX - centerX;
      const offsetY = clientY - centerY;
      const factor = 0.18;
      setPosition({ x: offsetX * factor, y: offsetY * factor });
    });
  };

  const handleMouseLeave = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }
    setPosition({ x: 0, y: 0 });
  };

  return (
    <motion.button
      ref={ref}
      id={id}
      type={type}
      disabled={disabled}
      className={`relative justify-center items-center font-button text-sm tracking-wider uppercase py-3 px-6 rounded-lg font-semibold transition-all duration-300 transform active:scale-95 text-pine-text-heading bg-pine-btn border border-pine-border hover:bg-pine-btn-hover hover:border-pine-btn shadow-lg disabled:opacity-50 disabled:pointer-events-none ${className}`}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      animate={{ x: position.x, y: position.y }}
      transition={{ type: 'spring', stiffness: 150, damping: 15, mass: 0.1 }}
    >
      <span className="relative z-10 pointer-events-none">{children}</span>
    </motion.button>
  );
}
