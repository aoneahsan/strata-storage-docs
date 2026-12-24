import React from 'react';
import ComponentTypes from '@theme-original/NavbarItem/ComponentTypes';
import LanguageMenu from '@site/src/components/LanguageMenu';

/** The globe stays in the bar on a phone too, so the phone's menu leaves it out. */
const Language = ({ mobile }: { readonly mobile?: boolean }): React.ReactElement | null => (mobile ? null : <LanguageMenu place="header" />);

export default { ...ComponentTypes, 'custom-language': Language };
