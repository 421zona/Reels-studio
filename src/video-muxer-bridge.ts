import { Muxer, ArrayBufferTarget } from 'mp4-muxer';

declare global {
  interface Window {
    __Mp4Muxer?: {
      Muxer: typeof Muxer;
      ArrayBufferTarget: typeof ArrayBufferTarget;
    };
  }
}

window.__Mp4Muxer = {
  Muxer,
  ArrayBufferTarget,
};
