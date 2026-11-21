import { motion } from 'framer-motion';

const CLOUDS = [
{ top: '8%', left: '6%', scale: 1, duration: 90 },
{ top: '18%', left: '58%', scale: 0.7, duration: 120 },
{ top: '42%', left: '82%', scale: 0.85, duration: 100 },
{ top: '64%', left: '20%', scale: 0.6, duration: 140 }];


export function SkyClouds({ animate }: {animate: boolean;}) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {CLOUDS.map((c, i) =>
      <motion.div
        key={i}
        className="absolute"
        style={{ top: c.top, left: c.left, scale: c.scale }}
        animate={animate ? { x: [0, 80, 0] } : undefined}
        transition={animate ? { duration: c.duration, repeat: Infinity, ease: 'linear' } : undefined}>
        
          <div className="relative h-16 w-48 opacity-80">
            <div className="absolute bottom-0 left-0 h-8 w-48 rounded-md bg-white" />
            <div className="absolute bottom-6 left-8 h-10 w-16 rounded-md bg-white" />
            <div className="absolute bottom-6 left-24 h-7 w-14 rounded-md bg-white" />
          </div>
        </motion.div>
      )}
    </div>);

}