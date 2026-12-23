import type {Plugin} from '@docusaurus/types';

const REACT = /[\\/]node_modules[\\/](?:react|react-dom|scheduler)[\\/]/;

/**
 * Puts React in a file of its own beside the start-up script.
 *
 * Together they are 440 KB that a slowed phone starts in one go (about 190 ms, 2026-12-22), and nothing else on the page
 * can run meanwhile. Two files are two shorter turns, and a reader who comes back after a change to the docs still has
 * React's half.
 */
export default function reactApart(): Plugin {
  return {
    name: 'react-apart',
    configureWebpack: (_config, isServer) =>
      isServer
        ? {}
        : {optimization: {splitChunks: {cacheGroups: {react: {test: REACT, name: 'react', chunks: 'initial', priority: 50, enforce: true}}}}},
  };
}
