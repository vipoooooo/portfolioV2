import React from "react";
import styled from "@emotion/styled";
import type { Section, SectionExtra } from "../../data/portfolio.data";
import { atNight, color, dimmed, media, radius, spotlit } from "../../theme/tokens";
import InViewVideo from "../shared/InViewVideo";
import { sectionId } from "../site/useActiveSection";
import { PillLink, PillRow, SectionTitle } from "../site/ui";

const Block = styled.section`
  padding-top: 76px;

  p {
    margin-top: 12px;
    text-wrap: pretty;
  }

  ${media.narrow} {
    padding-top: 56px;
  }
`;

const Frame = styled.div`
  margin-top: 28px;
  overflow: hidden;
  border-radius: ${radius.card}px;
  background: ${color.wash};

  img,
  video {
    width: 100%;
    height: auto;
    ${dimmed()}
  }

  /* A picture without a background of its own stands in a room. */
  &[data-room] {
    position: relative;
    isolation: isolate;
    background: ${color.base};

    &::after {
      content: "";
      position: absolute;
      z-index: -1;
      inset: 0;
      ${spotlit}
    }

    ${atNight} {
      --glow: 1;
    }
  }
`;

const Caption = styled.figcaption`
  padding: 10px 4px 0;
  font-size: 14px;
  line-height: 20px;
  color: ${color.muted};
`;

const Quotes = styled.ul`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-top: 28px;

  li {
    padding: 20px;
    border-radius: ${radius.card}px;
    font-size: 15px;
    line-height: 22px;
    background: ${color.base};
    color: ${color.ink};
  }

  b {
    display: block;
    margin-bottom: 6px;
    font-weight: 600;
  }

  ${media.narrow} {
    grid-template-columns: 1fr;
  }
`;

/** Two next to each other, as large as the pictures are sharp. */
const Pages = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px 20px;
  margin-top: 28px;

  figure > div {
    margin-top: 0;
  }

  ${media.narrow} {
    grid-template-columns: 1fr;
  }
`;

const Screens = styled.div`
  display: flex;
  gap: 20px;
  margin: 28px -4px 0;
  padding: 32px 28px;
  overflow-x: auto;
  border-radius: ${radius.tileSmall}px;
  background: ${color.base};
  scroll-snap-type: x proximity;
  scrollbar-width: none;

  figure {
    flex: none;
    text-align: center;
    scroll-snap-align: center;
  }

  figcaption {
    color: ${color.ink};
  }
`;

/** The frame picture has a hole for the screen, 13px in from each side. */
const Phone = styled.div`
  position: relative;
  width: 200px;
  height: 403px;

  /* Black glass under the frame, so no background shows at the hole's edge. */
  &::before {
    content: "";
    position: absolute;
    inset: 9px;
    border-radius: 30px;
    background: #000000;
  }
`;

const Screen = styled.img`
  position: absolute;
  /* A little larger than the hole, so its soft edges sit under the frame. */
  left: 12px;
  top: 10.5px;
  width: 176px;
  border-radius: 24px;
`;

const PhoneFrame = styled.img`
  position: absolute;
  inset: 0;
  width: 100%;
`;

const Extra: React.FC<{ extra: SectionExtra }> = ({ extra }) => {
  switch (extra.kind) {
    case "image":
      return (
        <Frame data-room={extra.src.endsWith(".webp") ? "" : undefined}>
          <img
            src={extra.src}
            alt={extra.alt}
            loading="lazy"
            style={{ aspectRatio: extra.ratio }}
          />
        </Frame>
      );
    case "video":
      return (
        <figure>
          <Frame>
            <InViewVideo
              src={extra.src}
              poster={extra.poster}
              aria-label={extra.caption}
              style={{ aspectRatio: "1584 / 1080" }}
            />
          </Frame>
          <Caption>{extra.caption}</Caption>
        </figure>
      );
    case "videos":
      return extra.items.map((item) => (
        <figure key={item.src}>
          <Frame>
            <InViewVideo
              src={item.src}
              poster={item.poster}
              aria-label={item.caption}
              style={{ aspectRatio: "1152 / 720" }}
            />
          </Frame>
          <Caption>{item.caption}</Caption>
        </figure>
      ));
    case "quotes":
      return (
        <Quotes>
          {extra.items.map((quote) => (
            <li key={quote.title}>
              <b>{quote.title}</b>
              {quote.text}
            </li>
          ))}
        </Quotes>
      );
    case "screens":
      return (
        <Screens tabIndex={0} role="group" aria-label="App screens">
          {extra.items.map((screen) => (
            <figure key={screen.src}>
              <Phone>
                <Screen
                  src={screen.src}
                  alt={`${screen.label} screen`}
                  loading="lazy"
                />
                <PhoneFrame src="/work/frame.png" alt="" />
              </Phone>
              <Caption>{screen.label}</Caption>
            </figure>
          ))}
        </Screens>
      );
    case "pages":
      return (
        <Pages>
          {extra.items.map((item) => (
            <figure key={item.src}>
              <Frame>
                <img
                  src={item.src}
                  alt={item.alt}
                  loading="lazy"
                  style={{ aspectRatio: "918 / 574" }}
                />
              </Frame>
              <Caption>{item.caption}</Caption>
            </figure>
          ))}
        </Pages>
      );
    case "links":
      return (
        <PillRow>
          {extra.items.map((link) => (
            <PillLink
              key={link.href}
              tone="dark"
              href={link.href}
              target="_blank"
              rel="noopener"
            >
              {link.label}
            </PillLink>
          ))}
        </PillRow>
      );
  }
};

interface ProjectSectionProps {
  section: Section;
  index: number;
}

const ProjectSection: React.FC<ProjectSectionProps> = ({ section, index }) => (
  <Block id={sectionId(index)}>
    <SectionTitle>{section.title}</SectionTitle>
    <p>{section.text}</p>
    {section.extra && <Extra extra={section.extra} />}
  </Block>
);

export default ProjectSection;
