export default function ConfirmDialog({ student, onClose, onConfirm, deleting }) {
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !deleting && onClose()}>
      <div className="modal modal-sm" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title">
        <div className="confirm-icon">!</div>
        <h2 id="confirm-title">Delete student?</h2>
        <p>
          Are you sure you want to delete <strong>{student?.name}</strong>? This action cannot be undone.
        </p>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={deleting}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={deleting}>
            {deleting ? 'Deleting…' : 'Delete Student'}
          </button>
        </div>
      </div>
    </div>
  );
}
