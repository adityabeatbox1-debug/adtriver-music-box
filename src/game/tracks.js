export const TRACKS = [
  {
    title: "Chemtrails Over The Country Club",
    artist: "Lana Del Rey",
    effect: "dust",
    tempo: 0.34,
    rootMidi: 62,
    pattern: [0, 7, 11, 14, 12, 7, 4, 2, 0, 4, 9, 12],
    tint: 0xffd28d,
    audioKey: "TRACK_1_AUDIO",
  },
  {
    title: "Let The Light In",
    artist: "Lana Del Rey",
    effect: "dust",
    tempo: 0.31,
    rootMidi: 60,
    pattern: [0, 4, 7, 12, 16, 12, 9, 7, 4, 7, 12, 14],
    tint: 0xffe3a8,
    audioKey: "TRACK_2_AUDIO",
  },
  {
    title: "My Love Mine All Mine",
    artist: "Mitski",
    effect: "hearts",
    tempo: 0.38,
    rootMidi: 57,
    pattern: [0, 5, 9, 12, 9, 5, 2, 5, 7, 10, 14, 10],
    tint: 0xff7ea8,
    audioKey: "TRACK_3_AUDIO",
  },
  {
    title: "Pink in the Night",
    artist: "Mitski",
    effect: "hearts",
    tempo: 0.28,
    rootMidi: 65,
    pattern: [0, 3, 7, 10, 15, 10, 7, 3, 5, 8, 12, 17],
    tint: 0xff557a,
    audioKey: "TRACK_4_AUDIO",
  },
];

export function wrapTrackIndex(index) {
  return (index + TRACKS.length) % TRACKS.length;
}
