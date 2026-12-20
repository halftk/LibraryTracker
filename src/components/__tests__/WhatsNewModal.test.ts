import { describe, it, expect, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import WhatsNewModal from '../WhatsNewModal.vue';
import { APP_VERSION, hasUnseenUpdate } from '../../lib/changelog';

describe('WhatsNewModal.vue', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('displays latest release highlights in simple language and marks version as seen on close', async () => {
    expect(hasUnseenUpdate()).toBe(true);

    const wrapper = mount(WhatsNewModal, {
      global: {
        stubs: {
          Teleport: true,
        },
      },
    });

    expect(wrapper.text()).toContain(`Versión ${APP_VERSION}`);
    expect(wrapper.text()).toContain('¡App actualizada!');
    expect(wrapper.text()).not.toContain('IndexedDB');

    await wrapper.find('.whatsnew-ok-btn').trigger('click');

    expect(wrapper.emitted('close')).toBeTruthy();
    expect(hasUnseenUpdate()).toBe(false);
  });
});
