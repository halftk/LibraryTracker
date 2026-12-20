import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import UserMenu from '../UserMenu.vue';

describe('UserMenu.vue', () => {
  const mountMenu = () =>
    mount(UserMenu, {
      global: {
        stubs: {
          Teleport: true,
          Transition: false,
          ImportExportModal: true,
          GameSearch: true,
          AddGameModal: true,
          BookSearch: true,
          AddBookModal: true,
        },
      },
    });

  it('renders settings gear button and opens options dropdown without IndexedDB or user profile references', async () => {
    const wrapper = mountMenu();

    const settingsBtn = wrapper.find('.settings-btn');
    expect(settingsBtn.exists()).toBe(true);
    expect(settingsBtn.attributes('aria-label')).toBe('Ajustes');

    await settingsBtn.trigger('click');

    expect(wrapper.text()).toContain('Ajustes');
    expect(wrapper.text()).toContain('Google Drive');
    expect(wrapper.text()).toContain('Copias de seguridad e importación');
    expect(wrapper.text()).toContain('Instalar App');
    expect(wrapper.text()).not.toContain('IndexedDB');
    expect(wrapper.text()).not.toContain('Biblioteca Local');
  });
});
