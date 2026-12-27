/*
 * Adapted from Magic UI's AnimatedBeam (https://github.com/magicuidesign/magicui)
 * MIT License, Copyright (c) Magic UI
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this software and
 * associated documentation files (the "Software"), to deal in the Software without restriction,
 * including without limitation the rights to use, copy, modify, merge, publish, distribute,
 * sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all copies or
 * substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT
 * NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
 * DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 */
import { useEffect, useId, useState } from "react";
import { motion } from "framer-motion";

const AnimatedBeam = ({ containerRef, fromRef, toRef, active, color = "#915EFF", duration = 1.8 }) => {
  const id = useId();
  const [box, setBox] = useState({ w: 0, h: 0, d: "" });

  useEffect(() => {
    const update = () => {
      if (!containerRef.current || !fromRef.current || !toRef.current) return;
      const c = containerRef.current.getBoundingClientRect();
      const a = fromRef.current.getBoundingClientRect();
      const b = toRef.current.getBoundingClientRect();
      const x1 = a.right - c.left;
      const y1 = a.top - c.top + a.height / 2;
      const x2 = b.left - c.left;
      const y2 = b.top - c.top + b.height / 2;
      const mx = (x1 + x2) / 2;
      // A perfectly flat path has no height, and an SVG stroke gradient needs some.
      const bend = Math.abs(y1 - y2) < 1 ? 0.5 : 0;
      setBox({ w: c.width, h: c.height, d: `M ${x1},${y1} C ${mx},${y1} ${mx},${y2} ${x2},${y2 + bend}` });
    };
    const observer = new ResizeObserver(update);
    observer.observe(containerRef.current);
    update();
    return () => observer.disconnect();
  }, [containerRef, fromRef, toRef]);

  return (
    <svg
      aria-hidden='true'
      fill='none'
      width={box.w}
      height={box.h}
      viewBox={`0 0 ${box.w} ${box.h}`}
      className='pointer-events-none absolute left-0 top-0'
    >
      <path d={box.d} stroke={color} strokeWidth='2' strokeOpacity={active ? 0.4 : 0.18} strokeLinecap='round' />
      {active && (
        <>
          <path d={box.d} stroke={`url(#${id})`} strokeWidth='3' strokeLinecap='round' />
          <defs>
            <motion.linearGradient
              id={id}
              gradientUnits='userSpaceOnUse'
              initial={{ x1: "0%", x2: "0%", y1: "0%", y2: "0%" }}
              animate={{ x1: ["10%", "110%"], x2: ["0%", "100%"], y1: ["0%", "0%"], y2: ["0%", "0%"] }}
              transition={{ duration, ease: "linear", repeat: Infinity }}
            >
              <stop stopColor={color} stopOpacity='0' />
              <stop stopColor={color} />
              <stop offset='32.5%' stopColor='#ffffff' />
              <stop offset='100%' stopColor='#ffffff' stopOpacity='0' />
            </motion.linearGradient>
          </defs>
        </>
      )}
    </svg>
  );
};

export default AnimatedBeam;
