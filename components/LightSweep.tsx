/**
 * Fine contour lines behind a product. They share its finish colour and move
 * independently of the picture so the interactive points stay on the device.
 */
export function LightSweep() {
  return (
    <svg className="light-sweep" viewBox="0 0 1200 680" fill="none" aria-hidden="true" focusable="false">
      {Array.from({ length: 14 }, (_, i) => (
        <path key={i}
          d={`M-50 ${494 - i * 8} C ${260 + i * 4} ${612 - i * 2}, ${620 - i * 8} ${467 + i * 10}, 862 ${230 + i * 11} S 1120 ${54 + i * 12}, 1280 ${14 + i * 9}`}
          stroke="currentColor" strokeWidth={i === 0 ? 1.4 : .9} opacity={i === 0 ? .65 : .24 - .015 * i}
        />
      ))}
      <path className="light-crest" d="M-50 494 C260 612 620 467 862 230 S1120 54 1280 14"
        pathLength="1" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
