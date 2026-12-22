import React, { useEffect, useState } from "react";
import { Box, Typography, Button, IconButton } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { review } from "../../data/smartnas.data";
import { showcaseData } from "../../data/smartnas.data";
import DetailLayout, {
  type DetailComponentProps,
} from "../../components/project-detail/DetailLayout";
import TitleWithDesc from "../../components/shared/TitleWithDesc";
import Divider from "../../components/shared/Divider";

export const UserReviewsCarousel = () => {
  const duplicatedReviews = [
    ...review,
    ...review,
    ...review,
    ...review,
    ...review,
  ];
  return (
    <Box
      sx={{
        width: "100vw",
        position: "relative",
        left: "50%",
        right: "50%",
        marginLeft: "-50vw",
        marginRight: "-50vw",
        overflow: "hidden",

        "&::before, &::after": {
          content: '""',
          position: "absolute",
          top: 0,
          bottom: 0,
          width: { xs: "40px", md: "80px" },
          zIndex: 1,
          pointerEvents: "none",
        },
        "&::before": {
          left: 0,
          background:
            "linear-gradient(90deg, rgba(11,12,13,1) 0%, rgba(11,12,13,0) 100%)",
        },
        "&::after": {
          right: 0,
          background:
            "linear-gradient(270deg, rgba(11,12,13,1) 0%, rgba(11,12,13,0) 100%)",
        },
      }}
    >
      <Box
        sx={{
          display: "flex",
          gap: "12px",
          alignItems: "flex-start",
          animation: "scrollReviews 32s linear infinite",
          willChange: "transform",
          "@keyframes scrollReviews": {
            "0%": { transform: "translateX(0)" },
            "100%": { transform: "translateX(-50%)" },
          },
        }}
      >
        {duplicatedReviews.map((item, index) => (
          <Box
            key={index}
            sx={{
              flex: "0 0 auto",
              width: { xs: "280px", md: "307px" },
              bgcolor: "#FFFFFF1A",
              borderRadius: "12px",
              p: "12px 16px",
              userSelect: "none",
            }}
          >
            <Box sx={{ display: "flex" }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Box
                  key={star}
                  sx={{
                    color: "#FFB112",
                    fontSize: "20px",
                    opacity: star <= item.rating ? 1 : 0.3,
                  }}
                >
                  ★
                </Box>
              ))}
            </Box>
            <Typography
              sx={{
                fontSize: "12px",
                fontWeight: 500,
                lineHeight: "21px",
              }}
            >
              {item.title}
            </Typography>
            <Typography
              sx={{
                fontSize: "12px",
                fontWeight: 400,
                lineHeight: "21px",
                color: "text.secondary",
              }}
            >
              {item.text}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
};

const RevampReasonSection = () => {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: "48px" }}>
      <TitleWithDesc
        title="Why we decided to do the revamp"
        description="SmartNas 3.0 started as a modular, flexible app, but years of added products, plans, and features caused it to drift from its original structure. Inconsistencies grew, navigation became harder, and the lack of a modern design system made the experience feel outdated and confusing for many users."
      />
      <UserReviewsCarousel />
    </Box>
  );
};

