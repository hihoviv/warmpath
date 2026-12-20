import { createContext, useContext, useState, type ReactNode } from 'react';
import type { Appointment, Task, Transport } from '../types';
import { Modal } from './ui';
import { AppointmentForm, TaskForm, TransportForm } from './forms';

// One place that owns the create/edit dialogs, so any page (or the dashboard's quick
// actions) can open them with a single call.
type Editor =
  | { type: 'appointment'; initial?: Appointment; copyFrom?: Appointment; defaultStart?: string }
  | { type: 'task'; initial?: Task; defaults?: Partial<Task> }
  | { type: 'transport'; initial?: Transport; defaults?: Partial<Transport> };

const Ctx = createContext<(e: Editor) => void>(() => {});
export const useEditor = () => useContext(Ctx);

export function EditorProvider({ children }: { children: ReactNode }) {
  const [editor, setEditor] = useState<Editor | null>(null);
  const close = () => setEditor(null);
  const title = !editor ? '' :
    editor.type === 'appointment' ? (editor.initial ? 'Edit appointment' : editor.copyFrom ? 'Copy of appointment' : 'New appointment') :
    editor.type === 'task' ? (editor.initial ? 'Edit task' : 'New task') :
    editor.initial ? 'Edit ride' : (editor.defaults?.kind === 'backup' ? 'New backup ride' : 'New ride');
  return (
    <Ctx.Provider value={setEditor}>
      {children}
      <Modal open={!!editor} onClose={close} title={title}>
        {editor?.type === 'appointment' && <AppointmentForm key={editor.initial?.id ?? editor.copyFrom?.id ?? 'new'} initial={editor.initial} copyFrom={editor.copyFrom} defaultStart={editor.defaultStart} onDone={close} />}
        {editor?.type === 'task' && <TaskForm key={editor.initial?.id ?? 'new'} initial={editor.initial} defaults={editor.defaults} onDone={close} />}
        {editor?.type === 'transport' && <TransportForm key={editor.initial?.id ?? 'new'} initial={editor.initial} defaults={editor.defaults} onDone={close} />}
      </Modal>
    </Ctx.Provider>
  );
}
