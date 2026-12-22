import React from "react";
import styled from "@emotion/styled";
import { Link } from "react-router-dom";
import type { Project, ProjectId } from "../../data/portfolio.data";
import { color, ease, media, radius } from "../../theme/tokens";
import { WAITING } from "../shared/statuses";
import StatusTag from "../shared/StatusTag";
import MediaSlot from "../transition/MediaSlot";
import { mediaBox } from "../transition/mediaStyles";
import { TILE_SMALL, TileCaption } from "./tile";

const objectPosition: Partial<Record<ProjectId, string>> = {
  "eccc-website": "62% 50%",
  filelog: "90% 40%",
};

/** Stickers from the app that pop out from behind the phone on hover. */
const stickers = [
  { text: "Top up", left: "22%", top: "18%", to: "-92px -10px", background: "#30d158", color: "#06270f" },
  { text: "2.5 GB", left: "60%", top: "32%", to: "112px -24px", background: "#ffd23f", color: "#3b2c00" },
  { text: "Active", left: "22%", top: "66%", to: "-84px 22px", background: "#101211", color: "#30d158" },
];

const Cover = styled.div`
  ${mediaBox}
  flex: none;
  height: 352px;
  border-radius: ${radius.tile}px;
  transition: transform 0.4s ${ease.out};

  [data-media] {
    transition: transform 0.6s ${ease.out};
  }

  [data-media="phone"] {
    top: 50%;
    width: min(66%, 310px);
    translate: -50% -50%;
  }
`;

const Sticker = styled.span`
  position: absolute;
  height: 38px;
  padding: 0 15px;
  border-radius: 40px;
  font-size: 15px;
  font-weight: 600;
  line-height: 38px;
  letter-spacing: -0.3px;
  white-space: nowrap;
  opacity: 0;
  scale: 0;
  pointer-events: none;
  transition: scale 0.6s ${ease.pop}, translate 0.6s ${ease.pop},
    opacity 0.15s ease;
`;

const Tag = styled(StatusTag)`
  position: absolute;
  left: 24px;
  bottom: 24px;
  height: 44px;
  font-size: 17px;
  line-height: 44px;
`;

const Tile = styled(Link)`
  display: flex;
  flex-direction: column;

  &[data-tall] {
    grid-row: span 2;
  }

  &[data-tall] [data-flight-box] {
    flex: 1;
    height: auto;
    min-height: 560px;
  }

  @media (prefers-reduced-motion: no-preference) {
    &:active [data-flight-box] {
      transform: scale(0.985);
    }
  }

  ${media.hover} {
    @media (prefers-reduced-motion: no-preference) {
      &:hover [data-media] {
        transform: scale(1.03);
      }
    }

    &:hover [data-flight-loose="behind"] {
      scale: 1;
      opacity: 1;
      translate: var(--to);
    }
  }

  &:focus-visible {
    outline: 0;
  }

  &:focus-visible [data-flight-box] {
    outline: 2px solid ${color.focus};
    outline-offset: 4px;
  }

  ${TILE_SMALL} {
    &[data-tall] {
      grid-row: auto;
    }

    &[data-tall] [data-flight-box] {
      flex: none;
      height: 620px;
      min-height: 0;
    }
  }

  @container (max-width: 460px) {
    [data-flight-box] {
      height: 270px;
      border-radius: ${radius.tileSmall}px;
    }

    &[data-tall] [data-flight-box] {
      height: 480px;
    }

    [data-flight-box] [data-media="phone"] {
      width: 56%;
    }
  }
`;

/** The Filelog tile's tag moves through its statuses by itself. */
const useSteps = (running: boolean) => {
  const [step, setStep] = React.useState(WAITING);

  React.useEffect(() => {
    if (
      !running ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = window.setInterval(() => setStep((now) => now + 1), 2200);
    return () => window.clearInterval(timer);
  }, [running]);

  return step;
};

interface ProjectTileProps {
  project: Project;
  tall?: boolean;
}

const ProjectTile: React.FC<ProjectTileProps> = ({ project, tall }) => {
  const step = useSteps(project.id === "filelog");

  return (
    <Tile
      to={`/project/${project.id}`}
      data-tile=""
      data-tall={tall ? "" : undefined}
    >
      <Cover data-flight-box={project.id}>
        {project.id === "smartnas" &&
          stickers.map((sticker) => (
            <Sticker
              key={sticker.text}
              aria-hidden="true"
              data-flight-loose="behind"
              style={
                {
                  left: sticker.left,
                  top: sticker.top,
                  "--to": sticker.to,
                  background: sticker.background,
                  color: sticker.color,
                } as React.CSSProperties
              }
            >
              {sticker.text}
            </Sticker>
          ))}
        <MediaSlot
          id={project.id}
          objectPosition={objectPosition[project.id]}
        />
        {project.id === "filelog" && (
          <Tag step={step} aria-hidden="true" data-flight-loose="front" />
        )}
      </Cover>
      <TileCaption>
        <b>{project.name}</b>
        <span>{project.meta}</span>
      </TileCaption>
    </Tile>
  );
};

export default ProjectTile;
