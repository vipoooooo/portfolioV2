import React from "react";
import styled from "@emotion/styled";
import { atNight } from "../../theme/tokens";
import { addFace } from "./faceRenderer";

interface FaceProps {
  size: number;
  /** Looks around, as if thinking. */
  busy?: boolean;
  /** Under a lamp of its own at night, so it keeps its colours. */
  lit?: boolean;
}

const Holder = styled.span<{ diameter: number }>`
  position: relative;
  display: block;
  flex: none;
  width: ${({ diameter }) => diameter}px;
  height: ${({ diameter }) => diameter}px;

  & > img,
  & > canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }

  /* The still picture has no lamp to turn on, only less light. */
  &:not([data-lit]) > img {
    transition: filter 0.35s ease;

    ${atNight} {
      filter: brightness(0.86) sepia(0.12);
    }
  }

  &:has(canvas) > img {
    visibility: hidden;
  }
`;

const Face: React.FC<FaceProps> = ({ size, busy = false, lit = false }) => {
  const holder = React.useRef<HTMLSpanElement | null>(null);

  React.useEffect(() => {
    if (!holder.current) return;
    return addFace(holder.current, size, busy, lit);
  }, [size, busy, lit]);

  return (
    <Holder ref={holder} diameter={size} aria-hidden="true" data-face="" data-lit={lit ? "" : undefined}>
      <img src="/work/face.webp" alt="" draggable={false} />
    </Holder>
  );
};

export default Face;
