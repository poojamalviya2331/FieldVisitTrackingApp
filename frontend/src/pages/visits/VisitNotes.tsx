import { useRef, useState } from "react";
import { CalendarDays, Check, ChevronDown, Construction, FileText, Paperclip, Plus, RotateCcw, Save, Upload, X } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { PageHeader } from "../../components/ui";
import { ValidationModal } from "../../components/ValidationModal";
import { useVisitStore } from "../../store/visitStore";
import { storageService } from "../../services/storage/storageService";
import { MAX_ATTACHMENT_BYTES, MAX_ATTACHMENTS_PER_NOTE } from "../../constants/app";
import { CLOUDINARY_CLOUD_NAME, CLOUDINARY_UPLOAD_PRESET } from "../../config/env";
import { getTodayKey } from "../../utils/dateUtils";
import type { VisitAttachment, VisitNote, VisitNoteContact } from "../../types/visit.types";

const initialForm = {
  clientId: "",
  clientName: "",
  contactPerson: "",
  clientNumber: "",
  email: "",
  designation: "",
  date: getTodayKey(),
  duration: "30",
  purpose: "Product follow-up",
  summary: "",
  requirements: "",
  challenges: "",
  productsDiscussed: "",
  outcome: "",
  followUpDate: "",
  followUpTime: "",
  nextAction: "",
  employeeRemarks: "",
  pendingWork: "",
};
const requiredActionOptions = ["Brochure", "Email", "Proposal"];
const steps = ["Basic Details", "Discussion", "Outcome", "Follow-up", "Attachments"];

