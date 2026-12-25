import type { ProjectId } from "../../data/portfolio.data";

/**
 * Each project has one picture, shared by its tile and its page. React never
 * owns these nodes, so changing page only moves them and a playing video
 * carries on where it was.
 */
const elements = new Map<ProjectId, HTMLElement>();

const createPhone = () => {
  const phone = document.createElement("div");
  const video = document.createElement("video");
  video.src = "/projects/smartnas/screenRecord.mp4";
  video.poster = "/work/smart.jpg";
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = "none";
  video.setAttribute("aria-label", "SmartNas app in use");
  phone.append(video);
  phone.dataset.media = "phone";
  return phone;
};

const createPicture = (src: string) => {
  const image = document.createElement("img");
  image.alt = "";
  image.decoding = "sync";
  image.src = src;
  image.dataset.media = "picture";
  return image;
};

const create: Record<ProjectId, () => HTMLElement> = {
  smartnas: createPhone,
  "eccc-website": () => createPicture("/work/eccc.webp"),
  filelog: () => {
    const devices = createPicture("/work/final.webp");
    // Its shape is known before it has loaded.
    [devices.width, devices.height] = [1206, 988];
    devices.dataset.media = "devices";
    return devices;
  },
};

export const getMediaElement = (id: ProjectId): HTMLElement => {
  let element = elements.get(id);
  if (!element) {
    element = create[id]();
    elements.set(id, element);
  }
  return element;
};
