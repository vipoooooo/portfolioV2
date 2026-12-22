import styled from "@emotion/styled";
import { color, ease, font, media } from "../../theme/tokens";

/** Shared pieces of the new site: headings, pill buttons, contact footer. */
export const PageTitle = styled.h1`
  font: 500 44px/48px ${font.display};
  letter-spacing: -1.6px;
  color: ${color.headline};
  text-wrap: balance;

  span {
    color: ${color.subhead};
  }

  ${media.narrow} {
    font-size: 34px;
    line-height: 38px;
    letter-spacing: -1.1px;
  }
`;

export const SectionTitle = styled.h2`
  font: 500 30px/35px ${font.display};
  letter-spacing: -0.9px;
  color: ${color.ink};
  text-wrap: balance;

  ${media.narrow} {
    font-size: 26px;
    line-height: 31px;
  }
`;

export const PillLink = styled.a<{ tone?: "dark" | "base" }>`
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  gap: 9px;
  height: 44px;
  padding: 0 20px;
  border-radius: 32px;
  font-weight: 500;
  white-space: nowrap;
  background: ${({ tone }) => (tone === "dark" ? color.dark : color.base)};
  color: ${({ tone }) => (tone === "dark" ? color.page : color.ink)};
  transition: background-color 0.2s ease, transform 0.22s ${ease.out};

  ${media.hover} {
    &:hover {
      background: ${({ tone }) =>
        tone === "dark" ? color.darkHover : color.baseHover};
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    &:active {
      transform: scale(0.96);
    }
  }
`;

/** A row of pills that wraps. */
export const PillRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 24px;
`;
