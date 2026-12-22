import { css } from "@emotion/react";
import { color, radius } from "../../theme/tokens";

/** The box each small demo stands in. */
export const stage = css`
  display: grid;
  place-items: center;
  width: 100%;
  height: 220px;
  border-radius: ${radius.tile}px;
  background: ${color.base};
`;
