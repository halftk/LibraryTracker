import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import BarcodeScannerModal from '../BarcodeScannerModal.vue';

describe('BarcodeScannerModal.vue', () => {
  it('allows manual ISBN entry and emits cleaned barcode', async () => {
    const wrapper = mount(BarcodeScannerModal, {
      global: {
        stubs: {
          Teleport: true,
        },
      },
    });

    const input = wrapper.find('input[aria-label="Código ISBN o EAN"]');
    await input.setValue('978-84-376-0494-7');
    await wrapper.find('.scanner-manual-form').trigger('submit');

    expect(wrapper.emitted('detected')).toEqual([['9788437604947']]);
  });
});
