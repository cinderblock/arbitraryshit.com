/**
 * Diagram for the AT&T fiber post.
 *
 * Inline SVG, like the Jarlid post's: strokes and labels use `currentColor` so it reads in light
 * and dark, and the 802.1X path uses the theme's primary colour.
 */

const MONO =
  "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace";
const EAP = "var(--color-primary)";

function Box(props: {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  sub?: string;
}) {
  const cx = props.x + props.w / 2;
  const cy = props.y + props.h / 2;
  return (
    <g>
      <rect x={props.x} y={props.y} width={props.w} height={props.h} rx="8" />
      <text
        x={cx}
        y={props.sub ? cy - 2 : cy + 4}
        fill="currentColor"
        stroke="none"
        textAnchor="middle"
        fontSize="13"
      >
        {props.label}
      </text>
      {props.sub && (
        <text
          x={cx}
          y={cy + 14}
          fill="currentColor"
          stroke="none"
          textAnchor="middle"
          fontSize="10"
          opacity="0.65"
        >
          {props.sub}
        </text>
      )}
    </g>
  );
}

/** The router on the fiber, with the AT&T gateway behind it answering 802.1X. */
export function WiringDiagram() {
  return (
    <figure className="post-diagram">
      <svg
        viewBox="0 0 640 250"
        role="img"
        aria-labelledby="wiring-title wiring-desc"
        style={{ width: "100%", height: "auto", color: "currentColor" }}
      >
        <title id="wiring-title">
          Your router on the AT&amp;T fiber, with the gateway behind it
        </title>
        <desc id="wiring-desc">
          The ONT connects to router port A. Data, meaning DHCP and all traffic,
          flows between AT&amp;T, port A and the LAN in the circuit&apos;s VLAN
          framing from the cloned MAC. 802.1X frames from AT&amp;T arrive on
          port A too, and eap_proxy relays them to port B, where the AT&amp;T
          gateway answers with its certificate.
        </desc>

        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          fontFamily={MONO}
        >
          <Box x={16} y={40} w={110} h={70} label="AT&T" sub="authenticator" />
          <Box x={176} y={40} w={90} h={70} label="ONT" />
          <rect x={316} y={30} width={200} height={110} rx="8" />
          <text
            x={416}
            y={50}
            fill="currentColor"
            stroke="none"
            textAnchor="middle"
            fontSize="13"
          >
            your router
          </text>
          <Box x={566} y={40} w={58} h={70} label="LAN" />
          <Box
            x={336}
            y={180}
            w={160}
            h={50}
            label="AT&T gateway"
            sub="has the certificate"
          />

          {/* Data: DHCP and traffic, in the circuit's VLAN */}
          <path d="M126 62 H176 M266 62 H566" />

          {/* 802.1X: EAPOL, relayed between port A and port B */}
          <g stroke={EAP}>
            <path d="M126 96 H176 M266 96 H366" strokeDasharray="5 4" />
            <rect x={366} y={84} width={100} height={24} rx="12" />
            <path d="M416 108 V180" strokeDasharray="5 4" />
          </g>
          <text
            x={416}
            y={100}
            fill={EAP}
            stroke="none"
            textAnchor="middle"
            fontSize="11"
          >
            eap_proxy
          </text>

          <g fill="currentColor" stroke="none" fontSize="10" opacity="0.65">
            <text x={322} y={80}>
              A
            </text>
            <text x={422} y={136}>
              B
            </text>
            <text x={151} y={128} textAnchor="middle">
              fiber
            </text>
          </g>

          {/* Legend */}
          <g stroke="none" fontSize="10" fill="currentColor">
            <path d="M16 186 H46" stroke="currentColor" />
            <text x={54} y={190}>
              data: DHCP + traffic,
            </text>
            <text x={54} y={203}>
              circuit VLAN, cloned MAC
            </text>
            <path d="M16 224 H46" stroke={EAP} strokeDasharray="5 4" />
            <text x={54} y={228} fill={EAP}>
              802.1X (EAPOL)
            </text>
          </g>
        </g>
      </svg>
    </figure>
  );
}
