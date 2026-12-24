import { StyleSheet, View } from 'react-native';
import type { Address, Uuid } from '../../api/types';
import { ADDRESS_LIMITS, addressLine, type AddressField, type AddressFields } from '../../lib/address';
import { useT } from '../../lib/i18n';
import { spacing } from '../../theme';
import { Title } from '../text';
import { TextField } from '../text-field';
import { Option } from './option';

const FIELDS: readonly AddressField[] = ['city', 'district', 'street', 'building', 'apartment'];

export interface AddressStepProps {
  readonly addresses: readonly Address[];
  readonly selectedId: Uuid | null;
  readonly fields: AddressFields;
  readonly missing: readonly AddressField[];
  readonly disabled: boolean;
  readonly onSelect: (id: Uuid | null) => void;
  readonly onChange: (fields: AddressFields) => void;
}

export function AddressStep({ addresses, selectedId, fields, missing, disabled, onSelect, onChange }: AddressStepProps) {
  const t = useT('checkout');
  return (
    <View style={styles.group}>
      <Title>{t('address')}</Title>
      {addresses.map((address) => (
        <Option
          key={address.id}
          label={address.label ?? address.city}
          detail={addressLine(address)}
          selected={selectedId === address.id}
          disabled={disabled}
          onPress={() => onSelect(address.id)}
        />
      ))}
      {addresses.length === 0 ? null : (
        <Option label={t('newAddress')} selected={selectedId === null} disabled={disabled} onPress={() => onSelect(null)} />
      )}
      {selectedId !== null
        ? null
        : FIELDS.map((field) => (
            <TextField
              key={field}
              label={t(field)}
              value={fields[field]}
              onChangeText={(value) => onChange({ ...fields, [field]: value })}
              maxLength={ADDRESS_LIMITS[field]}
              editable={!disabled}
              error={missing.includes(field) ? t('required') : null}
            />
          ))}
    </View>
  );
}

const styles = StyleSheet.create({ group: { gap: spacing[3] } });
