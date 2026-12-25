import { CanvasTexture } from "three";

const [WIDTH, HEIGHT] = [480, 640];

/** The count on the glass, on a dark disc so that no face gets in its way. */
export const makeMark = () => {
  const sheet = document.createElement("canvas");
  [sheet.width, sheet.height] = [WIDTH, HEIGHT];
  const picture = new CanvasTexture(sheet);
  let drawn = 0;
  return {
    picture,
    draw: (count: number) => {
      const pen = sheet.getContext("2d");
      if (count === drawn || !pen) return;
      drawn = count;
      pen.clearRect(0, 0, WIDTH, HEIGHT);
      if (count) {
        const [x, y, r] = [WIDTH / 2, HEIGHT - 122, 78];
        pen.fillStyle = "rgba(10,8,7,.66)";
        pen.beginPath();
        pen.arc(x, y, r, 0, 2 * Math.PI);
        pen.fill();
        pen.strokeStyle = "rgba(255,255,255,.85)";
        pen.lineWidth = 4;
        pen.beginPath();
        pen.arc(x, y, r - 8, 0, 2 * Math.PI);
        pen.stroke();
        pen.fillStyle = "#fff";
        pen.font = '600 104px "Funnel Display", Inter, sans-serif';
        pen.textAlign = "center";
        pen.textBaseline = "alphabetic";
        pen.fillText(String(count), x, y + 37);
      }
      picture.needsUpdate = true;
    },
  };
};
