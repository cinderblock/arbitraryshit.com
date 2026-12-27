/**
 * Diagram for the AT&T fiber post.
 *
 * Inline SVG, like the Jarlid post's: strokes and labels use `currentColor` so it reads in light
 * and dark. Each cable is a tube (yellow fiber, blue Ethernet)
 * with its traffic inside: green data, red dashed 802.1X.
 */

import { useState } from "react";

const MONO =
  "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace";
const FIBER = "#e0a800";
const ETHERNET = "#3b82f6";
const DATA = "light-dark(#16a34a, #4ade80)";
const EAP = "#ef4444";
const DASH = "5 4";

/** A cable, drawn as a tube so the traffic it carries can run inside it. */
function Cable(props: {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
}) {
  return (
    <rect
      x={props.x}
      y={props.y}
      width={props.w}
      height={props.h}
      fill={props.color}
      fillOpacity="0.2"
      stroke={props.color}
      strokeWidth="2"
    />
  );
}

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
        y={props.sub ? cy - 2 : cy + 5}
        fill="currentColor"
        stroke="none"
        textAnchor="middle"
        fontSize="14"
      >
        {props.label}
      </text>
      {props.sub && (
        <text
          x={cx}
          y={cy + 15}
          fill="currentColor"
          stroke="none"
          textAnchor="middle"
          fontSize="12"
          opacity="0.9"
        >
          {props.sub}
        </text>
      )}
    </g>
  );
}

/** What ends the fiber: AT&T's ONT box, or an SFP in your router. */
const LINKS = ["ONT", "SFP"] as const;
type Link = (typeof LINKS)[number];

/**
 * The router on the fiber, with the AT&T gateway behind it answering 802.1X. The
 * authenticator is drawn faint because only its frames reach us.
 */
