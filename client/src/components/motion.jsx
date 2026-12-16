// Small, reusable motion primitives built on Motion (Framer Motion).
import { useEffect, useRef, useState } from "react";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";

export const easeOut = [0.22, 1, 0.36, 1];
export const spring = { type: "spring", stiffness: 420, damping: 34 };

/** Fades and lifts its children in when scrolled into view. */
export function Reveal({ as = "div", delay = 0, y = 18, children, className, style, ...rest }) {
  const Tag = motion[as];
  return (
    <Tag
      className={className}
      style={style}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, ease: easeOut, delay }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/** A container whose direct <StaggerItem> children animate in one after another. */
export function Stagger({ as = "div", gap = 0.07, delay = 0, children, className, style, inView = true }) {
  const Tag = motion[as];
  const variants = { hidden: {}, show: { transition: { staggerChildren: gap, delayChildren: delay } } };
  const trigger = inView
    ? { initial: "hidden", whileInView: "show", viewport: { once: true, margin: "-40px" } }
    : { initial: "hidden", animate: "show" };
  return <Tag className={className} style={style} variants={variants} {...trigger}>{children}</Tag>;
}

export const itemVariants = {
  hidden: { opacity: 0, y: 16, scale: 0.98 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: easeOut } },
};

export function StaggerItem({ as = "div", children, className, style, ...rest }) {
  const Tag = motion[as];
  return <Tag className={className} style={style} variants={itemVariants} {...rest}>{children}</Tag>;
}

/** Counts up to `value` once visible. Non-numeric parts (like "%") are kept as a suffix. */
export function CountUp({ value, duration = 1.1 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const match = String(value).match(/^(-?\d+(?:\.\d+)?)(.*)$/);
  const target = match ? Number(match[1]) : null;
  const suffix = match ? match[2] : "";
  const [shown, setShown] = useState(reduce || target === null ? target : 0);

  useEffect(() => {
    if (!inView || target === null) return undefined;
    if (reduce) { setShown(target); return undefined; }
    const controls = animate(0, target, { duration, ease: easeOut, onUpdate: (v) => setShown(Math.round(v)) });
    return () => controls.stop();
  }, [inView, target, duration, reduce]);

  if (target === null) return <span ref={ref}>{value}</span>;
  return <span ref={ref}>{shown}{suffix}</span>;
}

/** Tilts its content in 3D toward the pointer. */
export function Tilt({ children, max = 8, className, style }) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0.5);
  const y = useMotionValue(0.5);
  const sx = useSpring(x, { stiffness: 180, damping: 18 });
  const sy = useSpring(y, { stiffness: 180, damping: 18 });
  const rotateY = useTransform(sx, [0, 1], [-max, max]);
  const rotateX = useTransform(sy, [0, 1], [max, -max]);

  function onMove(e) {
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left) / r.width);
    y.set((e.clientY - r.top) / r.height);
  }
  function reset() { x.set(0.5); y.set(0.5); }

  return (
    <motion.div
      className={className}
      style={{ ...style, perspective: 1000, transformStyle: "preserve-3d", rotateX: reduce ? 0 : rotateX, rotateY: reduce ? 0 : rotateY }}
      onPointerMove={reduce ? undefined : onMove}
      onPointerLeave={reset}
    >
      {children}
    </motion.div>
  );
}

/** An endless horizontal ticker. Children are rendered twice for a seamless loop. */
export function Marquee({ children, duration = 30, className }) {
  const reduce = useReducedMotion();
  return (
    <div className={`marquee ${className ?? ""}`}>
      <motion.div
        className="marquee-track"
        animate={reduce ? undefined : { x: ["0%", "-50%"] }}
        transition={{ duration, ease: "linear", repeat: Infinity }}
      >
        {children}
        <span aria-hidden="true" style={{ display: "contents" }}>{children}</span>
      </motion.div>
    </div>
  );
}

/** Splits a string into words that rise in one after another. */
export function WordReveal({ text, delay = 0, className }) {
  const words = text.split(" ");
  return (
    <span className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} aria-hidden="true" style={{ display: "inline-block", overflow: "hidden", verticalAlign: "top", paddingBottom: "0.08em" }}>
          <motion.span
            style={{ display: "inline-block" }}
            initial={{ y: "110%" }}
            animate={{ y: 0 }}
            transition={{ duration: 0.7, ease: easeOut, delay: delay + i * 0.06 }}
          >
            {w}{i < words.length - 1 ? " " : ""}
          </motion.span>
        </span>
      ))}
    </span>
  );
}
