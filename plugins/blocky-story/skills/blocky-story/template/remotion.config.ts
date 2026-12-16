import { Config } from "@remotion/cli/config";

// Three.js renders on one WebGL canvas: several render tabs at once can return garbled (tiled) frames,
// so render with one tab. On a server without a GPU also pass --gl=swangle.
Config.setConcurrency(1);
