import { H, W } from './kit';

/** Hand-drawn pen strokes: a slight wobble so they do not look like vector lines. */
export const Pen: React.FC<{
  id: string;
  width?: number;
  height?: number;
  strokeWidth?: number;
  children: React.ReactNode;
}> = ({ id, width = W, height = H, strokeWidth = 7, children }) => (
  <svg
    width={width}
    height={height}
    style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}
  >
    <defs>
      <filter id={id} x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.035"
          numOctaves="2"
          seed="5"
          result="n"
        />
        <feDisplacementMap
          in="SourceGraphic"
          in2="n"
          scale="6"
          xChannelSelector="R"
          yChannelSelector="G"
        />
      </filter>
    </defs>
    <g
      filter={`url(#${id})`}
      fill="none"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </g>
  </svg>
);
