import { color } from "../../theme/tokens";

/** The few words under the lettering on a back wall. Things stand before it. */
export const wallText = `
  margin-top: 12px;
  font-size: 15px;
  font-weight: 400;
  line-height: 22px;
  letter-spacing: normal;
  color: ${color.muted};

  @container (max-width: 620px) {
    margin-top: 8px;
  }
`;
