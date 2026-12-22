import React from "react";
import styled from "@emotion/styled";
import type { ProjectId } from "../../data/portfolio.data";
import { observePlayback } from "../../utils/observePlayback";
import { getMediaElement } from "./mediaStore";

interface MediaSlotProps {
  id: ProjectId;
  /** Which part of a cropped picture to keep in view. */
  objectPosition?: string;
}

const Slot = styled.span`
  display: contents;
`;

/** Shows a project's one shared picture here, taking it from wherever it was. */
const MediaSlot: React.FC<MediaSlotProps> = ({ id, objectPosition = "" }) => {
  const slotRef = React.useRef<HTMLSpanElement | null>(null);

  React.useLayoutEffect(() => {
    const slot = slotRef.current;
    if (!slot) return;
    const element = getMediaElement(id);
    element.style.objectPosition = objectPosition;
    slot.append(element);

    const video = element.querySelector("video");
    if (!video) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // Inside a link the controls could not be used, so the poster stays.
      video.controls = !slot.closest("a");
      return;
    }
    return observePlayback(video, 0.05);
  }, [id, objectPosition]);

  return <Slot ref={slotRef} />;
};

export default MediaSlot;
