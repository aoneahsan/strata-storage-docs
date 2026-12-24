import { translate } from '@docusaurus/Translate';
import type { Platform } from '@site/src/data/ecosystem';

/** The words around the product lists, read at render so every locale gets its own. */
export function ecosystemWords() {
  return {
    title: translate({ id: 'ecosystem.title', message: 'More from Zaions' }),
    intro: translate({ id: 'ecosystem.intro', message: 'Other apps and packages by Ahsan Mahmood, published by Zaions.' }),
    all: (count: number) => translate({ id: 'ecosystem.all', message: 'See all {count} products' }, { count: String(count) }),
    visit: (name: string) => translate({ id: 'ecosystem.visit', message: 'Visit {name}' }, { name }),
    newTab: translate({ id: 'ecosystem.newTab', message: 'opens in a new tab' }),
    details: translate({ id: 'ecosystem.details', message: 'Details' }),
    detailsAbout: (name: string) => translate({ id: 'ecosystem.detailsAbout', message: 'about {name}' }, { name }),
    carousel: translate({ id: 'ecosystem.carousel', message: 'carousel' }),
    slide: translate({ id: 'ecosystem.slide', message: 'slide' }),
    products: translate({ id: 'ecosystem.products', message: 'Products' }),
    previous: translate({ id: 'ecosystem.previous', message: 'Previous product' }),
    next: translate({ id: 'ecosystem.next', message: 'Next product' }),
    play: translate({ id: 'ecosystem.play', message: 'Play' }),
    pause: translate({ id: 'ecosystem.pause', message: 'Pause' }),
    position: (at: number, total: number) => translate({ id: 'ecosystem.position', message: '{at} of {total}' }, { at: String(at), total: String(total) }),
    view: translate({ id: 'ecosystem.view', message: 'View' }),
    views: {
      grid: translate({ id: 'ecosystem.view.grid', message: 'Cards' }),
      list: translate({ id: 'ecosystem.view.list', message: 'List' }),
      table: translate({ id: 'ecosystem.view.table', message: 'Table' }),
    },
    columns: [
      translate({ id: 'ecosystem.column.product', message: 'Product' }),
      translate({ id: 'ecosystem.column.does', message: 'What it does' }),
      translate({ id: 'ecosystem.column.runsOn', message: 'Runs on' }),
      translate({ id: 'ecosystem.column.links', message: 'Links' }),
    ],
    runsOn: (platforms: string) => translate({ id: 'ecosystem.runsOn', message: 'Runs on: {platforms}' }, { platforms }),
    start: translate({ id: 'ecosystem.start', message: 'How you start' }),
    know: translate({ id: 'ecosystem.know', message: 'Worth knowing first' }),
    docs: translate({ id: 'ecosystem.docs', message: 'Read its docs' }),
    allProducts: translate({ id: 'ecosystem.allProducts', message: 'All products' }),
    nextProduct: (name: string) => translate({ id: 'ecosystem.nextProduct', message: 'Next: {name}' }, { name }),
  };
}

/** Product and platform names stay as they are written everywhere; only the two common nouns are translated. */
export function platformNames(platforms: readonly Platform[]): string {
  const names: Record<Platform, string> = {
    web: translate({ id: 'ecosystem.platform.web', message: 'Web' }),
    android: 'Android',
    extension: translate({ id: 'ecosystem.platform.extension', message: 'Browser extension' }),
    npm: 'npm', windows: 'Windows', macos: 'macOS', linux: 'Linux',
    desktop: translate({ id: 'ecosystem.platform.desktop', message: 'Desktop' }),
    flutter: 'Flutter', wordpress: 'WordPress',
  };
  return platforms.map((platform) => names[platform]).join(', ');
}
