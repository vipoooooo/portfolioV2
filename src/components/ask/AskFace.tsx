import React from "react";
import styled from "@emotion/styled";
import { color } from "../../theme/tokens";
import Face from "../face/Face";

const Circle = styled.span`
  display: grid;
  flex: none;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: ${color.baseHover};
`;

const AskFace: React.FC<{ busy?: boolean }> = ({ busy }) => (
  <Circle>
    <Face size={34} busy={busy} />
  </Circle>
);

export default AskFace;
