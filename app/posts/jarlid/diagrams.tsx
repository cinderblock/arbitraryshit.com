/**
 * Diagrams for the Jarlid post.
 *
 * Inline SVG rather than an image so they stay sharp, selectable and theme-aware: every stroke
 * and label uses `currentColor`, so the same markup reads correctly in light and dark without a
 * second asset. Each carries a <title>/<desc> pair, which is what a screen reader announces.
 */

const MONO =
  "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace";

/** Which API serves which purpose, and where the bot wall sits. */
export function ApiSplitDiagram() {
  return (
    <figure className="post-diagram">
      <svg
        viewBox="0 0 640 300"
        role="img"
        aria-labelledby="api-split-title api-split-desc"
        style={{ width: "100%", height: "auto", color: "currentColor" }}
      >
        <title id="api-split-title">
          How Jarlid splits work between Pandora&apos;s two APIs
        </title>
        <desc id="api-split-desc">
          Login, audio and feedback go to the tuner API, which has no bot
          protection. The station list comes from the web REST API. The REST
          API&apos;s own login endpoint is blocked by PerimeterX, so the token
          obtained from the tuner API is reused for REST requests instead.
        </desc>

        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          fontFamily={MONO}
          fontSize="12"
        >
          {/* Jarlid */}
          <rect x="16" y="118" width="120" height="56" rx="8" />
          <text
            x="76"
            y="143"
            fill="currentColor"
            stroke="none"
            textAnchor="middle"
            fontSize="13"
          >
            Jarlid
          </text>
          <text
            x="76"
            y="160"
            fill="currentColor"
            stroke="none"
            textAnchor="middle"
            opacity="0.65"
            fontSize="10"
          >
            no browser
          </text>

          {/* Tuner API */}
          <rect x="400" y="26" width="224" height="104" rx="8" />
          <text
            x="512"
            y="50"
            fill="currentColor"
            stroke="none"
            textAnchor="middle"
            fontSize="13"
          >
            tuner API
          </text>
          <text
            x="512"
            y="70"
            fill="currentColor"
            stroke="none"
            textAnchor="middle"
            opacity="0.7"
            fontSize="10"
          >
            tuner.pandora.com
          </text>
          <text
            x="512"
            y="92"
            fill="currentColor"
            stroke="none"
            textAnchor="middle"
            opacity="0.9"
            fontSize="11"
          >
            Blowfish · no bot wall
          </text>
          <text
            x="512"
            y="112"
            fill="currentColor"
            stroke="none"
            textAnchor="middle"
            opacity="0.7"
            fontSize="10"
          >
            login · audio · feedback
          </text>

          {/* REST API */}
          <rect x="400" y="170" width="224" height="104" rx="8" />
          <text
            x="512"
            y="194"
            fill="currentColor"
            stroke="none"
            textAnchor="middle"
            fontSize="13"
          >
            web REST API
          </text>
          <text
            x="512"
            y="214"
            fill="currentColor"
            stroke="none"
            textAnchor="middle"
            opacity="0.7"
            fontSize="10"
          >
            www.pandora.com/api/v1
          </text>
          <text
            x="512"
            y="236"
            fill="currentColor"
            stroke="none"
            textAnchor="middle"
            opacity="0.9"
            fontSize="11"
          >
            plain JSON · richer data
          </text>
          <text
            x="512"
            y="256"
            fill="currentColor"
            stroke="none"
            textAnchor="middle"
            opacity="0.7"
            fontSize="10"
          >
            station list · modes
          </text>

          {/* Arrows */}
          <path d="M136 136 L400 84" markerEnd="url(#arrow)" />
          <path d="M136 156 L400 210" markerEnd="url(#arrow)" />

          {/* The token crossing from one API to the other is the whole trick. */}
          <path
            d="M512 130 L512 170"
            strokeDasharray="4 4"
            markerEnd="url(#arrow)"
          />
          <text
            x="524"
            y="155"
            fill="currentColor"
            stroke="none"
            fontSize="10"
            opacity="0.85"
          >
            token reused as X-AuthToken
          </text>

          {/* The wall */}
          <g opacity="0.85">
            <path d="M300 196 L360 196" strokeDasharray="3 3" />
            <text
              x="330"
              y="188"
              fill="currentColor"
              stroke="none"
              textAnchor="middle"
              fontSize="10"
            >
              PerimeterX
            </text>
            <text
              x="330"
              y="212"
              fill="currentColor"
              stroke="none"
              textAnchor="middle"
              fontSize="10"
            >
              blocks /auth/login
            </text>
          </g>
        </g>

        <defs>
          <marker
            id="arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
          </marker>
        </defs>
      </svg>
      <figcaption>
        Login on the tuner API, then reuse that token for REST. The REST
        API&apos;s own login is the only endpoint behind the bot wall.
      </figcaption>
    </figure>
  );
}

