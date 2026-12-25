import React from "react";
import styled from "@emotion/styled";
import { atNight, color, dimmed, media, radius } from "../../theme/tokens";
import { page } from "../site/paged";
import { TileCaption } from "./tile";

const Tile = styled.section`
  margin-top: 32px;

  ${media.paged} {
    display: flex;
    flex-direction: column;
    margin-top: 24px;

    [data-card] {
      flex: 1;
    }
  }

  ${page}
`;

const Cover = styled.div`
  position: relative;
  display: grid;
  place-items: center;
  height: 240px;
  overflow: hidden;
  border-radius: ${radius.tile}px;
  background: ${color.base};

  ${media.narrow} {
    height: 200px;
  }

  @container (max-width: 460px) {
    border-radius: ${radius.tileSmall}px;
  }
`;

/**
 * Made-up shapes with the blur saved into the file: nothing to uncover. At
 * night they turn into a dark app, with the same colours.
 */
const Backdrop = styled.img`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  ${dimmed("invert(0.92) hue-rotate(180deg) sepia(0.12)")}
`;

const Front = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;

  img {
    width: 176px;
    height: auto;
    transition: filter 0.35s ease;
  }

  /* The letters are dark, so with the light off they turn around. */
  ${atNight} img {
    filter: brightness(0) invert(0.92);
  }

  ${media.narrow} {
    img {
      width: 150px;
    }
  }
`;

const Soon = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  padding: 0 15px;
  border-radius: 40px;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -0.3px;
  background: ${color.dark};
  color: ${color.page};
`;

const CurrentJob: React.FC = () => (
  <Tile aria-label="Current job" data-current-job="">
    <Cover data-card="">
      <Backdrop src="/work/aba.jpg" alt="" />
      <Front>
        <img src="/work/aba.svg" alt="ABA Bank" />
        <Soon>
          <svg
            width="14"
            height="14"
            viewBox="0 0 14 14"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M4 6V4a3 3 0 0 1 6 0v2" />
            <rect
              x="2"
              y="6"
              width="10"
              height="7"
              rx="2"
              fill="currentColor"
              stroke="none"
            />
          </svg>
          Coming soon
        </Soon>
      </Front>
    </Cover>
    <TileCaption>
      <b>ABA Bank</b>
      <span>Working here now</span>
    </TileCaption>
  </Tile>
);

export default CurrentJob;
