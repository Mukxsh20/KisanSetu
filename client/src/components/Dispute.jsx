import React, { useState } from 'react';
import { deskApi } from '../api/client';
import { Dialog } from './Market';
export default function Dispute({ order, refresh }) {
  const [open, set] = useState(false),
    [working, wait] = useState(false),
    [error, warn] = useState('');
  const d = order.dispute;
  if (d?.status)
    return (
      <details className="line">
        <summary className="cursor-pointer">Dispute · {d.status}</summary>
        <p>
          {d.openedBy} · {d.reason}
        </p>
        {d.resolution && (
          <p>
            <b>Admin decision</b> {d.resolution}
          </p>
        )}
      </details>
    );
  return (
    <>
      <button className="chip" onClick={() => set(true)}>
        Report an issue
      </button>
      {open && (
        <Dialog title="Open a dispute" close={() => set(false)}>
          <p>
            Describe the issue with order #{order._id.slice(-8)}. The other party and a marketplace
            administrator can read this message. Leave out payment credentials.
          </p>
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              wait(true);
              try {
                await deskApi.dispute(order._id, e.currentTarget.reason.value);
                set(false);
                refresh();
              } catch (err) {
                warn(err.response?.data?.message || 'Unable to open a dispute.');
              } finally {
                wait(false);
              }
            }}
          >
            <label>
              What happened?
              <textarea className="field" required minLength={3} maxLength={500} name="reason" />
            </label>
            {error && <p role="alert">{error}</p>}
            <button disabled={working} className="action">
              Send for review
            </button>
          </form>
        </Dialog>
      )}
    </>
  );
}
