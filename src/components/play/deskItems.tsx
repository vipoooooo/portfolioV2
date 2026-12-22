import type { ReactNode } from "react";
import Face from "../face/Face";

/** A piece of a project lying on the Play table. */
export interface DeskItem {
  left: number;
  top: number;
  rotate: number;
  /** Part of the background: cannot be dragged. */
  still?: boolean;
  content: ReactNode;
}

export const leftItems: DeskItem[] = [
  {
    left: 128,
    top: 18,
    rotate: 0,
    still: true,
    content: (
      <div
        className="dot"
        style={{ width: "120px", height: "120px", background: "#f6f4ef" }}
      />
    ),
  },
  {
    left: 20,
    top: 330,
    rotate: 0,
    still: true,
    content: (
      <div
        className="dot"
        style={{ width: "128px", height: "128px", background: "#f6f4ef" }}
      />
    ),
  },
  {
    left: 80,
    top: 104,
    rotate: -6,
    content: (
      <div className="ring">
        <svg
          style={{ margin: "auto" }}
          width="174"
          height="174"
          viewBox="0 0 174 174"
          fill="none"
          strokeWidth="14"
          strokeLinecap="round"
        >
          <g transform="rotate(135 87 87)">
            <circle
              cx="87"
              cy="87"
              r="74"
              stroke="#24322a"
              strokeDasharray="348.7 465"
            />
            <circle
              cx="87"
              cy="87"
              r="74"
              stroke="#30D158"
              strokeDasharray="174.4 465"
            />
          </g>
        </svg>
        <span className="cap">2.5 GB</span>
        <small>Internet data</small>
        <b>Active</b>
      </div>
    ),
  },
  {
    left: 40,
    top: 30,
    rotate: 8,
    content: (
      <span
        className="chip"
        style={{ background: "#30d158", color: "#06270f" }}
      >
        Top up
      </span>
    ),
  },
  { left: 282, top: 34, rotate: 6, content: <Face size={148} /> },
  {
    left: 316,
    top: 214,
    rotate: -8,
    content: (
      <span
        className="chip"
        style={{ background: "#ffd23f", color: "#3b2c00" }}
      >
        1.5 USD
      </span>
    ),
  },
  {
    left: 286,
    top: 404,
    rotate: 10,
    content: (
      <div
        className="sq"
        style={{
          width: "92px",
          height: "92px",
          borderRadius: "26px",
          background: "#f6f4ef",
        }}
      >
        <svg
          width="46"
          height="46"
          viewBox="0 0 46 46"
          fill="none"
          stroke="#17803a"
          strokeWidth="5"
          strokeLinecap="round"
        >
          <path d="M6 18c10-9.5 24-9.5 34 0M13 26.5c6-5.5 14-5.5 20 0" />
          <circle cx="23" cy="35" r="2" fill="#17803a" />
        </svg>
      </div>
    ),
  },
  {
    left: 150,
    top: 384,
    rotate: -9,
    content: (
      <div className="sq">
        <svg width="104" height="104" viewBox="0 0 104 104" fill="none">
          <path
            d="M22 82C58 82 42 22 82 22"
            stroke="#fc6b6a"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path d="M22 82h34M82 22H50" stroke="#cfc8ba" strokeWidth="2.5" />
          <circle
            cx="58"
            cy="82"
            r="6"
            fill="#fff"
            stroke="#fc6b6a"
            strokeWidth="3"
          />
          <circle
            cx="48"
            cy="22"
            r="6"
            fill="#fff"
            stroke="#fc6b6a"
            strokeWidth="3"
          />
        </svg>
      </div>
    ),
  },
  {
    left: -10,
    top: 388,
    rotate: -14,
    content: (
      <div
        className="sq"
        style={{
          width: "88px",
          height: "88px",
          borderRadius: "50%",
          background: "#fc6b6a",
        }}
      >
        <svg width="42" height="42" viewBox="0 0 42 42">
          <path
            d="M21 36C8 27.5 4 21 4 14.5 4 9.5 8 6 12.5 6c3.5 0 6.5 2 8.5 5 2-3 5-5 8.5-5C34 6 38 9.5 38 14.5 38 21 34 27.5 21 36Z"
            fill="#fff"
          />
        </svg>
      </div>
    ),
  },
  {
    left: 222,
    top: 40,
    rotate: 0,
    content: (
      <div
        className="dot"
        style={{ width: "20px", height: "20px", background: "#fc6b6a" }}
      />
    ),
  },
  {
    left: 344,
    top: 308,
    rotate: 0,
    content: (
      <div
        className="dot"
        style={{ width: "26px", height: "26px", background: "#5f9cff" }}
      />
    ),
  },
  {
    left: 48,
    top: 236,
    rotate: 0,
    content: (
      <div
        className="dot"
        style={{ width: "14px", height: "14px", background: "#ffd23f" }}
      />
    ),
  },
  {
    left: 260,
    top: 498,
    rotate: 0,
    content: (
      <div
        className="dot"
        style={{ width: "16px", height: "16px", background: "#30d158" }}
      />
    ),
  },
  {
    left: 250,
    top: 8,
    rotate: 0,
    content: (
      <svg width="22" height="22" viewBox="0 0 20 20" fill="#ffd23f">
        <path d="M10 0c1 6 4 9 10 10-6 1-9 4-10 10C9 14 6 11 0 10 6 9 9 6 10 0Z" />
      </svg>
    ),
  },
  {
    left: 330,
    top: 176,
    rotate: 0,
    content: (
      <svg width="16" height="16" viewBox="0 0 20 20" fill="#dcd5c6">
        <path d="M10 0c1 6 4 9 10 10-6 1-9 4-10 10C9 14 6 11 0 10 6 9 9 6 10 0Z" />
      </svg>
    ),
  },
  {
    left: 118,
    top: 352,
    rotate: 0,
    content: (
      <svg width="18" height="18" viewBox="0 0 20 20" fill="#5f9cff">
        <path d="M10 0c1 6 4 9 10 10-6 1-9 4-10 10C9 14 6 11 0 10 6 9 9 6 10 0Z" />
      </svg>
    ),
  },
];

