// The peoplehub theme. `astryx experimental theme editor` wrote this file once and never changes it again.
// The checked settings live in peoplehub.settings.json and the generated peoplehub.settings.ts;
// change them with `astryx experimental theme editor set peoplehub ...`. Add your own changes below: they win over the settings.
import {defineTheme} from '@astryxdesign/core/theme';
import {peoplehubSettings} from './peoplehub.settings';

export const peoplehubTheme = defineTheme({
  extends: peoplehubSettings,
  name: 'peoplehub',
});
