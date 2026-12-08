import { useEffect, useState, type FormEvent } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import * as Tabs from "@radix-ui/react-tabs";
import MDEditor from "@uiw/react-md-editor/nohighlight";
import { X } from "lucide-react";
import { ComboBox } from "./ComboBox";
import { MarkdownContent } from "./MarkdownContent";
import type { ProjectTask } from "../data/projects";
import "@uiw/react-md-editor/markdown-editor.css";

export type TaskEditorValues = {
  title: string;
  task_amount: number;
  start_date: string | null;
  end_date: string | null;
  task_detail: string;
  task_notes: string;
  tags: string[];
  group_tag: string | null;
};

type TaskEditorDialogProps = {
  open: boolean;
  task: ProjectTask | null;
  groups: string[];
  isSaving: boolean;
  error: string;
  onClose: () => void;
  onSave: (values: TaskEditorValues) => Promise<void>;
};

export function TaskEditorDialog({
  open,
  task,
  groups,
  isSaving,
  error,
  onClose,
  onSave,
}: TaskEditorDialogProps) {
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [detail, setDetail] = useState("");
  const [notes, setNotes] = useState("");
  const [tags, setTags] = useState("");
  const [groupTag, setGroupTag] = useState("");

  useEffect(() => {
    setTitle(task?.title ?? "");
    setAmount(task ? String(task.task_amount) : "");
    setStartDate(task?.start_date ?? "");
    setEndDate(task?.end_date ?? "");
    setDetail(task?.task_detail ?? "");
    setNotes(task?.task_notes ?? "");
    setTags(task?.tags.join(", ") ?? "");
    setGroupTag(task?.group_tag ?? "");
  }, [task, open]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void onSave({
      title: title.trim(),
      task_amount: Number(amount) || 0,
      start_date: startDate || null,
      end_date: endDate || null,
      task_detail: detail.trim(),
      task_notes: notes.trim(),
      tags: tags.split(",").map((tag) => tag.trim()).filter(Boolean),
      group_tag: groupTag.trim() || null,
    });
  }

  return (
    <Dialog.Root open={open} onOpenChange={(isOpen) => { if (!isOpen) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="task-dialog-overlay" />
        <Dialog.Content className="task-dialog-content">
          <form className="task-dialog-form" onSubmit={submit}>
            <div className="task-dialog-heading">
              <div>
                <Dialog.Title className="task-dialog-title">{task ? "Edit task" : "Add a task"}</Dialog.Title>
                <Dialog.Description className="task-dialog-description">
                  Keep the task details and organization up to date.
                </Dialog.Description>
              </div>
              <Dialog.Close asChild>
                <button type="button" className="dialog-close-button" aria-label="Close dialog">
                  <X size={18} />
                </button>
              </Dialog.Close>
            </div>

            <Tabs.Root className="task-editor-tabs" defaultValue="edit">
              <Tabs.List className="task-editor-tab-list" aria-label="Task editor views">
                <Tabs.Trigger className="task-editor-tab-trigger" value="edit">Add or Edit</Tabs.Trigger>
                <Tabs.Trigger className="task-editor-tab-trigger" value="view">View</Tabs.Trigger>
              </Tabs.List>
              <Tabs.Content className="task-dialog-fields task-editor-tab-content" value="edit">
                <label>
                  Task title
                  <input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} required />
                </label>
                <label>
                  Task amount
                  <input type="number" min="0" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" />
                </label>
                <div className="task-date-row">
                  <label>
                    Start date
                    <input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
                  </label>
                  <label>
                    End date
                    <input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
                  </label>
                </div>
                <ComboBox
                  label="Group"
                  options={groups}
                  value={groupTag}
                  onChange={setGroupTag}
                  placeholder="Search or add a group"
                />
                <div className="task-markdown-field">
                  <span className="task-markdown-label" id="task-detail-label">Description</span>
                  <MDEditor
                    aria-labelledby="task-detail-label"
                    value={detail}
                    onChange={(value) => setDetail(value ?? "")}
                    preview="edit"
                    height={150}
                    highlightEnable={false}
                    overflow={false}
                    data-color-mode="light"
                  />
                </div>
                <div className="task-markdown-field">
                  <span className="task-markdown-label" id="task-notes-label">Notes</span>
                  <MDEditor
                    aria-labelledby="task-notes-label"
                    value={notes}
                    onChange={(value) => setNotes(value ?? "")}
                    preview="edit"
                    height={150}
                    highlightEnable={false}
                    overflow={false}
                    data-color-mode="light"
                  />
                </div>
                <label>
                  Tags <span className="field-hint">Separate with commas</span>
                  <input value={tags} onChange={(event) => setTags(event.target.value)} placeholder="design, materials" />
                </label>
              </Tabs.Content>
              <Tabs.Content className="task-editor-view task-editor-tab-content" value="view">
                <div className="task-editor-view-heading">
                  <h3>{title.trim() || "Untitled task"}</h3>
                  <span>{Number(amount || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                </div>
                {(startDate || endDate) && (
                  <p className="task-editor-view-meta">
                    {startDate && <span>Start: {startDate}</span>}
                    {endDate && <span>End: {endDate}</span>}
                  </p>
                )}
                {(groupTag || tags.trim()) && (
                  <div className="task-tags">
                    {groupTag && <span className="task-tag task-group-tag">{groupTag}</span>}
                    {tags.split(",").map((tag) => tag.trim()).filter(Boolean).map((tag) => (
                      <span className="task-tag" key={tag}>{tag}</span>
                    ))}
                  </div>
                )}
                <section className="task-editor-view-section">
                  <h4>Description</h4>
                  {detail.trim() ? <MarkdownContent source={detail} /> : <p className="task-editor-view-empty">No description yet.</p>}
                </section>
                <section className="task-editor-view-section">
                  <h4>Notes</h4>
                  {notes.trim() ? <MarkdownContent source={notes} /> : <p className="task-editor-view-empty">No notes yet.</p>}
                </section>
              </Tabs.Content>
            </Tabs.Root>

            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="task-dialog-actions">
              <Dialog.Close asChild>
                <button type="button" className="dialog-cancel-button" disabled={isSaving}>Cancel</button>
              </Dialog.Close>
              <button className="primary-button" type="submit" disabled={!title.trim() || isSaving}>
                {isSaving ? "Saving…" : task ? "Save changes" : "Add task"}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
