import type { Address } from '../api/types';

export interface AddressFields {
  readonly city: string;
  readonly district: string;
  readonly street: string;
  readonly building: string;
  readonly apartment: string;
}

export type AddressField = keyof AddressFields;

export const EMPTY_ADDRESS: AddressFields = { city: '', district: '', street: '', building: '', apartment: '' };

export const ADDRESS_LIMITS: Readonly<Record<AddressField, number>> = {
  city: 100,
  district: 100,
  street: 255,
  building: 50,
  apartment: 50,
};

const REQUIRED: readonly AddressField[] = ['city', 'street'];

export function missingAddressFields(fields: AddressFields): readonly AddressField[] {
  return REQUIRED.filter((field) => fields[field].trim() === '');
}

function optional(value: string): string | null {
  const clean = value.trim();
  return clean === '' ? null : clean;
}

export function addressPayload(fields: AddressFields) {
  return {
    city: fields.city.trim(),
    district: optional(fields.district),
    street: fields.street.trim(),
    building: optional(fields.building),
    apartment: optional(fields.apartment),
  };
}

export function addressLine(address: Address): string {
  return [address.city, address.district, address.street, address.building, address.apartment]
    .filter((part) => part !== null && part.trim() !== '')
    .join(', ');
}