const DemoSection = () => {
  const [isVideoMounted, setIsVideoMounted] = useState(false);
  const [isVideoVisible, setIsVideoVisible] = useState(false);
  const animationDuration = 300;

  const handleOpenDemo = () => {
    if (isVideoMounted) {
      setIsVideoVisible(true);
      return;
    }
    setIsVideoMounted(true);
  };

  const handleCloseDemo = () => {
    setIsVideoVisible(false);
  };

  useEffect(() => {
    if (isVideoMounted) {
      const frame = requestAnimationFrame(() => setIsVideoVisible(true));
      return () => cancelAnimationFrame(frame);
    }
    return undefined;
  }, [isVideoMounted]);

  useEffect(() => {
    if (!isVideoVisible && isVideoMounted) {
      const timeoutId = window.setTimeout(() => {
        setIsVideoMounted(false);
      }, animationDuration);
      return () => window.clearTimeout(timeoutId);
    }
    return undefined;
  }, [isVideoVisible, isVideoMounted, animationDuration]);

  return (
    <>
      <Box
        sx={{
          position: "relative",
          borderRadius: "12px",
          overflow: "hidden",
          minHeight: "532px",
        }}
      >
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            backgroundImage: "url(/projects/smartnas/demo.webp)",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
        <Box
          sx={{
            position: "absolute",
            width: "100%",
            height: "100%",
            borderRadius: 3,
            p: "28px",
            overflow: "hidden",
            zIndex: 1,
            "&::before": {
              content: '""',
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(180deg, rgba(14, 39, 18, 0) 60%, #0E2712 100%)",
              opacity: 0.95,
              zIndex: 0,
              pointerEvents: "none",
              display: { xs: "block", md: "none" },
            },
            "& > *": {
              position: "relative",
              zIndex: 1,
            },
          }}
        >
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "flex-end",
              height: "100%",
              maxWidth: "400px",

              overflow: "hidden",
              zIndex: 1,
            }}
          >
            <Button
              disableRipple
              onClick={handleOpenDemo}
              sx={{
                width: "fit-content",
                bgcolor: "#FFFFFF",
                color: "#000000",
                borderRadius: "12px",
                px: "16px",
                py: "8px",
                mb: "24px",
                fontWeight: 600,
                fontSize: "15px",
                lineHeight: "24px",
                transition: "transform 150ms ease",
                "&:active": {
                  transform: "scale(0.97)",
                },
              }}
            >
              View demo
            </Button>
            <Typography variant="b1">
              A homepage designed around what truly matters.
            </Typography>
            <Typography variant="b2">
              Puts each user's essential data front and center: balance, plans,
              benefits, and shortcuts, all personalized, accessible, and easy to
              understand at a glance.
            </Typography>
          </Box>
        </Box>
      </Box>

      {isVideoMounted && (
        <Box
          onClick={handleCloseDemo}
          sx={{
            position: "fixed",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            bgcolor: isVideoVisible ? "rgba(0, 0, 0, 0.7)" : "rgba(0, 0, 0, 0)",
            transition: "background-color 300ms cubic-bezier(.215,.61,.355,1)",
            px: 2,
            zIndex: (theme) => theme.zIndex.modal + 1,
          }}
        >
          <Box
            onClick={(event) => event.stopPropagation()}
            sx={{
              position: "relative",
              width: { xs: "100%", md: "80%" },
              maxWidth: "1280px",
              borderRadius: "16px",
              overflow: "hidden",
              boxShadow: "0px 10px 40px rgba(0,0,0,0.4)",
              transform: isVideoVisible ? "scale(1)" : "scale(0.9)",
              opacity: isVideoVisible ? 1 : 0,
              transition:
                "transform 300ms cubic-bezier(.215, .61, .355, 1), opacity 300ms cubic-bezier(.215, .61, .355, 1)",
              willChange: "transform, opacity",
            }}
          >
            <IconButton
              aria-label="Close demo video"
              onClick={handleCloseDemo}
              sx={{
                position: "absolute",
                top: 8,
                right: 8,
                color: "#fff",
                bgcolor: "rgba(0,0,0,0.6)",
                "&:hover": {
                  bgcolor: "rgba(0,0,0,0.8)",
                },
                zIndex: 1,
              }}
            >
              <CloseIcon />
            </IconButton>
            <Box
              component="video"
              src="/projects/smartnas/screenRecord.mp4"
              controls
              autoPlay
              sx={{
                width: "100%",
                height: "auto",
                display: "block",
                backgroundColor: "#000",
              }}
            />
          </Box>
        </Box>
      )}
    </>
  );
};

