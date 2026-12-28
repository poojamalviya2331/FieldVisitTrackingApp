import { Info, X } from "lucide-react";

interface ValidationModalProps {
  messages: string[];
  onClose: () => void;
}

export const ValidationModal = ({ messages, onClose }: ValidationModalProps) => <div className="validation-overlay" role="presentation"><section className="validation-modal" role="alertdialog" aria-modal="true" aria-labelledby="validation-title"><header><h2 id="validation-title">Info <Info size={22} /></h2><button type="button" onClick={onClose} aria-label="Close"><X size={16} /></button></header><div className="validation-message-list">{messages.map((message) => <p key={message}>{message}</p>)}</div><footer><button type="button" className="button-primary" onClick={onClose}>OK</button></footer></section></div>;
