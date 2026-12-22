import React from "react";
import styled from "@emotion/styled";
import { color, ease, media } from "../../theme/tokens";
import AskFace from "./AskFace";
import { useAsk } from "./askContext";

const Button = styled.button`
  position: fixed;
  z-index: 30;
  right: 24px;
  bottom: 24px;
  display: flex;
  align-items: center;
  gap: 10px;
  height: 56px;
  padding: 0 22px 0 8px;
  border-radius: 32px;
  font-weight: 500;
  white-space: nowrap;
  background: ${color.dark};
  color: ${color.page};
  box-shadow: 0 10px 30px rgba(20, 18, 14, 0.18);
  transition: transform 0.45s ${ease.out}, opacity 0.2s ease,
    background-color 0.2s ease;

  &[inert] {
    opacity: 0;
    transform: translateY(90px);
  }

  ${media.hover} {
    &:hover {
      background: ${color.darkHover};
    }
  }

  ${media.narrow} {
    right: auto;
    left: 50%;
    bottom: 18px;
    translate: -50% 0;
  }
`;

const AskButton: React.FC = () => {
  const { open, setOpen } = useAsk();
  const buttonRef = React.useRef<HTMLButtonElement | null>(null);
  const wasOpen = React.useRef(open);

  React.useLayoutEffect(() => {
    if (wasOpen.current && !open) {
      buttonRef.current?.focus({ preventScroll: true });
    }
    wasOpen.current = open;
  }, [open]);

  return (
    <Button
      ref={buttonRef}
      type="button"
      aria-expanded={open}
      aria-controls="ask-panel"
      inert={open}
      onClick={() => setOpen(true)}
    >
      <AskFace />
      Ask about my work
    </Button>
  );
};

export default AskButton;
