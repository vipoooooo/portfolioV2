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
    id: "who-knows", title: "Who Knows", artist: "Daniel Caesar",
    paper: "#6d1a1c", ink: "#f3ded6",
    cover: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/3b/c0/c5/3bc0c51d-33f2-ee19-e148-6d8f2c50df24/25UMGIM90843.rgb.jpg/600x600bb.jpg",
    preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/f2/af/b0/f2afb01b-42c5-7803-be2f-b7365c9a928a/mzaf_17144887126595930673.plus.aac.p.m4a",
    link: "https://music.apple.com/kh/album/who-knows/1839352404?i=1839352411",
  },
  {
    id: "whatever", title: "Whatever", artist: "Oasis",
    paper: "#dfe3e6", ink: "#16181a",
    cover: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/a1/2a/6c/a12a6c65-fc8d-a61e-762c-42860d181bd2/884977638448.jpg/600x600bb.jpg",
    preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/d2/3b/71/d23b71df-b9bf-942e-e804-c707b5950c69/mzaf_1141421831687979649.plus.aac.p.m4a",
    link: "https://music.apple.com/kh/album/whatever/537714887?i=537715487",
  },
  {
    id: "creep", title: "Creep", artist: "Radiohead",
    paper: "#f0b323", ink: "#3a2470",
    cover: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/78/a4/ec/78a4ec7b-c6d6-c9c8-441b-660486e56a89/634904077969.png/600x600bb.jpg",
    preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/91/07/a1/9107a13f-9179-34a9-89d6-a9569777195c/mzaf_9360083878255871917.plus.aac.p.m4a",
    link: "https://music.apple.com/kh/album/creep/1097862062?i=1097862231",
  },
  {
    id: "cherry-flavoured", title: "cherry flavoured love inside your heart", artist: "wave to earth",
    paper: "#5f86c4", ink: "#f4f7fb",
    cover: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/a4/d4/a2/a4d4a2fe-9f63-d0bb-9b98-ce5bb1fe9dd1/820233766517.jpg/600x600bb.jpg",
    preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/da/3e/fb/da3efb39-bbcf-a711-b540-40e996f771d8/mzaf_17994232576317581251.plus.aac.p.m4a",
    link: "https://music.apple.com/kh/album/cherry-flavoured-love-inside-your-heart/6795233510?i=6795233955",
  },
  {
    id: "best-friend", title: "Best Friend", artist: "Rex Orange County",
    paper: "#f7f5f1", ink: "#8a4a26",
    cover: "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/0c/91/b6/0c91b6a8-f22c-5259-0e0b-466db559ef98/5054526415454_1.jpg/600x600bb.jpg",
    preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/c4/55/c9/c455c908-45bf-ab08-32de-0b7d3ca8518a/mzaf_13599864311314837523.plus.aac.p.m4a",
    link: "https://music.apple.com/kh/album/best-friend/1286662463?i=1286662899",
  },
  {
    id: "last-night-on-earth", title: "Last Night On Earth", artist: "Green Day",
    paper: "#17100c", ink: "#f0c419",
    cover: "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/58/f6/69/58f6698b-aa6c-6bcc-1fa7-38df93047506/093624947837.jpg/600x600bb.jpg",
    preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/10/dc/c9/10dcc94b-bec0-dda6-a812-67324d922d27/mzaf_3438527222454599900.plus.aac.p.m4a",
    link: "https://music.apple.com/kh/album/last-night-on-earth/1156538220?i=1156539437",
  },
  {
    id: "great-expectation", title: "Great Expectation", artist: "Sienna Spiro",
    paper: "#ee7f55", ink: "#2a1712",
    cover: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/c6/1e/1b/c61e1b6d-e9dd-40ca-916a-223e1dc5a269/26UMGIM51349.rgb.jpg/600x600bb.jpg",
    preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/b1/dd/1a/b1dd1afc-e1a9-2f39-6673-bcddd99bb716/mzaf_13587280435477128711.plus.aac.p.m4a",
    link: "https://music.apple.com/kh/album/great-expectation/6769553652?i=6769553656",
  },
  {
    id: "grenade", title: "Grenade", artist: "Bruno Mars",
    paper: "#f4b223", ink: "#1c1a17",
    cover: "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/98/ae/c2/98aec2e1-3be4-0311-1b44-69348fc87abb/075679956484.jpg/600x600bb.jpg",
    preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/6f/aa/8f/6faa8f47-0994-86a6-e957-c17e544e5398/mzaf_16091907750497124617.plus.aac.p.m4a",
    link: "https://music.apple.com/kh/album/grenade/576670451?i=576670458",
  },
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
