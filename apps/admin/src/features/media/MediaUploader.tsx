import { useRef, useState } from 'react';
import type { DragEvent } from 'react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/I18nProvider';
import type { MessageKey } from '@/i18n/messages';
import { MAX_UPLOAD_BYTES } from './mediaApi';
import type { MediaApi } from './mediaApi';

type Status = 'waiting' | 'uploading' | 'done' | 'failed';

interface Entry {
  key: number;
  file: File;
  status: Status;
  percent: number;
  reason: MessageKey | null;
}

/**
 * The upload area (BR1): choose or drop several images; each one is a row with its own state and is sent one after the
 * other, so the server is never asked for two conversions at once. A failed file stays with its reason and a Retry,
 * the others go on (BR1.7). Each end is said in an `aria-live` region.
 */
export function MediaUploader({ api, onUploaded }: { api: MediaApi; onUploaded: () => void }) {
  const { t } = useI18n();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [announcement, setAnnouncement] = useState('');
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  // The queue the loop reads; `entries` is its copy for rendering.
  const queue = useRef<Entry[]>([]);
  const running = useRef(false);
  const counter = useRef(0);

  function change(key: number, patch: Partial<Entry>) {
    queue.current = queue.current.map((entry) =>
      entry.key === key ? { ...entry, ...patch } : entry,
    );
    setEntries(queue.current);
  }

  async function run() {
    if (running.current) {
      return;
    }
    running.current = true;
    try {
      for (let next = queue.current.find((e) => e.status === 'waiting'); next;) {
        const { key, file } = next;
        change(key, { status: 'uploading', percent: 0, reason: null });
        const result = await api.upload(file, (percent) => change(key, { percent }));
        if (result.kind === 'ok') {
          change(key, { status: 'done', percent: 100 });
          setAnnouncement(t('media.upload.announceDone', { name: file.name }));
          onUploaded();
        } else {
          const reason: MessageKey =
            result.kind === 'failed' ? result.reason : 'media.reason.network';
          change(key, { status: 'failed', reason });
          setAnnouncement(t('media.upload.announceFailed', { name: file.name, reason: t(reason) }));
          if (result.kind === 'unauthenticated') {
            // The session is over: the rest would fail the same way.
            break;
          }
        }
        next = queue.current.find((e) => e.status === 'waiting');
      }
    } finally {
      running.current = false;
    }
  }

  function add(files: FileList | File[]) {
    const added = Array.from(files).map<Entry>((file) => {
      counter.current += 1;
      const tooLarge = file.size > MAX_UPLOAD_BYTES;
      return {
        key: counter.current,
        file,
        status: tooLarge ? 'failed' : 'waiting',
        percent: 0,
        reason: tooLarge ? 'media.reason.tooLarge' : null,
      };
    });
    if (added.length === 0) {
      return;
    }
    queue.current = [...queue.current, ...added];
    setEntries(queue.current);
    void run();
  }

  function retry(key: number) {
    change(key, { status: 'waiting', percent: 0, reason: null });
    void run();
  }

  function dismiss(key: number) {
    queue.current = queue.current.filter((entry) => entry.key !== key);
    setEntries(queue.current);
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    add(event.dataTransfer.files);
  }

  const label = (entry: Entry) => {
    switch (entry.status) {
      case 'waiting':
        return t('media.upload.waiting');
      case 'uploading':
        return t('media.upload.uploading', { percent: String(entry.percent) });
      case 'done':
        return t('media.upload.done');
      default:
        return t('media.upload.failed', { reason: entry.reason ? t(entry.reason) : '' });
    }
  };

  return (
    <section aria-labelledby="media-upload-heading" data-testid="media-uploader">
      <h2 id="media-upload-heading" className="sr-only">
        {t('media.upload')}
      </h2>
      <div
        className={`flex flex-col items-center gap-2 rounded-lg border-2 border-dashed p-4 text-center text-sm ${
          dragging ? 'border-primary bg-muted' : 'border-border'
        }`}
        data-testid="media-dropzone"
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <p className="text-muted-foreground">{t('media.upload.hint')}</p>
        <Button
          className="min-h-11"
          data-testid="media-choose"
          onClick={() => input.current?.click()}
        >
          {t('media.upload.choose')}
        </Button>
        <input
          ref={input}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="sr-only"
          tabIndex={-1}
          aria-label={t('media.upload.choose')}
          data-testid="media-file-input"
          onChange={(event) => {
            add(event.target.files ?? []);
            event.target.value = '';
          }}
        />
      </div>
      {entries.length > 0 && (
        <ul
          className="mt-3 flex list-none flex-col gap-2 p-0"
          aria-label={t('media.upload.queue')}
          data-testid="media-queue"
        >
          {entries.map((entry) => (
            <li
              key={entry.key}
              className="flex flex-wrap items-center gap-2 rounded-md border border-border px-3 py-2 text-sm"
              data-testid="media-queue-item"
              data-status={entry.status}
            >
              <span className="min-w-0 flex-1 break-words">{entry.file.name}</span>
              {entry.status === 'uploading' && (
                <progress
                  value={entry.percent}
                  max={100}
                  aria-label={entry.file.name}
                  data-testid="media-progress"
                />
              )}
              <span
                className={entry.status === 'failed' ? 'text-danger' : 'text-muted-foreground'}
                data-testid="media-queue-status"
              >
                {label(entry)}
              </span>
              {entry.status === 'failed' && entry.reason !== 'media.reason.tooLarge' && (
                <Button
                  variant="ghost"
                  className="min-h-11"
                  data-testid="media-retry"
                  onClick={() => retry(entry.key)}
                >
                  {t('media.upload.retry', { name: entry.file.name })}
                </Button>
              )}
              {(entry.status === 'failed' || entry.status === 'done') && (
                <Button
                  variant="ghost"
                  className="min-h-11"
                  data-testid="media-dismiss"
                  onClick={() => dismiss(entry.key)}
                >
                  {t('media.upload.dismiss', { name: entry.file.name })}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      <p role="status" aria-live="polite" className="sr-only" data-testid="media-announcement">
        {announcement}
      </p>
    </section>
  );
}
