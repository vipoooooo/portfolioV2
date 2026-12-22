import React from "react";
import styled from "@emotion/styled";
import StatusTag from "../shared/StatusTag";
import { WAITING } from "../shared/statuses";
import { stage } from "./stage";

const Stage = styled.button`
  ${stage}
`;

const Tag = styled(StatusTag)`
  --tag-padding: 24px;
  height: 56px;
  font-size: 21px;
  line-height: 56px;
  letter-spacing: -0.4px;
`;

const StatusDemo: React.FC = () => {
  const [step, setStep] = React.useState(WAITING);

  return (
    <Stage type="button" aria-live="polite" onClick={() => setStep(step + 1)}>
      <Tag step={step} />
    </Stage>
  );
};

export default StatusDemo;
