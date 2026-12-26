import React from "react";
import { createPortal } from "react-dom";
import styled from "@emotion/styled";
import { atNight, color, ease, media } from "../../theme/tokens";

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

/** Light on dark by day and dark on light at night, so it stands out from the page. */
const Pill = styled.div`
  position: absolute;
  display: flex;
  padding: 11px 18px;
  border-radius: 99px;
  background: ${color.ink};
  opacity: 0;
  transform: translate(-50%, -50%) scale(0.8);
  transition: opacity 0.15s ease, transform 0.25s ${ease.out};

  &[data-on] {
    opacity: 1;
    transform: translate(-50%, -50%);
  }

  img {
    width: auto;
    max-width: none;
    height: 26px;
    filter: brightness(1.35);
  }

  ${atNight} {
    img {
      filter: invert(1) brightness(0.5);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    transform: translate(-50%, -50%);
    transition: none;
  }
`;

interface Props {
  logos: string[];
  logo?: string;
  spot: React.Ref<HTMLDivElement>;
}

/** The mouse as the logo of a company. All are there from the start, so none comes late. */
const LogoPointer: React.FC<Props> = ({ logos, logo, spot }) =>
  createPortal(
    <Spot ref={spot} aria-hidden="true">
      {logos.map((src) => (
        <Pill key={src} data-on={src === logo ? "" : undefined}>
          <img src={src} alt="" loading="lazy" />
        </Pill>
      ))}
    </Spot>,
    document.body
  );

export default LogoPointer;