export const rightItems: DeskItem[] = [
  {
    left: 170,
    top: 20,
    rotate: 0,
    still: true,
    content: (
      <div
        className="dot"
        style={{ width: "128px", height: "128px", background: "#f6f4ef" }}
      />
    ),
  },
  {
    left: 270,
    top: 330,
    rotate: 0,
    still: true,
    content: (
      <div
        className="dot"
        style={{ width: "140px", height: "140px", background: "#f6f4ef" }}
      />
    ),
  },
  {
    left: 128,
    top: 150,
    rotate: 5,
    content: (
      <div className="tick">
        <div className="t">
          <span
            className="tag"
            style={{ background: "#4b1a68", color: "#e5b3ff" }}
          >
            Letter in & out
          </span>
          <span
            className="tag"
            style={{ background: "#ffd23f", color: "#3b2c00" }}
          >
            Waiting
          </span>
        </div>
        <h3>Budget request</h3>
        <p>Sent to the office for review</p>
        <div className="file">
          <svg width="14" height="17" viewBox="0 0 14 17">
            <path
              d="M2 0h6l6 6v9a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V2C0 .900.9 0 2 0Z"
              fill="#cd39ff"
            />
          </svg>
          report.pdf<span>13 kB</span>
        </div>
      </div>
    ),
  },
  {
    left: 30,
    top: 34,
    rotate: -6,
    content: (
      <>
        <svg width="30" height="32" viewBox="0 0 30 32">
          <path
            d="M4 3.6 25.6 12c1.6.6 1.5 2.9-.2 3.4l-8.6 2.3-3.9 8.4c-.7 1.6-3 1.4-3.4-.3L2 5.7C1.6 4.3 2.7 3.1 4 3.6Z"
            fill="#0a6cd6"
          />
        </svg>
        <span
          className="chip"
          style={{
            position: "absolute",
            left: "24px",
            top: "26px",
            height: "32px",
            padding: "0 13px",
            fontSize: "14px",
            background: "#0a6cd6",
            color: "#fff",
          }}
        >
          Viphou
        </span>
      </>
    ),
  },
  {
    left: 208,
    top: 24,
    rotate: 12,
    content: (
      <div
        className="sq"
        style={{
          width: "96px",
          height: "96px",
          borderRadius: "50%",
          background: "#ffd23f",
        }}
      >
        <svg width="46" height="46" viewBox="0 0 19 19" fill="none">
          <path
            d="M16.3721 16.4111C18.5693 14.2236 19.0088 11.9287 18.0713 9.18457C17.583 7.62207 16.7627 5.99121 15.7666 4.13574C15.376 3.37402 14.8877 2.37793 14.5557 2.0459C14.1846 1.6748 13.667 1.69434 13.2764 2.09473C12.8369 2.53418 12.8564 3.06152 13.1885 4.03809L14.2432 6.9873C14.3799 7.37793 14.3408 7.57324 14.1162 7.85645C12.9346 9.29199 12.6904 10.9912 13.8232 12.2607C14.0088 12.4951 13.999 12.8174 13.7842 13.0225C13.5889 13.2275 13.2275 13.2178 13.0322 12.9932C11.9873 11.8311 11.3623 9.56543 13.2861 7.16309L6.4209 0.307617C6.02051 -0.102539 5.34668 -0.102539 4.94629 0.307617C4.53613 0.708008 4.53613 1.38184 4.94629 1.79199L10.1221 6.96777C9.86816 7.08496 9.60449 7.23145 9.34082 7.40723L3.33496 1.40137C2.9248 1.00098 2.26074 1.00098 1.85059 1.40137C1.4502 1.81152 1.4502 2.48535 1.85059 2.88574L7.78809 8.81348C7.58301 9.04785 7.39746 9.30176 7.22168 9.5459L1.79199 4.11621C1.38184 3.71582 0.717773 3.71582 0.307617 4.11621C-0.102539 4.52637 -0.102539 5.2002 0.307617 5.60059L6.21582 11.5088C6.08887 11.8408 6.01074 12.1729 5.94238 12.4854L1.84082 8.38379C1.43066 7.97363 0.766602 7.97363 0.356445 8.38379C-0.0439453 8.78418 -0.0439453 9.44824 0.356445 9.8584L6.79199 16.2939C9.83887 19.3408 13.6279 19.1455 16.3721 16.4111Z"
            fill="black"
          />
        </svg>
      </div>
    ),
  },
  {
    left: 330,
    top: 92,
    rotate: -8,
    content: (
      <span className="chip" style={{ background: "#cd39ff", color: "#fff" }}>
        Signed
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          stroke="#fff"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M2.5 8.5 6 12l7.5-8" />
        </svg>
      </span>
    ),
  },
  {
    left: 28,
    top: 176,
    rotate: -10,
    content: (
      <div
        style={{
          width: "78px",
          height: "46px",
          borderRadius: "30px",
          background: "#30d158",
          position: "relative",
        }}
      >
        <i
          style={{
            position: "absolute",
            right: "4px",
            top: "4px",
            width: "38px",
            height: "38px",
            borderRadius: "50%",
            background: "#fff",
          }}
        ></i>
      </div>
    ),
  },
  {
    left: 60,
    top: 400,
    rotate: -8,
    content: (
      <div
        className="sq"
        style={{
          width: "100px",
          height: "100px",
          font: "500 46px/1 Funnel Display",
          color: "#343433",
          letterSpacing: "-2px",
        }}
      >
        Aa
      </div>
    ),
  },
  {
    left: 204,
    top: 392,
    rotate: 9,
    content: (
      <svg width="96" height="96" viewBox="0 0 96 96">
        <rect width="96" height="96" rx="26" fill="#f6f4ef" />
        <circle
          cx="48"
          cy="48"
          r="24"
          fill="none"
          stroke="#0a6cd6"
          strokeWidth="5"
        />
        <path
          d="M24 48h48M48 24c-14 14-14 34 0 48 14-14 14-34 0-48Z"
          fill="none"
          stroke="#0a6cd6"
          strokeWidth="5"
        />
      </svg>
    ),
  },
  {
    left: 340,
    top: 366,
    rotate: -10,
    content: (
      <span className="chip" style={{ background: "#101211", color: "#fff" }}>
        <svg width="80" height="16" viewBox="0 0 80 16" fill="#ffd23f">
          <path
            transform="translate(0 0)"
            d="M8 1l2 4.7 5 .400-3.8 3.3 1.2 5L8 11.7 3.6 14.4l1.2-5L1 6.1l5-.4Z"
          />
          <path
            transform="translate(16 0)"
            d="M8 1l2 4.7 5 .400-3.8 3.3 1.2 5L8 11.7 3.6 14.4l1.2-5L1 6.1l5-.4Z"
          />
          <path
            transform="translate(32 0)"
            d="M8 1l2 4.7 5 .400-3.8 3.3 1.2 5L8 11.7 3.6 14.4l1.2-5L1 6.1l5-.4Z"
          />
          <path
            transform="translate(48 0)"
            d="M8 1l2 4.7 5 .400-3.8 3.3 1.2 5L8 11.7 3.6 14.4l1.2-5L1 6.1l5-.4Z"
          />
          <path
            transform="translate(64 0)"
            d="M8 1l2 4.7 5 .400-3.8 3.3 1.2 5L8 11.7 3.6 14.4l1.2-5L1 6.1l5-.4Z"
          />
        </svg>
      </span>
    ),
  },
  {
    left: 140,
    top: 96,
    rotate: 0,
    content: (
      <div
        className="dot"
        style={{ width: "22px", height: "22px", background: "#5f9cff" }}
      />
    ),
  },
  {
    left: 84,
    top: 286,
    rotate: 0,
    content: (
      <div
        className="dot"
        style={{ width: "16px", height: "16px", background: "#fc6b6a" }}
      />
    ),
  },
  {
    left: 346,
    top: 476,
    rotate: 0,
    content: (
      <div
        className="dot"
        style={{ width: "24px", height: "24px", background: "#30d158" }}
      />
    ),
  },
  {
    left: 176,
    top: 508,
    rotate: 0,
    content: (
      <div
        className="dot"
        style={{ width: "16px", height: "16px", background: "#ffd23f" }}
      />
    ),
  },
  {
    left: 142,
    top: 8,
    rotate: 0,
    content: (
      <svg width="18" height="18" viewBox="0 0 20 20" fill="#dcd5c6">
        <path d="M10 0c1 6 4 9 10 10-6 1-9 4-10 10C9 14 6 11 0 10 6 9 9 6 10 0Z" />
      </svg>
    ),
  },
  {
    left: 44,
    top: 318,
    rotate: 0,
    content: (
      <svg width="24" height="24" viewBox="0 0 20 20" fill="#ffd23f">
        <path d="M10 0c1 6 4 9 10 10-6 1-9 4-10 10C9 14 6 11 0 10 6 9 9 6 10 0Z" />
      </svg>
    ),
  },
  {
    left: 318,
    top: 34,
    rotate: 0,
    content: (
      <svg width="18" height="18" viewBox="0 0 20 20" fill="#5f9cff">
        <path d="M10 0c1 6 4 9 10 10-6 1-9 4-10 10C9 14 6 11 0 10 6 9 9 6 10 0Z" />
      </svg>
    ),
  },
];
