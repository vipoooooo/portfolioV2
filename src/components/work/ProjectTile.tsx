import React from "react";
import styled from "@emotion/styled";
import { Link } from "react-router-dom";
import type { Project, ProjectId } from "../../data/portfolio.data";
import { color, ease, media, radius } from "../../theme/tokens";
import { PAGE_HEIGHT } from "../site/paged";
import MediaSlot from "../transition/MediaSlot";
import { mediaBox } from "../transition/mediaStyles";
import { TILE_SMALL, TileCaption } from "./tile";

const objectPosition: Partial<Record<ProjectId, string>> = {
  "eccc-website": "62% 50%",
};

const Cover = styled.div`
  ${mediaBox}
  --pad: 32px;
  flex: none;
  aspect-ratio: 3 / 2;
  border-radius: ${radius.tile}px;
  transition: transform 0.4s ${ease.out};

  [data-media] {
    transition: transform 0.6s ${ease.out}, filter 0.35s ease;
  }

  /* At night, until someone points at it. */
  --light: 0.84;

  &[data-flight-box="smartnas"] {
    --pad: 48px;
  }

  /* As far from the sides as from the top, and in a wide box as large as on its
     own page: see ProjectHero. */
  [data-media="phone"] {
    top: var(--pad);
    width: calc(100% - 2 * var(--pad));
    translate: -50% 0;
  }

  ${TILE_SMALL} {
    [data-media="phone"] {
      top: 44px;
      width: 44%;
    }
  }

  /* Taller than wide: the phone comes a little closer to the edges if it would
     end above the bottom, the devices are as large as the card is high, and of
     the photograph the laptop's own words are in view. */
  ${media.paged} {
    &[data-flight-box="smartnas"] {
      --pad: clamp(
        12px,
        (205cqw + 41px - ${PAGE_HEIGHT} + 16px) / 3.1,
        48px
      );
    }

    [data-media="phone"] {
      top: var(--pad);
      width: calc(100% - 2 * var(--pad));
    }

    [data-media="devices"] {
      left: auto;
      right: var(--pad);
      width: auto;
      height: calc(100% - 8px);
    }

    [data-media="picture"] {
      object-position: 48% 50% !important;
    }
  }
`;

const Tile = styled(Link)`
  display: flex;
  flex-direction: column;

  @container (min-width: 681px) {
    &[data-tall] {
      grid-row: span 2;
    }

    &[data-tall] [data-flight-box] {
      flex: 1;
      aspect-ratio: auto;
    }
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

    &:hover [data-flight-box] {
      --light: 1;
    }
  }

  &:focus-visible {
    outline: 0;
  }

  &:focus-visible [data-flight-box] {
    --light: 1;
    outline: 2px solid ${color.focus};
    outline-offset: 4px;
  }

  @container (max-width: 460px) {
    [data-flight-box] {
      border-radius: ${radius.tileSmall}px;
    }
  }

  ${media.paged} {
    && [data-flight-box] {
      flex: 1;
      height: auto;
      aspect-ratio: auto;
    }
  }
`;

const ProjectTile: React.FC<{ project: Project; tall?: boolean }> = ({ project, tall }) => {
  return (
    <Tile
      to={`/project/${project.id}`}
      data-tile=""
      data-tall={tall ? "" : undefined}
    >
      <Cover data-flight-box={project.id} data-card="">
        <MediaSlot
          id={project.id}
          objectPosition={objectPosition[project.id]}
        />
      </Cover>
      <TileCaption>
        <b>{project.name}</b>
        <span>{project.meta}</span>
      </TileCaption>
    </Tile>
  );
};

export default ProjectTile;
