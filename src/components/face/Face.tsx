import React from "react";
import styled from "@emotion/styled";
import { addFace } from "./faceRenderer";

interface FaceProps {
  size: number;
  /** Looks around, as if thinking. */
  busy?: boolean;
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

  &:has(canvas) > img {
    visibility: hidden;
  }
`;

const Face: React.FC<FaceProps> = ({ size, busy = false }) => {
  const holder = React.useRef<HTMLSpanElement | null>(null);

  React.useEffect(() => {
    if (!holder.current) return;
    return addFace(holder.current, size, busy);
  }, [size, busy]);

  return (
    <Holder ref={holder} diameter={size} aria-hidden="true" data-face="">
      <img src="/work/face.webp" alt="" draggable={false} />
    </Holder>
  );
};

export default Face;