/** The three-step Blowfish login, as a sequence. */
export function HandshakeDiagram() {
  return (
    <figure className="post-diagram">
      <svg
        viewBox="0 0 640 320"
        role="img"
        aria-labelledby="handshake-title handshake-desc"
        style={{ width: "100%", height: "auto", color: "currentColor" }}
      >
        <title id="handshake-title">The Blowfish login handshake</title>
        <desc id="handshake-desc">
          Three exchanges between the client and the tuner API. First
          auth.partnerLogin is sent as plaintext and returns a partner token and
          an encrypted syncTime. The client decrypts syncTime to learn the
          server&apos;s clock. Then auth.userLogin is sent Blowfish-encrypted,
          carrying the partner token and current syncTime, and returns the user
          token used for every later call.
        </desc>

        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          fontFamily={MONO}
          fontSize="11"
        >
          {/* Lifelines */}
          <rect x="30" y="16" width="130" height="34" rx="6" />
          <text
            x="95"
            y="38"
            fill="currentColor"
            stroke="none"
            textAnchor="middle"
            fontSize="12"
          >
            client
          </text>
          <path d="M95 50 L95 300" strokeDasharray="3 5" opacity="0.5" />

          <rect x="470" y="16" width="140" height="34" rx="6" />
          <text
            x="540"
            y="38"
            fill="currentColor"
            stroke="none"
            textAnchor="middle"
            fontSize="12"
          >
            tuner API
          </text>
          <path d="M540 50 L540 300" strokeDasharray="3 5" opacity="0.5" />

          {/* 1. partnerLogin */}
          <path d="M95 86 L534 86" markerEnd="url(#seq-arrow)" />
          <text
            x="315"
            y="78"
            fill="currentColor"
            stroke="none"
            textAnchor="middle"
          >
            auth.partnerLogin — plaintext
          </text>
          <path
            d="M540 118 L101 118"
            markerEnd="url(#seq-arrow)"
            opacity="0.85"
          />
          <text
            x="315"
            y="110"
            fill="currentColor"
            stroke="none"
            textAnchor="middle"
            opacity="0.85"
          >
            partnerAuthToken + encrypted syncTime
          </text>

          {/* 2. local decrypt */}
          <path
            d="M95 150 q 60 0 60 18 q 0 18 -60 18"
            opacity="0.85"
            markerEnd="url(#seq-arrow)"
          />
          <text
            x="168"
            y="172"
            fill="currentColor"
            stroke="none"
            opacity="0.85"
          >
            decrypt syncTime → server clock
          </text>

          {/* 3. userLogin */}
          <path d="M95 224 L534 224" markerEnd="url(#seq-arrow)" />
          <text
            x="315"
            y="216"
            fill="currentColor"
            stroke="none"
            textAnchor="middle"
          >
            auth.userLogin — Blowfish encrypted
          </text>
          <text
            x="315"
            y="240"
            fill="currentColor"
            stroke="none"
            textAnchor="middle"
            opacity="0.65"
            fontSize="10"
          >
            username · password · partnerAuthToken · syncTime
          </text>
          <path
            d="M540 272 L101 272"
            markerEnd="url(#seq-arrow)"
            opacity="0.85"
          />
          <text
            x="315"
            y="264"
            fill="currentColor"
            stroke="none"
            textAnchor="middle"
            opacity="0.85"
          >
            userAuthToken
          </text>
        </g>

        <defs>
          <marker
            id="seq-arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
          </marker>
        </defs>
      </svg>
      <figcaption>
        Only the first call is plaintext. Every later request carries a syncTime
        derived from the server&apos;s clock, or it is rejected.
      </figcaption>
    </figure>
  );
}
