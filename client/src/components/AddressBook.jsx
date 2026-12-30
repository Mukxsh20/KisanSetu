import React, { useState } from 'react';
import { MapPin, Plus } from 'lucide-react';
import { Dialog, useMarket } from './Market';
import { useAuth } from '../context/AuthContext';

export function AddressText({ address: a }) {
  return (
    <div className="addressText">
      <strong>{a.label}</strong>
      <p>{[a.street, a.village, a.district, a.state, a.pincode].filter(Boolean).join(', ')}</p>
      <small>{a.contactPhone}</small>
    </div>
  );
}

const matches = (a, b) =>
  !!a &&
  !!b &&
  ['label', 'street', 'village', 'district', 'state', 'pincode', 'contactPhone'].every(
    (k) => (a[k] || '') === (b[k] || ''),
  );
export function AddressBook({ selected, onSelect }) {
  const { user } = useAuth();
  const { addresses, update, busy, error } = useMarket();
  const [editing, set] = useState(null);
  const [message, report] = useState('');
  const [deleting, confirm] = useState(null);
  async function save(e) {
    e.preventDefault();
    const address = Object.fromEntries(
      [...new FormData(e.currentTarget)].map(([key, value]) => [key, value.trim()]),
    );
    if (editing.once) address.label = 'This order';
    if (!address.label || address.street.length < 2 || !address.district || !address.state)
      return report('Please complete the address.');
    const list = [...addresses];
    list[editing.index] = address;
    if (!editing.once && !(await update({ addresses: list }))) return;
    if (
      editing.once ||
      editing.index === addresses.length ||
      matches(selected, addresses[editing.index])
    )
      onSelect?.(address);
    set(null);
  }
  function start(index, once = false, initial) {
    report('');
    set({
      index,
      once,
      initial: initial ||
        addresses[index] || {
          label: once ? 'This order' : 'Home',
          contactPhone: user.phone,
          district: user.location?.district,
          state: user.location?.state,
        },
    });
  }
  return (
    <div className="book">
      {addresses.map((a, i) => (
        <div className="line" key={i}>
          <div className="row between">
            {onSelect ? (
              <label className="row">
                <input
                  type="radio"
                  name="address"
                  checked={matches(selected, a)}
                  onChange={() => onSelect(a)}
                />
                <AddressText address={a} />
              </label>
            ) : (
              <AddressText address={a} />
            )}
            {i === 0 && <span className="tag">Default</span>}
          </div>
          <div className="row wrap">
            <button onClick={() => start(i)}>Edit</button>
            {i !== 0 && (
              <button
                disabled={busy}
                onClick={async () => {
                  if (await update({ addresses: [a, ...addresses.filter((_, j) => i !== j)] }))
                    onSelect?.(a);
                }}
              >
                Make default
              </button>
            )}
            <button onClick={() => confirm(i)}>Remove</button>
          </div>
        </div>
      ))}
      {onSelect && selected && !addresses.some((a) => matches(a, selected)) && (
        <div className="line">
          <AddressText address={selected} />
          <button onClick={() => start(addresses.length, true, selected)}>Edit</button>
        </div>
      )}
      {(addresses.length < 10 || onSelect) && (
        <button
          type="button"
          className="chip addAddress"
          onClick={() => start(addresses.length, addresses.length >= 10)}
        >
          <Plus size={17} />
          {addresses.length >= 10 ? 'Use a one-time address' : 'Add address'}
        </button>
      )}
      {deleting !== null && (
        <Dialog title="Remove address?" close={() => confirm(null)}>
          <p>Existing orders will keep their delivery details.</p>
          <button
            disabled={busy}
            className="action"
            onClick={async () => {
              const list = addresses.filter((_, i) => i !== deleting);
              if (await update({ addresses: list })) {
                confirm(null);
                if (matches(selected, addresses[deleting])) onSelect?.(list[0]);
              }
            }}
          >
            Remove address
          </button>
          {error && <p role="alert">{error}</p>}
        </Dialog>
      )}
      {editing && (
        <Dialog
          title={editing.index < addresses.length ? 'Edit address' : 'Delivery address'}
          close={() => set(null)}
        >
          <form className="address" onSubmit={save}>
            {Object.entries({
              label: 'Address name',
              street: 'House number and street',
              village: 'Village or town (optional)',
              district: 'District',
              state: 'State',
              pincode: 'PIN code',
              contactPhone: 'Phone',
            }).map(([key, title]) => (
              <label
                key={key}
                className={key === 'street' ? 'col-span-full' : ''}
                hidden={key === 'label' && editing.once}
              >
                {title}
                <input
                  className="field"
                  name={key}
                  disabled={key === 'label' && editing.once}
                  autoComplete={
                    {
                      street: 'address-line1',
                      village: 'address-line2',
                      district: 'address-level2',
                      state: 'address-level1',
                      pincode: 'postal-code',
                      contactPhone: 'tel',
                    }[key] || 'off'
                  }
                  required={key !== 'village'}
                  defaultValue={editing.initial[key] || ''}
                  minLength={key === 'street' ? 2 : 1}
                  maxLength={
                    key === 'pincode' ? 6 : key === 'contactPhone' ? 16 : key === 'label' ? 40 : 160
                  }
                  pattern={
                    key === 'pincode'
                      ? '[0-9]{6}'
                      : key === 'contactPhone'
                        ? '[+]?[0-9]{10,15}'
                        : undefined
                  }
                  title={
                    key === 'pincode'
                      ? 'Enter six digits'
                      : key === 'contactPhone'
                        ? 'Enter 10 to 15 digits'
                        : undefined
                  }
                  inputMode={
                    key === 'pincode' ? 'numeric' : key === 'contactPhone' ? 'tel' : 'text'
                  }
                />
              </label>
            ))}
            {onSelect && editing.index === addresses.length && addresses.length < 10 && (
              <label className="row rememberAddress">
                <input
                  type="checkbox"
                  checked={!editing.once}
                  onChange={(e) => set({ ...editing, once: !e.target.checked })}
                />{' '}
                Save to address book
              </label>
            )}
            {(message || error) && (
              <p role="alert" className="col-span-full">
                {message || error}
              </p>
            )}
            <button type="submit" className="action col-span-full" disabled={busy}>
              <MapPin />
              {editing.once ? 'Use this address' : 'Save address'}
            </button>
          </form>
        </Dialog>
      )}
    </div>
  );
}