export const CustomerTestimonialCard = () => (
  <Box
    sx={{
      position: "relative",
      width: "100%",
      maxWidth: "1120px",
      mx: "auto",
      overflow: "hidden",
      borderRadius: "16px",
      background: "linear-gradient(96.72deg, #0F0D0D 0%, #210C0C 100%)",
    }}
  >
    <Box
      sx={{
        position: "relative",
        zIndex: 0,
        display: "grid",
        gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
        gap: { xs: 8, md: 4 },
      }}
    >
      <Box
        sx={{
          position: { xs: "relative", sm: "absolute" },
          top: { xs: 40, sm: 75 },
          right: { xs: 0, sm: 70 },
          scale: { xs: 1, sm: 1.2 },
          mx: { xs: "auto", sm: 0 },
          px: { xs: "24px", sm: 0 },
          justifyContent: { xs: "center", md: "flex-end" },
        }}
      >
        <Box
          component="img"
          src="/projects/smartnas/review.webp"
          alt="SmartNas app interface with user"
          sx={{
            width: "100%",
            maxWidth: "761px",
            maxHeight: "322px",
            objectFit: { xs: "contain", sm: "cover" },
            display: "block",
          }}
        />
      </Box>
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          gap: "10px",
          height: { xs: "fit-content", sm: "322px" },
          justifyContent: "flex-end",
          p: "28px",
          mt: { xs: "-28px", sm: 0 },
        }}
      >
        <Typography variant="t1" sx={{ lineHeight: "36px" }}>
          I open SmartNas every day, but it still shows me things I never use.
          Why doesn't the app focus on what matters to me?
        </Typography>
        <Typography
          sx={{
            color: "text.secondary",
            fontSize: "16px",
            fontWeight: 400,
          }}
        >
          — Customer, 2023
        </Typography>
      </Box>
    </Box>
  </Box>
);

const AppShowcase = () => {
  return (
    <Box
      sx={{
        width: "100%",
        display: "flex",
        justifyContent: "center",
      }}
    >
      <Box sx={{ width: "100%" }}>
        <TitleWithDesc
          title="Result"
          description="After months of user research, design iteration, internal reviews,
            and usability testing, we finally came up with the final product
            that not only supports all the complexity of the business but also
            modernizes and delivers a personalized experience tailored to each
            user."
        />

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "repeat(1, 1fr)",
              sm: "repeat(2, 1fr)",
              md: "repeat(3, 1fr)",
            },
            gap: "100px 32px",
            mt: "48px",
          }}
        >
          {showcaseData.map((item, index) => (
            <Box key={index} sx={{ textAlign: "center" }}>
              <Box
                sx={{
                  position: "relative",
                  width: "100%",
                  maxWidth: "260px",
                  mx: "auto",
                  display: "block",
                }}
              >
                <Box
                  component="img"
                  src={item.src}
                  alt={item.label}
                  sx={{
                    position: "absolute",
                    top: "50%",
                    left: "50%",
                    transform: "translate(-50%, -50%)",
                    width: "96.4%",
                    objectFit: "cover",
                    display: "block",
                    zIndex: 0,
                    borderRadius: "24px",
                  }}
                />

                <Box
                  component="img"
                  src="/projects/smartnas/iphoneFrame.webp"
                  alt="iPhone Frame"
                  sx={{
                    left: -14,
                    position: "relative",
                    width: "111%",
                    display: "block",
                    zIndex: 1,
                    mb: "12px",
                  }}
                />
              </Box>

              <Typography
                variant="b2"
                sx={{ fontWeight: 500 }}
              >
                {item.label}
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
};

const Smartnas: React.FC<DetailComponentProps> = (props) => (
  <DetailLayout
    {...props}
    bannerSrc="/projects/smartnas/banner.webp"
    maxWidth="1120px"
    isQrcode
  >
    <DemoSection />
    <Divider />
    <CustomerTestimonialCard />
    <RevampReasonSection />
    <Divider />
    <AppShowcase />
    <Divider />
    <TitleWithDesc
      title="Closing Thought"
      description="I'm proud to have led the redesign of SmartNas, transforming it into a user-centric platform that truly meets the needs of its diverse user base. This project reinforced my belief in the power of user research and iterative design in creating meaningful digital experiences. The new SmartNas not only enhances usability but also sets a new standard for how complex applications can be both functional and delightful."
    />
  </DetailLayout>
);

export default Smartnas;
