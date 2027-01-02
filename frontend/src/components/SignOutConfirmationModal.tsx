import { LogOut } from "lucide-react";

interface SignOutConfirmationModalProps {
  onCancel: () => void;
  onConfirm: () => void;
}

export const SignOutConfirmationModal = ({
  onCancel,
  onConfirm,
}: SignOutConfirmationModalProps) => (
  <div className="delete-confirmation-overlay" role="presentation" onClick={onCancel}>
    <section
      className="delete-confirmation-modal"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="signout-confirmation-title"
      aria-describedby="signout-confirmation-message"
      onClick={(event) => event.stopPropagation()}
    >
      <header>
        <h2 id="signout-confirmation-title">
          <span>
            <LogOut size={18} />
          </span>
          Sign out Confirmation
        </h2>
      </header>
      <div className="delete-confirmation-body">
        <p id="signout-confirmation-message">Are you sure you want to sign out?</p>
      </div>
      <footer>
        <button type="button" className="button-quiet" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="delete-confirmation-button" onClick={onConfirm}>
          Sign out
        </button>
      </footer>
    </section>
  </div>
);