const VisitNotes = () => {
  const schedule = useVisitStore((state) => state.schedule);
  const addDailyNote = useVisitStore((state) => state.addDailyNote);
  const addVisitNote = useVisitStore((state) => state.addVisitNote);
  const updateVisitNote = useVisitStore((state) => state.updateVisitNote);
  const visitNotes = useVisitStore((state) => state.visitNotes);
  const location = useLocation();
  const navigate = useNavigate();
  const routeState = location.state as { from?: string; clientId?: string; noteId?: string } | null;
  const existingNote = visitNotes.find((note) => note.id === routeState?.noteId);
  const selectedVisit = schedule.find((visit) => visit.id === routeState?.clientId);
  const noteClient = schedule.find((visit) => visit.id === existingNote?.clientId) ?? selectedVisit;
  const completedClients = schedule.filter((visit) => visit.status === "completed");
  const clientOptions =
    completedClients.some((visit) => visit.id === noteClient?.id) || !noteClient
      ? completedClients
      : [...completedClients, noteClient];

  const fileInput = useRef<HTMLInputElement>(null);
  const [activeStep, setActiveStep] = useState(0);
  const [clientSelectOpen, setClientSelectOpen] = useState(false);
  const [additionalContacts, setAdditionalContacts] = useState<VisitNoteContact[]>(
    existingNote?.additionalContacts ?? []
  );
  const [attachments, setAttachments] = useState<string[]>(existingNote?.attachments ?? []);
  const [attachmentFiles, setAttachmentFiles] = useState<VisitAttachment[]>(
    existingNote?.attachmentFiles ?? []
  );
  const [requiredActions, setRequiredActions] = useState<string[]>(
    existingNote?.requiredActions ?? []
  );
  const [validationMessages, setValidationMessages] = useState<string[]>([]);
  const [attachmentErrors, setAttachmentErrors] = useState<string[]>([]);
  const [attachmentUnderConstructionOpen, setAttachmentUnderConstructionOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const attachmentsAvailable = Boolean(CLOUDINARY_CLOUD_NAME && CLOUDINARY_UPLOAD_PRESET);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState(() =>
    existingNote
      ? {
          ...initialForm,
          clientId: existingNote.clientId,
          clientName: existingNote.clientName,
          contactPerson: existingNote.contactPerson,
          clientNumber: existingNote.clientNumber,
          email: existingNote.email,
          designation: existingNote.designation,
          date: existingNote.date,
          duration: existingNote.duration,
          purpose: existingNote.purpose,
          summary: existingNote.summary,
          outcome: existingNote.outcome,
          followUpDate: existingNote.followUpDate,
          followUpTime: existingNote.followUpTime,
          nextAction: existingNote.nextAction,
        }
      : {
          ...initialForm,
          date: getTodayKey(),
          clientId: noteClient?.id ?? "",
          clientName: noteClient?.clientName ?? "",
          purpose: noteClient?.purpose ?? initialForm.purpose,
          duration: noteClient?.durationMinutes ? String(noteClient.durationMinutes) : "30",
        }
  );

  const update = (key: keyof typeof initialForm, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const updateAdditional = (index: number, key: keyof VisitNoteContact, value: string) =>
    setAdditionalContacts((current) =>
      current.map((contact, contactIndex) =>
        contactIndex === index ? { ...contact, [key]: value } : contact
      )
    );

  const formatFileSize = (bytes?: number) => {
    if (!bytes || bytes <= 0) return "";
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  /** Compress large camera/gallery images client-side so photos stay well under the 10 MB upload limit. */
  const prepareAttachmentFile = async (file: File): Promise<File> => {
    const isCompressibleImage =
      file.type.startsWith("image/") && file.type !== "image/gif" && file.type !== "image/svg+xml";
    if (!isCompressibleImage || file.size <= 1.5 * 1024 * 1024) {
      return file;
    }

    const imageUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Could not read image."));
        el.src = imageUrl;
      });

      const maxDim = 1920;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) return file;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      for (const quality of [0.85, 0.72, 0.58]) {
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/jpeg", quality)
        );
        if (blob && blob.size <= MAX_ATTACHMENT_BYTES && blob.size < file.size) {
          const nextName = file.name.replace(/\.[^.]+$/, "") + ".jpg";
          return new File([blob], nextName, { type: "image/jpeg" });
        }
      }
      return file;
    } catch {
      return file;
    } finally {
      URL.revokeObjectURL(imageUrl);
    }
  };

  // Upload files directly to Firebase Storage instead of storing base64 inside Firestore docs.
  const addAttachments = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (attachments.length + files.length > MAX_ATTACHMENTS_PER_NOTE) {
      setAttachmentErrors([`You can attach up to ${MAX_ATTACHMENTS_PER_NOTE} files per visit note.`]);
      return;
    }

    const targetVisitId = form.clientId || existingNote?.clientId || "general";
    setAttachmentErrors([]);
    setUploading(true);
    const errors: string[] = [];
    const uploadedNames: string[] = [];
    const uploadedMeta: VisitAttachment[] = [];

    for (const rawFile of Array.from(files)) {
      try {
        const file = await prepareAttachmentFile(rawFile);
        if (file.size > MAX_ATTACHMENT_BYTES) {
          errors.push(
            `"${rawFile.name}" is ${formatFileSize(rawFile.size)}. Please choose a file under 10 MB.`
          );
          continue;
        }
        const uploaded = await storageService.uploadVisitAttachment(targetVisitId, file);
        uploadedNames.push(uploaded.name);
        uploadedMeta.push({
          name: uploaded.name,
          type: uploaded.type,
          downloadUrl: uploaded.downloadUrl,
          storagePath: uploaded.storagePath,
          sizeBytes: uploaded.sizeBytes,
        });
      } catch (error) {
        const message = (error as { message?: string }).message || `Failed to upload ${rawFile.name}.`;
        if (/not configured|cloudinary|upload failed/i.test(message)) {
          setAttachmentUnderConstructionOpen(true);
        } else {
          errors.push(message);
        }
      }
    }

    if (uploadedNames.length) {
      setAttachments((current) => [...current, ...uploadedNames]);
      setAttachmentFiles((current) => [...current, ...uploadedMeta]);
    }
    if (errors.length) {
      setAttachmentErrors(errors);
    }
    setUploading(false);
    if (fileInput.current) fileInput.current.value = "";
  };

  const removeAttachment = (index: number) => {
    const target = attachmentFiles[index];
    if (target?.storagePath && !existingNote?.attachmentFiles?.some((f) => f.storagePath === target.storagePath)) {
      void storageService.deleteFile(target.storagePath);
    }
    setAttachments((current) => current.filter((_, fileIndex) => fileIndex !== index));
    setAttachmentFiles((current) => current.filter((_, fileIndex) => fileIndex !== index));
  };

  const reset = () => {
    setForm({ ...initialForm, date: getTodayKey() });
    setAdditionalContacts([]);
    setAttachments([]);
    setAttachmentFiles([]);
    setRequiredActions([]);
    setActiveStep(0);
    if (fileInput.current) fileInput.current.value = "";
  };

  const submit = async () => {
    if (activeStep !== steps.length - 1 || saving || uploading) return;
    // Mandatory-field validation is shown only after the user presses Submit notes.
    setValidationMessages([]);
    const missingFields = [
      !form.clientId && "Client name",
      !form.clientNumber.trim() && "Contact Person Number",
      !form.date && "Date",
      !form.summary.trim() && "Summary of Discussion",
      !form.outcome.trim() && "Meeting outcome",
    ].filter(Boolean);
    if (missingFields.length) {
      setValidationMessages(missingFields.map((field) => `Enter ${field}`));
      return;
    }

    setSaving(true);
    try {
      const note: VisitNote = {
        ...form,
        requiredActions,
        id: existingNote?.id ?? `NOTE-${Date.now()}`,
        additionalContacts,
        attachments,
        attachmentFiles,
        createdAt: existingNote?.createdAt ?? new Date().toISOString(),
      };

      if (existingNote) {
        await updateVisitNote(existingNote.id, note);
      } else {
        await addVisitNote(note);
        const noteSummary = [form.clientName ? `${form.clientName} visit` : "Visit note", form.summary]
          .filter(Boolean)
          .join(" - ");
        if (noteSummary) await addDailyNote(noteSummary);
      }

      const redirectPath =
        routeState?.from === "/visits/active" ? "/visits/active" : `/summary/report/${note.id}`;

      navigate(redirectPath, {
        replace: true,
        state: { success: "Visit notes submitted successfully." },
      });
    } catch (error) {
      setValidationMessages([
        (error as { message?: string }).message || "Unable to save visit notes. Please try again.",
      ]);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="notes-page">
      <PageHeader title="Add visit notes" />
      <div className="wizard-progress">
        {steps.map((step, index) => (
          <button
            type="button"
            key={step}
            className={
              index === activeStep
                ? "wizard-step active"
                : index < activeStep
                  ? "wizard-step complete"
                  : "wizard-step"
            }
            onClick={() => index <= activeStep && setActiveStep(index)}
          >
            <span>{index < activeStep ? "✓" : index + 1}</span>
            {step}
          </button>
        ))}
      </div>
      <form
        className="notes-form"
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        {activeStep === 0 && (
          <section className="panel notes-section">
            <div className="notes-section-heading">
              <span className="notes-section-icon">
                <FileText size={17} />
              </span>
              <div>
                <h2>Basic Details</h2>
                <p>Enter client and meeting details.</p>
              </div>
            </div>
            <div className="notes-grid">
              <div className="form-field">
                <label htmlFor="client-name">
                  Client name<span className="required-mark">*</span>
                </label>
                <div className="purpose-select client-select">
                  <button
                    type="button"
                    className="purpose-select-trigger"
                    aria-haspopup="listbox"
                    aria-expanded={clientSelectOpen}
                    onClick={() => setClientSelectOpen((open) => !open)}
                  >
                    <span>{form.clientName || "Select completed client"}</span>
                    <ChevronDown size={16} />
                  </button>
                  {clientSelectOpen && (
                    <div className="purpose-options client-options" role="listbox">
                      {clientOptions.map((client) => (
                        <button
                          type="button"
                          role="option"
                          aria-selected={form.clientId === client.id}
                          className={
                            form.clientId === client.id ? "purpose-option selected" : "purpose-option"
                          }
                          key={client.id}
                          onClick={() => {
                            update("clientId", client.id);
                            update("clientName", client.clientName);
                            update("purpose", client.purpose);
                            if (client.durationMinutes) {
                              update("duration", String(client.durationMinutes));
                            }
                            setClientSelectOpen(false);
                          }}
                        >
                          {client.clientName}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="form-field">
                <label htmlFor="contact-person">Client Person</label>
                <input
                  id="contact-person"
                  placeholder="e.g. Rajesh Sharma"
                  value={form.contactPerson}
                  onChange={(event) => update("contactPerson", event.target.value)}
                />
              </div>
              <div className="form-field">
                <label htmlFor="client-number">
                  Contact Person Number<span className="required-mark">*</span>
                </label>
                <input
                  id="client-number"
                  type="tel"
                  placeholder="e.g. +91 98765 43210"
                  value={form.clientNumber}
                  onChange={(event) => update("clientNumber", event.target.value)}
                />
              </div>
              <div className="form-field">
                <label htmlFor="client-email">Contact Person Email</label>
                <input
                  id="client-email"
                  type="email"
                  placeholder="contact@example.com"
                  value={form.email}
                  onChange={(event) => update("email", event.target.value)}
                />
              </div>
              <div className="form-field">
                <label htmlFor="designation">Contact Person Designation</label>
                <input
                  id="designation"
                  placeholder="e.g. Purchase Manager"
                  value={form.designation}
                  onChange={(event) => update("designation", event.target.value)}
                />
              </div>
              <div className="form-field">
                <label htmlFor="meeting-date">
                  Date<span className="required-mark">*</span>
                </label>
                <div className="input-icon">
                  <CalendarDays size={15} />
                  <input
                    id="meeting-date"
                    type="date"
                    value={form.date}
                    onChange={(event) => update("date", event.target.value)}
                  />
                </div>
              </div>
            </div>
            {additionalContacts.map((contact, index) => (
              <div className="notes-grid additional-contact" key={`additional-contact-${index}`}>
                <div className="additional-contact-heading">Additional Client Person {index + 1}</div>
                <div className="form-field">
                  <label htmlFor={`additional-name-${index}`}>Client Person</label>
                  <input
                    id={`additional-name-${index}`}
                    value={contact.clientName}
                    onChange={(event) => updateAdditional(index, "clientName", event.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor={`additional-number-${index}`}>Contact Person Number</label>
                  <input
                    id={`additional-number-${index}`}
                    type="tel"
                    value={contact.clientNumber}
                    onChange={(event) => updateAdditional(index, "clientNumber", event.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor={`additional-email-${index}`}>Contact Person Email</label>
                  <input
                    id={`additional-email-${index}`}
                    type="email"
                    value={contact.email}
                    onChange={(event) => updateAdditional(index, "email", event.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor={`additional-designation-${index}`}>Contact Person Designation</label>
                  <input
                    id={`additional-designation-${index}`}
                    value={contact.designation}
                    onChange={(event) => updateAdditional(index, "designation", event.target.value)}
                  />
                </div>
              </div>
            ))}
            <div className="basic-details-actions">
              <button
                type="button"
                className="button-quiet add-more-button"
                onClick={() =>
                  setAdditionalContacts((current) => [
                    ...current,
                    { clientName: "", clientNumber: "", email: "", designation: "" },
                  ])
                }
              >
                <Plus size={15} />
                Add more
              </button>
              <button
                type="button"
                className="button-quiet clear-more-button"
                onClick={() => setAdditionalContacts([])}
              >
                <X size={15} />
                Clear
              </button>
            </div>
          </section>
        )}
        {activeStep === 1 && (
          <section className="panel notes-section">
            <div className="notes-section-heading">
              <span className="notes-section-icon">
                <FileText size={17} />
              </span>
              <div>
                <h2>Discussion</h2>
                <p>Record what was discussed during the meeting.</p>
              </div>
            </div>
            <div className="notes-grid">
              <div className="form-field full">
                <label htmlFor="summary">
                  Summary of Discussion<span className="required-mark">*</span>
                </label>
                <textarea
                  id="summary"
                  placeholder="Add a short summary of the discussion..."
                  value={form.summary}
                  onChange={(event) => update("summary", event.target.value)}
                />
              </div>
            </div>
          </section>
        )}
        {activeStep === 2 && (
          <section className="panel notes-section">
            <div className="notes-section-heading">
              <span className="notes-section-icon">
                <Check size={17} />
              </span>
              <div>
                <h2>Outcome</h2>
                <p>Write the result of this client meeting.</p>
              </div>
            </div>
            <div className="notes-grid">
              <div className="form-field full">
                <label htmlFor="outcome">
                  Meeting outcome<span className="required-mark">*</span>
                </label>
                <textarea
                  id="outcome"
                  placeholder="Describe the meeting outcome..."
                  value={form.outcome}
                  onChange={(event) => update("outcome", event.target.value)}
                />
              </div>
              <div className="form-field full">
                <label>Required action</label>
                <div className="required-actions">
                  {requiredActionOptions.map((action) => (
                    <label className="checkbox-option" key={action}>
                      <input
                        type="checkbox"
                        checked={requiredActions.includes(action)}
                        onChange={() =>
                          setRequiredActions((current) =>
                            current.includes(action)
                              ? current.filter((item) => item !== action)
                              : [...current, action]
                          )
                        }
                      />
                      <span>{action}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}
        {activeStep === 3 && (
          <section className="panel notes-section">
            <div className="notes-section-heading">
              <span className="notes-section-icon">
                <CalendarDays size={17} />
              </span>
              <div>
                <h2>Follow-up</h2>
                <p>Schedule the next action with the client.</p>
              </div>
            </div>
            <div className="notes-grid">
              <div className="form-field">
                <label htmlFor="follow-up-date">Date</label>
                <input
                  id="follow-up-date"
                  type="date"
                  value={form.followUpDate}
                  onChange={(event) => update("followUpDate", event.target.value)}
                />
              </div>
              <div className="form-field">
                <label htmlFor="follow-up-time">Time</label>
                <input
                  id="follow-up-time"
                  type="time"
                  value={form.followUpTime}
                  onChange={(event) => update("followUpTime", event.target.value)}
                />
              </div>
              <div className="form-field full">
                <label htmlFor="next-action">Next action</label>
                <input
                  id="next-action"
                  placeholder="e.g. Share revised quotation"
                  value={form.nextAction}
                  onChange={(event) => update("nextAction", event.target.value)}
                />
              </div>
            </div>
          </section>
        )}
        {activeStep === 4 && (
          <section className="panel notes-section">
            <div className="notes-section-heading">
              <span className="notes-section-icon">
                <Paperclip size={17} />
              </span>
              <div>
                <h2>Attachments</h2>
                <p>
                  {uploading
                    ? "Uploading securely to cloud storage..."
                    : "Upload meeting photos or supporting documents (max 10 MB each)."}
                </p>
              </div>
              <div className="attachment-choices">
                <label
                  className="attachment-choice"
                  htmlFor="attachments"
                  title="Choose photos or documents"
                  aria-label="Choose photos or documents"
                  onClick={(event) => {
                    if (!attachmentsAvailable) {
                      event.preventDefault();
                      setAttachmentUnderConstructionOpen(true);
                    }
                  }}
                >
                  <Upload size={18} />
                  <strong>Choose photos or documents</strong>
                </label>
                <label
                  className="attachment-choice"
                  htmlFor="scan-attachment"
                  title="Scan document"
                  aria-label="Scan document"
                  onClick={(event) => {
                    if (!attachmentsAvailable) {
                      event.preventDefault();
                      setAttachmentUnderConstructionOpen(true);
                    }
                  }}
                >
                  <Paperclip size={18} />
                  <strong>Scan document</strong>
                </label>
              </div>
            </div>
            <div className="attachment-dropzone">
              <input
                ref={fileInput}
                id="attachments"
                type="file"
                multiple
                disabled={uploading}
                accept="image/*,.pdf,.doc,.docx,.xls,.xlsx"
                onChange={(event) => void addAttachments(event.target.files)}
              />
              <input
                id="scan-attachment"
                type="file"
                disabled={uploading}
                accept="image/*"
                capture="environment"
                onChange={(event) => void addAttachments(event.target.files)}
              />
              {attachments.length > 0 && (
                <div className="attachment-list">
                  {attachments.map((file, index) => {
                    const sizeText = formatFileSize(attachmentFiles[index]?.sizeBytes);
                    return (
                      <span key={`${file}-${index}`}>
                        <Paperclip size={13} />
                        {file}
                        {sizeText ? ` (${sizeText})` : ""}
                        <button
                          type="button"
                          className="attachment-remove"
                          aria-label={`Remove ${file}`}
                          onClick={() => removeAttachment(index)}
                        >
                          <X size={12} />
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}
              {attachmentErrors.length > 0 && (
                <div className="form-error" role="alert">
                  {attachmentErrors.map((error) => (
                    <p key={error}>{error}</p>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
        <div className="notes-actions wizard-actions">
          <button type="button" className="button-quiet" onClick={() => navigate(-1)}>
            <X size={15} />
            Cancel
          </button>
          <button type="button" className="button-quiet" onClick={reset}>
            <RotateCcw size={15} />
            Reset
          </button>
          <span className="wizard-actions-spacer" />
          {activeStep > 0 && (
            <button
              type="button"
              className="button-quiet"
              onClick={() => setActiveStep((step) => step - 1)}
            >
              Previous
            </button>
          )}
          {activeStep < steps.length - 1 ? (
            <button
              key="wizard-next"
              type="button"
              className="button-primary"
              onClick={() => setActiveStep((step) => step + 1)}
            >
              Next
            </button>
          ) : (
            <button
              key="wizard-submit"
              type="button"
              className="button-primary"
              disabled={uploading || saving}
              onClick={() => void submit()}
            >
              <Save size={15} />
              {saving ? "Saving..." : uploading ? "Uploading..." : "Submit notes"}
            </button>
          )}
        </div>
      </form>
      {validationMessages.length > 0 && (
        <ValidationModal
          messages={validationMessages}
          onClose={() => setValidationMessages([])}
        />
      )}
      {attachmentUnderConstructionOpen && (
        <div
          className="validation-overlay"
          role="presentation"
          onClick={() => setAttachmentUnderConstructionOpen(false)}
        >
          <section
            className="validation-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="attachment-under-construction-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header>
              <h2 id="attachment-under-construction-title">
                Under Construction <Construction size={22} />
              </h2>
              <button
                type="button"
                onClick={() => setAttachmentUnderConstructionOpen(false)}
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </header>
            <div className="validation-message-list">
              <p>Attachments are currently under construction and will be available soon.</p>
            </div>
            <footer>
              <button
                type="button"
                className="button-primary"
                onClick={() => setAttachmentUnderConstructionOpen(false)}
              >
                OK
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
};

export default VisitNotes;
