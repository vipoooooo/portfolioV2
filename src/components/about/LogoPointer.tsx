import React from "react";
import { createPortal } from "react-dom";
import styled from "@emotion/styled";
import { color, ease, media } from "../../theme/tokens";

const Spot = styled.div`
  display: none;

  ${media.hover} {
    position: fixed;
    top: 0;
    left: 0;
    z-index: 50;
    display: block;
    pointer-events: none;
  }
`;

/** Only the logo, with a little of the page around it, so that the words below do not run into it. */
const Mark = styled.div`
  position: absolute;
  opacity: 0;
  transform: translate(-50%, -50%) scale(0.8);
  filter: drop-shadow(0 0 3px ${color.page}) drop-shadow(0 0 5px ${color.page}) drop-shadow(0 0 9px ${color.page});
  transition: opacity 0.15s ease, transform 0.25s ${ease.out};

  &[data-on] {
    opacity: 1;
    transform: translate(-50%, -50%);
  }

  @media (prefers-reduced-motion: reduce) {
    transform: translate(-50%, -50%);
    transition: none;
  }
`;

/** Cut out of the colour of the text, whatever colour the file has. The picture inside only gives it its size. */
const Ink = styled.span`
  display: block;
  background: ${color.ink};
  mask: var(--logo) center / 100% 100% no-repeat;

  img {
    display: block;
    width: auto;
    max-width: none;
    visibility: hidden;
  }
`;

/** So high a logo is, in pixels, unless it says otherwise. */
const HIGH = 28;

export interface Logo {
  logo: string;
  /** A round one has to be larger than a line of letters. */
  high?: number;
}

interface Props {
  logos: Logo[];
  logo?: string;
  spot: React.Ref<HTMLDivElement>;
}

/** The mouse as the logo of a company. All are there from the start, so none comes late. */
const LogoPointer: React.FC<Props> = ({ logos, logo, spot }) =>
  createPortal(
    <Spot ref={spot} aria-hidden="true">
      {logos.map(({ logo: src, high = HIGH }) => (
        <Mark key={src} data-on={src === logo ? "" : undefined}>
          <Ink style={{ "--logo": `url("${src}")` } as React.CSSProperties}>
            <img src={src} alt="" loading="lazy" style={{ height: high }} />
          </Ink>
        </Mark>
      ))}
    </Spot>,
    document.body
  );

export default LogoPointer;