export function WiringSvg({ link }: { link: Link }) {
  const sfp = link === "SFP";
  return (
    <svg
      viewBox="0 24 600 264"
      role="img"
      aria-labelledby="wiring-title wiring-desc"
      style={{ width: "100%", height: "auto", color: "currentColor" }}
    >
      <title id="wiring-title">
        Your router on the AT&amp;T fiber, with the gateway behind it
      </title>
      <desc id="wiring-desc">
        AT&amp;T&apos;s network is drawn as a cloud. The 802.1X authenticator is
        somewhere inside that cloud, and you only ever see its frames. The line
        connects to router port A{sfp ? " through an SFP" : " through the ONT"}.
        Data, meaning DHCP and all traffic, flows between AT&amp;T, port A and
        the LAN in the circuit&apos;s VLAN framing from the cloned MAC. 802.1X
        frames from AT&amp;T arrive on port A too, and eap_proxy relays them to
        port B, where the AT&amp;T gateway answers with its certificate. Each
        cable is a tube with its traffic inside:{" "}
        {sfp
          ? "yellow fiber runs from AT&T into an SFP in your router"
          : "yellow fiber runs from AT&T to the ONT, and blue Ethernet from the ONT to your router"}
        . The LAN and gateway links are blue Ethernet. Data is a green line and
        802.1X is a dashed red one.
      </desc>

      <g fill="none" stroke="currentColor" strokeWidth="1.5" fontFamily={MONO}>
        {/* AT&T's network: a cloud, because we can't see into it */}
        <path d="M146 72 A19 19 0 0 1 146 104 A33 33 0 0 1 106 150 A34 34 0 0 1 58 150 A33 33 0 0 1 18 104 A19 19 0 0 1 18 72 A28 28 0 0 1 58 42 A34 34 0 0 1 106 42 A28 28 0 0 1 146 72 Z" />
        <g fill="currentColor" stroke="none" textAnchor="middle" fontSize="12">
          <text x={82} y={66} fontSize="14">
            AT&amp;T
          </text>
          <g opacity="0.9">
            <text x={82} y={96}>
              authenticator
            </text>
            <text x={82} y={121} fontSize="12">
              never seen,
            </text>
            <text x={82} y={135} fontSize="12">
              only its frames
            </text>
          </g>
        </g>
        <g opacity="0.65" stroke={EAP}>
          <path d="M134 92 H154.5" strokeWidth="2" strokeDasharray={DASH} />
          <rect
            x={30}
            y={80}
            width={104}
            height={24}
            rx="12"
            strokeDasharray="2 4"
          />
        </g>

        {sfp ? (
          <Box x={336} y={68} w={36} h={40} label="SFP" />
        ) : (
          <Box x={196} y={54} w={60} h={68} label="ONT" />
        )}
        <Box x={544} y={58} w={52} h={52} label="LAN" />
        <Box
          x={340}
          y={214}
          w={172}
          h={52}
          label="AT&T gateway"
          sub="has the certificate"
        />
        <rect x={336} y={30} width={180} height={120} rx="8" />
        <rect stroke={EAP} x={380} y={106} width={92} height={24} rx="12" />
        <g fill="currentColor" stroke="none" fontSize="12">
          <text x={426} y={52} fontSize="14" textAnchor="middle">
            your router
          </text>
          <text x={426} y={122} textAnchor="middle">
            eap_proxy
          </text>
          <text x={343} y={sfp ? 62 : 76} fontWeight="700">
            A
          </text>
          <text x={434} y={145} fontWeight="700">
            B
          </text>
          <text x={sfp ? 218 : 175} y={70} textAnchor="middle" opacity="0.9">
            fiber
          </text>
        </g>

        {/* The cables */}
        <Cable x={155} y={76} w={sfp ? 181 : 41} h={24} color={FIBER} />
        {!sfp && <Cable x={256} y={76} w={80} h={24} color={ETHERNET} />}
        <Cable x={516} y={72} w={28} h={24} color={ETHERNET} />
        <Cable x={414} y={150} w={24} h={64} color={ETHERNET} />

        {/* The traffic: both kinds share one cable into port A, then split inside the router */}
        <g strokeWidth="2.5">
          <path
            d={
              sfp
                ? "M154.5 84 H336 M372 84 H544"
                : "M154.5 84 H196 M256 84 H544"
            }
            stroke={DATA}
          />
          <path
            d={
              sfp
                ? "M154.5 92 H336 M372 92 H400 V106 M426 130 V214"
                : "M154.5 92 H196 M256 92 H352 V118 H380 M426 130 V214"
            }
            stroke={EAP}
            strokeDasharray={DASH}
          />
        </g>

        {/* Legend */}
        <g stroke="none" fontSize="12" fill="currentColor">
          <Cable x={12} y={214} w={30} h={12} color={FIBER} />
          <text x={50} y={224}>
            fiber
          </text>
          <Cable x={104} y={214} w={30} h={12} color={ETHERNET} />
          <text x={142} y={224}>
            Ethernet
          </text>
          <path d="M12 241 H42" stroke={DATA} strokeWidth="2.5" />
          <text x={50} y={245}>
            data: DHCP + traffic,
          </text>
          <text x={50} y={260}>
            circuit VLAN, cloned MAC
          </text>
          <path
            d="M12 277 H42"
            stroke={EAP}
            strokeWidth="2.5"
            strokeDasharray={DASH}
          />
          <text x={50} y={281}>
            802.1X (EAPOL)
          </text>
        </g>
      </g>
    </svg>
  );
}

/** The wiring, with a switch between an ONT box and an SFP in the router. */
export function WiringDiagram() {
  const [link, setLink] = useState<Link>("ONT");
  return (
    <figure className="post-diagram">
      <div
        className="diagram-switch"
        role="group"
        aria-label="What ends the fiber"
      >
        {LINKS.map((l) => (
          <button
            key={l}
            type="button"
            aria-pressed={l === link}
            onClick={() => setLink(l)}
          >
            {l === "ONT" ? "With an ONT" : "With an SFP"}
          </button>
        ))}
      </div>
      <WiringSvg link={link} />
      {link === "SFP" && (
        <figcaption>
          If your fiber plugs straight into the AT&amp;T gateway, you may be
          able to move its SFP to your router. It worked on our Active Ethernet
          line. On XGS-PON, AT&amp;T&apos;s module is{" "}
          <a href="https://pon.wiki/guides/masquerade-as-the-att-inc-bgw320-500-505-with-the-was-110/">
            only a transceiver
          </a>
          , so you need an SFP+ that is a complete ONT. We haven&apos;t tested
          GPON.
        </figcaption>
      )}
    </figure>
  );
}
