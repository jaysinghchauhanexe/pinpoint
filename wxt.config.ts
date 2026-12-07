import { defineConfig } from 'wxt';

export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-react'],
  dev: {
    server: {
      port: 3099,
    },
  },
  manifest: {
    name: 'Pinpoint',
    description:
      'Click any element on localhost, describe the change you want, and generate a structured prompt for your AI coding agent.',
    permissions: ['activeTab', 'scripting', 'storage'],
    host_permissions: ['http://*/*'],
    action: {
      default_title: 'Toggle Pinpoint Selection Mode (Alt+Shift+P)',
    },
    commands: {
      'toggle-selection-mode': {
        suggested_key: {
          default: 'Alt+Shift+P',
          mac: 'Alt+Shift+P',
        },
        description: 'Toggle Pinpoint element selection mode',
      },
    },
  },
});
