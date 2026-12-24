export interface RecordInfo {
  id: string;
  title: string;
  artist: string;
  /** Paper of the sleeve and the label, and the ink on it. */
  paper: string;
  ink: string;
  /** The vinyl. Black unless it says something else. */
  vinyl?: string;
  /** Square picture for the sleeve and the label. */
  cover?: string;
  /** Thirty seconds of the song, from Apple Music. */
  preview?: string;
  /** Where to hear all of it. Every preview must have one. */
  link?: string;
}

/** The front one comes first; the player goes through all of them. */
export const records: RecordInfo[] = [
  {
    id: "how-sweet", title: "How Sweet", artist: "NewJeans",
    paper: "#0b0b0d", ink: "#f4694f",
    cover: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/bf/68/ca/bf68ca64-4acd-543f-bc78-455f11f06105/196922889738_Cover.jpg/600x600bb.jpg",
    preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/4d/f8/ec/4df8ec06-579b-0b92-1c4d-d8714cc5d1bc/mzaf_8361635933595309894.plus.aac.p.m4a",
    link: "https://music.apple.com/kh/album/how-sweet/1744448415?i=1744448416",
  },
  {
    id: "khloy-sne", title: "ខ្លុយស្នេហ៍ត្នោតទេរ", artist: "Preap Sovath",
    paper: "#6b4a1f", ink: "#f7e3b0",
    cover: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/11/c8/31/11c831fa-bd4f-1758-6fb6-a8db0ad64758/859750434890_cover.jpg/600x600bb.jpg",
    preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/a5/10/7e/a5107e3c-c6f7-6ced-3608-48242f9d5eb9/mzaf_13637964830597532989.plus.aac.p.m4a",
    link: "https://music.apple.com/kh/album/%E1%9E%81-%E1%9E%9B-%E1%9E%99%E1%9E%9F-%E1%9E%93-%E1%9E%A0-%E1%9E%8F-%E1%9E%93-%E1%9E%8F%E1%9E%91-%E1%9E%9A/6831297529?i=6831297532",
  },
];
