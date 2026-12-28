export function ArrowCursorSvg({ size = 16 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M4 3L19 11.5L12.2 13.4L9.5 20L4 3Z"
        fill="#FFFFFF"
        stroke="#000000"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SparklePlusSvg({ size = 10 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M6 1V11M1 6H11"
        stroke="#FF2E3E"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function SelectionOverlay({ state }) {
  if (!state) return null;
  const { boxOpacity, guidesOpacity, caretVisible, sparklesOpacity, cursor } = state;
  const showBox = boxOpacity > 0.01;
  const showGuides = guidesOpacity > 0.01;
  if (!showBox && !showGuides && !cursor) return null;

  return (
    <>
      {showGuides && (
        <div
          className="selection-guides"
          style={{ opacity: guidesOpacity }}
          aria-hidden="true"
        >
          <div className="guide-line guide-left" />
          <div className="guide-line guide-bottom" />
        </div>
      )}

      {showBox && (
        <div
          className="selection-box"
          style={{ opacity: boxOpacity }}
          aria-hidden="true"
        >
          <span className="handle handle-tl" />
          <span className="handle handle-tr" />
          <span className="handle handle-bl" />
          <span className="handle handle-br" />
          {caretVisible && <span className="selection-caret" />}
          {sparklesOpacity > 0.01 && (
            <div className="selection-sparkles" style={{ opacity: sparklesOpacity }}>
              <span className="sparkle sparkle-1"><SparklePlusSvg size={9} /></span>
              <span className="sparkle sparkle-2"><SparklePlusSvg size={11} /></span>
              <span className="sparkle sparkle-3"><SparklePlusSvg size={8} /></span>
            </div>
          )}
        </div>
      )}

      {cursor && (
        <div
          className="buildin-cursor"
          style={{
            opacity: cursor.opacity,
            transform: `translate3d(${cursor.relX}px, ${cursor.relY}px, 0)`,
          }}
          aria-hidden="true"
        >
          <ArrowCursorSvg size={18} />
        </div>
      )}
    </>
  );
}
