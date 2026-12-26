import React from "react";
import styled from "@emotion/styled";
import { color, ease, media } from "../../theme/tokens";
import { useSession } from "../player/session";
import AskFace from "./AskFace";
import { useAsk } from "./askContext";

const Button = styled.button`
  position: fixed;
  z-index: 30;
  right: 24px;
  bottom: 24px;
  display: flex;
  align-items: center;
  height: 56px;
  padding: 0 22px 0 8px;
  border-radius: 32px;
  font-weight: 500;
  white-space: nowrap;
  background: ${color.dark};
  color: ${color.page};
  box-shadow: 0 10px 30px ${color.shade};
  transition: transform 0.45s ${ease.out}, opacity 0.2s ease,
    background-color 0.2s ease;

  /* After the words and the work: see late() in tokens.ts. */
  animation: ask-comes 0.4s ease 0.45s backwards;

  html[data-opening] & {
    opacity: 0;
    animation: none;
  }

  @keyframes ask-comes {
    from {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }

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
    position: static;
    flex: none;
    transition: transform 0.45s ${ease.out}, opacity 0.2s ease,
      background-color 0.2s ease, padding 0.4s ${ease.out};

    /* Only the face, to make room for the song. */
    &[data-small] {
      padding-right: 8px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const Label = styled.span`
  padding-left: 10px;
  overflow: hidden;

  ${media.narrow} {
    max-width: 180px;
    transition: max-width 0.4s ${ease.out}, padding 0.4s ${ease.out},
      opacity 0.2s ease;

    [data-small] > & {
      max-width: 0;
      padding-left: 0;
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const AskButton: React.FC = () => {
  const { open, setOpen } = useAsk();
  const { expanded } = useSession();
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
      data-small={expanded ? "" : undefined}
      inert={open}
      onClick={() => setOpen(true)}
    >
      <AskFace />
      <Label>Ask about my work</Label>
    </Button>
  );
};

export default AskButton;
