
import React, { useRef } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";

function ScrollLetter({ letter, index, total, progress }) {
  const start = index / total;
  const end = Math.min(1, start + 1.8 / total);
  const safeEnd = Math.max(start + 0.001, end);

  const opacity = useTransform(progress, [start, safeEnd], [0, 1]);
  const y = useTransform(progress, [start, safeEnd], [24, 0]);
  const blur = useTransform(progress, [start, safeEnd], [6, 0]);
  const filter = useTransform(blur, (value) => `blur(${value}px)`);

  return (
    <motion.span
      className="scroll-letter"
      aria-hidden="true"
      style={{ opacity, y, filter }}
    >
      {letter === " " ? "\u00A0" : letter}
    </motion.span>
  );
}

export default function ScrollText({ text, className = "" }) {
  const ref = useRef(null);
  const reduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 85%", "end 35%"],
  });

  if (reduceMotion) {
    return (
      <span ref={ref} className={`scroll-text ${className}`}>
        {text}
      </span>
    );
  }

  const letters = Array.from(text);

  return (
    <motion.span
      ref={ref}
      className={`scroll-text ${className}`}
      aria-label={text}
    >
      {letters.map((letter, index) => (
        <ScrollLetter
          key={`${index}-${letter}`}
          letter={letter}
          index={index}
          total={letters.length}
          progress={scrollYProgress}
        />
      ))}
    </motion.span>
  );
}
