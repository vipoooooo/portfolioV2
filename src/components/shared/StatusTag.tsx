import React from "react";
import { keyframes } from "@emotion/react";
import styled from "@emotion/styled";
import { ease } from "../../theme/tokens";
import { statuses, WAITING } from "./statuses";

interface StatusTagProps extends React.ComponentPropsWithoutRef<"span"> {
  /** Counts up; the tag shows each status in turn. */
  step: number;
  /** The statuses to go through, when they are not the usual ones. */
  list?: { label: string; background: string; color: string }[];
}

const arrive = keyframes`
  from {
    opacity: 0;
    transform: translateY(14px);
  }
`;

const Box = styled.span`
  display: block;
  overflow: hidden;
  border-radius: 30px;
  font-weight: 600;
  letter-spacing: -0.3px;
  text-align: left;
  transition: background-color 0.25s ease, color 0.25s ease,
    width 0.5s ${ease.pop};
`;

const Label = styled.span`
  display: inline-block;
  padding: 0 var(--tag-padding, 18px);
  white-space: nowrap;

  &[data-new] {
    animation: ${arrive} 0.26s ${ease.outCubic};
  }
`;

/** A Filelog status that resizes to fit as it changes. */
const StatusTag: React.FC<StatusTagProps> = ({ step, list = statuses, ...props }) => {
  const boxRef = React.useRef<HTMLSpanElement | null>(null);
  const status = list[step % list.length];

  React.useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const fit = () => {
      const width = (box.firstElementChild as HTMLElement | null)?.offsetWidth;
      if (width) box.style.width = `${width}px`;
    };
    fit();
    // The width changes once the real font has loaded.
    void document.fonts?.ready.then(fit);
  }, [step]);

  return (
    <Box
      {...props}
      ref={boxRef}
      style={{ background: status.background, color: status.color }}
    >
      <Label key={step} data-new={step === WAITING ? undefined : ""}>
        {status.label}
      </Label>
    </Box>
  );
};

export default StatusTag;
