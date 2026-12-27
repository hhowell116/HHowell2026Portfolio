import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";

import AnimatedBeam from "./AnimatedBeam";

/* Each scene types one command, ticks its steps off, then lights the thing it updated. */
const SCENES = [
  { command: "erp reserve --batch", steps: ["Orders validated", "Stock reserved", "Posted to ERP"], stages: ["Validate", "Reserve", "Post"], color: "#e879f9" },
  { command: "git push origin main", steps: ["Tests passed", "App built and signed", "Sent to scanners"], stages: ["Test", "Build", "Ship"], color: "#96BF48" },
  { command: "run sync --nightly", steps: ["Orders pulled", "Data checked", "Dashboards updated"], stages: ["Pull", "Check", "Load"], color: "#38bdf8" },
  { command: "agent start code-review", steps: ["Changes read", "Issues flagged", "Report ready"], stages: ["Read", "Review", "Report"], color: "#f6821f" },
];
const OUTPUTS = ["ERP System", "Warehouse App", "Dashboards", "AI Agents"];

const TYPE_MS = 55;
const STEP_MS = 750;
const HOLD_MS = 2200;

const DevFlow = () => {
  const reduced = useReducedMotion();
  const [scene, setScene] = useState(0);
  const [typed, setTyped] = useState(0);
  const [done, setDone] = useState(0);

  const boxRef = useRef(null);
  const terminalRef = useRef(null);
  const hubRef = useRef(null);
  const out0 = useRef(null);
  const out1 = useRef(null);
  const out2 = useRef(null);
  const out3 = useRef(null);
  const outRefs = [out0, out1, out2, out3];

  const { command, steps, stages, color } = SCENES[scene];
  const shownTyped = reduced ? command.length : typed;
  const shownDone = reduced ? steps.length : done;

  useEffect(() => {
    if (reduced) return undefined;
    let timer;
    if (typed < command.length) {
      timer = setTimeout(() => setTyped(typed + 1), TYPE_MS);
    } else if (done < steps.length) {
      timer = setTimeout(() => setDone(done + 1), STEP_MS);
    } else {
      timer = setTimeout(() => {
        setTyped(0);
        setDone(0);
        setScene((scene + 1) % SCENES.length);
      }, HOLD_MS);
    }
    return () => clearTimeout(timer);
  }, [reduced, typed, done, scene, command, steps]);

  const running = !reduced && shownTyped === command.length;
  const finished = shownDone === steps.length;

  return (
    <div
      ref={boxRef}
      role='img'
      aria-label='Animation: a command runs in a terminal, passes through three stages, and updates an app'
      className='relative mx-auto flex h-full w-full max-w-6xl items-center justify-center px-6 md:justify-between'
    >
      <AnimatedBeamGroup {...{ boxRef, terminalRef, hubRef, outRefs, scene, running, finished: finished && !reduced, color }} />

      {/* Terminal */}
      <div
        ref={terminalRef}
        aria-hidden='true'
        className='relative z-10 w-full max-w-[400px] overflow-hidden rounded-xl border border-[#915EFF]/40 bg-[#0b0920]/95 shadow-card'
      >
        <div className='flex items-center gap-2 border-b border-white/10 px-4 py-2 sm:py-3'>
          <span className='h-2.5 w-2.5 rounded-full bg-[#ff5f57]' />
          <span className='h-2.5 w-2.5 rounded-full bg-[#febc2e]' />
          <span className='h-2.5 w-2.5 rounded-full bg-[#28c840]' />
        </div>
        <div className='h-[122px] px-4 py-3 [&_*]:!font-mono text-[13px] leading-6 sm:h-[170px] sm:px-5 sm:py-4 sm:text-[15px] sm:leading-8'>
          <p className='whitespace-pre text-white'>
            <span className='text-[#915EFF]'>$ </span>
            {command.slice(0, shownTyped)}
            {!running && !reduced && <span className='animate-pulse text-[#915EFF]'>▋</span>}
          </p>
          {steps.slice(0, shownDone).map((step) => (
            <p key={step} className='text-secondary'>
              <span style={{ color }}>✓ </span>
              {step}
            </p>
          ))}
        </div>
      </div>

      {/* Pipeline stages */}
      <div
        ref={hubRef}
        aria-hidden='true'
        className='relative z-10 hidden w-[130px] flex-col gap-3 rounded-xl border border-white/10 bg-[#0b0920]/95 p-4 md:flex'
      >
        {stages.map((stage, i) => (
          <div
            key={stage}
            className='rounded-md border py-2 text-center text-[14px] transition-colors duration-300'
            style={i < shownDone ? { borderColor: color, color: "#fff", background: `${color}26` } : { borderColor: "#ffffff1a", color: "#aaa6c3" }}
          >
            {stage}
          </div>
        ))}
      </div>

      {/* What it updates */}
      <div aria-hidden='true' className='relative z-10 hidden flex-col gap-4 md:flex'>
        {OUTPUTS.map((name, i) => {
          const lit = reduced || (finished && i === scene);
          const c = SCENES[i].color;
          return (
            <div
              key={name}
              ref={outRefs[i]}
              className='w-[170px] rounded-xl border bg-[#0b0920]/95 px-4 py-3 text-center text-[15px] font-medium transition-all duration-500'
              style={{ borderColor: lit ? c : "#ffffff1a", color: lit ? "#fff" : "#aaa6c3", boxShadow: lit ? `0 0 28px ${c}66` : "none" }}
            >
              {name}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const AnimatedBeamGroup = ({ boxRef, terminalRef, hubRef, outRefs, scene, running, finished, color }) => (
  <div className='absolute inset-0 hidden md:block'>
    <AnimatedBeam containerRef={boxRef} fromRef={terminalRef} toRef={hubRef} active={running} color={color} />
    {outRefs.map((ref, i) => (
      <AnimatedBeam key={OUTPUTS[i]} containerRef={boxRef} fromRef={hubRef} toRef={ref} active={finished && i === scene} color={SCENES[i].color} />
    ))}
  </div>
);

export default DevFlow;
