import { EMPTY_ADDRESS, addressLine, addressPayload, missingAddressFields } from './address';

describe('address form', () => {
  it('needs a city and a street, as the API does', () => {
    expect(missingAddressFields(EMPTY_ADDRESS)).toEqual(['city', 'street']);
    expect(missingAddressFields({ ...EMPTY_ADDRESS, city: ' ', street: 'Nizami' })).toEqual(['city']);
  });

  it('trims what it sends and leaves empty fields out', () => {
    expect(addressPayload({ ...EMPTY_ADDRESS, city: ' Bakı ', street: 'Nizami', building: ' ' })).toEqual({
      city: 'Bakı',
      district: null,
      street: 'Nizami',
      building: null,
      apartment: null,
    });
  });

  it('writes a saved address on one line', () => {
    const saved = { id: 'a', label: 'Ev', city: 'Bakı', district: null, street: 'Nizami', building: '5', apartment: '', defaultAddress: true };
    expect(addressLine(saved)).toBe('Bakı, Nizami, 5');
  });
});
