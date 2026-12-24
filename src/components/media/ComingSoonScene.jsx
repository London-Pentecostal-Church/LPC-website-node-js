import { useId } from "react";

const SPARKS = [
  [44, 0], [92, 2.6], [122, 1.1], [198, 3.4], [232, 0.7], [276, 2.1],
];

/**
 * Shown in the video window of a branch without a video yet: a seedling grows,
 * the branch logo opens as its flower, and the flower starts sending a signal.
 * With reduced motion the finished picture is shown without moving.
 */
export default function ComingSoonScene({ branch }) {
  const clip = useId();
  return (
    <div className="soon-scene">
      <svg aria-hidden="true" className="soon-scene__ground" preserveAspectRatio="none" viewBox="0 0 1000 120">
        <path className="soon-scene__soil" d="M0 62C210 18 360 96 560 62S860 22 1000 48V120H0Z" />
        <path className="soon-scene__edge" d="M0 62C210 18 360 96 560 62S860 22 1000 48" />
      </svg>
      <div className="soon-scene__copy">
        <h3>Coming soon</h3>
        <p>{branch.name} is growing into a live-streaming church. Until then, come and join us in person.</p>
      </div>
      <svg aria-hidden="true" className="soon-scene__plant" viewBox="0 0 320 400">
        {SPARKS.map(([x, delay]) => (
          <circle className="soon-scene__spark" cx={x} cy="330" key={x} r="3" style={{ animationDelay: `${delay}s` }} />
        ))}
        <g className="soon-scene__sway">
          <path className="soon-scene__stem" d="M160 400C152 340 172 290 160 190" pathLength="1" />
          <g className="soon-scene__leaf" style={{ "--at": "0.7s", transformOrigin: "161px 336px" }}>
            <path d="M161 336C120 338 92 318 84 282C124 278 154 298 161 336Z" />
          </g>
          <g className="soon-scene__leaf" style={{ "--at": "1.05s", transformOrigin: "165px 288px" }}>
            <path d="M165 288C170 250 198 230 238 232C232 270 206 290 165 288Z" />
          </g>
          <g className="soon-scene__leaf" style={{ "--at": "1.4s", transformOrigin: "164px 244px" }}>
            <path d="M164 244C138 244 118 230 112 204C140 202 160 216 164 244Z" />
          </g>
          {[78, 104, 130].map((radius, index) => {
            const reach = radius * Math.SQRT1_2;
            return (
              <g className="soon-scene__signal" key={radius} style={{ "--step": index }}>
                <path d={`M${160 - reach} ${134 - reach}A${radius} ${radius} 0 0 0 ${160 - reach} ${134 + reach}`} />
                <path d={`M${160 + reach} ${134 - reach}A${radius} ${radius} 0 0 1 ${160 + reach} ${134 + reach}`} />
              </g>
            );
          })}
          <g className="soon-scene__bloom">
            <circle className="soon-scene__petal" cx="160" cy="134" r="58" />
            <circle cx="160" cy="134" fill="#fff" r="50" />
            <clipPath id={clip}>
              <circle cx="160" cy="134" r="48" />
            </clipPath>
            {branch.logo && <image clipPath={`url(#${clip})`} height="96" href={branch.logo} width="96" x="112" y="86" />}
          </g>
        </g>
      </svg>
    </div>
  );
}
