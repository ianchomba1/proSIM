import React, { useState } from 'react';
import { Ban, CirclePause, LoaderCircle, RotateCcw, TriangleAlert } from 'lucide-react';
import { changeSimStatus, type SimStatusAction } from '../../services/simCardsApi';
import { C, buttonStyle, selectStyle } from '../misuse/misuseTheme';
import { Modal } from '../common/Modal';

export interface SimStatusTarget {
  simCardId: string;
  phone: string;
  iccid?: string | null;
  holder?: string | null;
}

const COPY: Record<SimStatusAction, { title: string; verb: string; button: string; explain: string }> = {
  Suspended: {
    title: 'Suspend SIM',
    verb: 'suspending',
    button: 'Suspend SIM',
    explain: 'The SIM stops being treated as in service until it is reactivated. Use this while misuse is investigated.',
  },
  Deactivated: {
    title: 'Deactivate SIM',
    verb: 'deactivating',
    button: 'Deactivate SIM',
    explain: 'The SIM is permanently taken out of service. This cannot be undone; the holder would need a new SIM.',
  },
  Active: {
    title: 'Reactivate SIM',
    verb: 'reactivating',
    button: 'Reactivate SIM',
    explain: 'The suspended SIM goes back into service for its holder.',
  },
};

/**
 * Confirms a SIM status change with a reason. Used on the SIM Cards page and in a misuse case.
 * Every change is recorded in the audit log with the administrator and the reason.
 */
export const SimStatusDialog: React.FC<{
  sim: SimStatusTarget;
  action: SimStatusAction;
  adminId?: string;
  /** Where the action was taken from, e.g. "Misuse case 2 Mar – 5 Mar 2025"; kept with the audit entry. */
  context?: string;
  onCancel: () => void;
  onDone: (message: string) => void;
}> = ({ sim, action, adminId, context, onCancel, onDone }) => {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const copy = COPY[action];
  const reasonRequired = action !== 'Active';

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reasonRequired && reason.trim().length < 3) {
      setError(`Give a reason for ${copy.verb} the SIM.`);
      return;
    }
    setBusy(true);
    setError('');
    try {
      onDone((await changeSimStatus(sim.simCardId, action, reason, adminId, context)).message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change the SIM status.');
      setBusy(false);
    }
  };

  const Icon = action === 'Suspended' ? CirclePause : action === 'Deactivated' ? Ban : RotateCcw;

  return (
    <Modal title={copy.title} busy={busy} onClose={onCancel} onSubmit={submit} width={480}
      subtitle={`${sim.phone}${sim.iccid ? ` · ${sim.iccid}` : ''}${sim.holder ? ` · ${sim.holder}` : ''}`}>
      <div style={{ fontSize: '13.5px', color: C.textSoft, lineHeight: 1.6 }}>{copy.explain}</div>
      {action === 'Deactivated' && (
        <div role="note" style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', fontSize: '13px', color: 'var(--danger)' }}>
          <TriangleAlert size={16} style={{ flexShrink: 0, marginTop: '1px' }} /> Deactivation is final.
        </div>
      )}
      <div>
        <label htmlFor="sim-status-reason" style={{ fontSize: '12.5px', fontWeight: 600, color: C.textSoft, display: 'block', marginBottom: '6px' }}>
          Reason{reasonRequired ? <span style={{ color: 'var(--danger)' }} aria-hidden="true"> *</span> : ' (optional)'}
        </label>
        <textarea id="sim-status-reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} maxLength={1000} autoFocus
          style={{ ...selectStyle, width: '100%', boxSizing: 'border-box', cursor: 'text', color: C.text, fontFamily: 'inherit', resize: 'vertical' }} />
        <div style={{ fontSize: '12px', color: C.faint, marginTop: '4px' }}>Saved in the audit log with your name.</div>
      </div>
      {error && <div role="alert" style={{ fontSize: '13px', color: 'var(--danger)' }}>{error}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
        <button type="button" onClick={onCancel} disabled={busy} style={buttonStyle('secondary', busy)}>Cancel</button>
        <button type="submit" disabled={busy} style={buttonStyle(action === 'Active' ? 'primary' : 'danger', busy)}>
          {busy ? <LoaderCircle size={15} /> : <Icon size={15} />} {copy.button}
        </button>
      </div>
    </Modal>
  );
};
