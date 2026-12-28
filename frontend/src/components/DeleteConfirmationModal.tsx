import { Trash2 } from "lucide-react";

interface DeleteConfirmationModalProps {
  onCancel: () => void;
  onConfirm: () => void;
}

export const DeleteConfirmationModal = ({ onCancel, onConfirm }: DeleteConfirmationModalProps) => (
  <div className="delete-confirmation-overlay" role="presentation">
    <section className="delete-confirmation-modal" role="alertdialog" aria-modal="true" aria-labelledby="delete-confirmation-title" aria-describedby="delete-confirmation-message">
      <header>
        <h2 id="delete-confirmation-title"><span><Trash2 size={18} /></span>Delete Confirmation</h2>
      </header>
      <div className="delete-confirmation-body">
        <p id="delete-confirmation-message">Are you sure you want to delete this record?</p>
        {/* <strong>{clientName}</strong>
        <small>This action cannot be undone.</small> */}
      </div>
      <footer>
        <button type="button" className="button-quiet" onClick={onCancel}>Cancel</button>
        <button type="button" className="delete-confirmation-button" onClick={onConfirm}>Delete</button>
      </footer>
    </section>
  </div>
);
