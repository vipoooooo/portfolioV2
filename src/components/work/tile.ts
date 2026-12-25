import styled from "@emotion/styled";
import { color, media } from "../../theme/tokens";

/** The tiles stack in one column when their grid is this narrow. */
export const TILE_SMALL = "@container (max-width: 680px)";

export const TileCaption = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 16px;
  height: 40px;
  padding: 14px 4px 0;
  line-height: 26px;

  ${media.paged} {
    padding-inline: 14px;
  }

  b {
    font-weight: 600;
    color: ${color.ink};
  }

  span {
    color: ${color.muted};
  }
`;
