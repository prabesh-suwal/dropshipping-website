import { randomUUID } from "node:crypto";
import { mkdir, readFile, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Every file the app reads or writes goes through this interface.
 *
 * Phase 1 ships LocalDiskStorage. Moving to S3 or R2 means adding one file
 * that implements this and changing the export at the bottom — no call site
 * in the app knows where bytes physically live.
 */
export interface StorageAdapter {
  /** Stores bytes and returns an opaque key. Never uses the original name. */
  put(bytes: Uint8Array, extension: string): Promise<string>;
  get(key: string): Promise<Uint8Array>;
  /** Cheap existence check — must not read the file's contents. */
  exists(key: string): Promise<boolean>;
  delete(key: string): Promise<void>;
}

// turbopackIgnore keeps the build from tracing the whole project just because
// this path is computed at runtime; the directory is resolved under cwd.
const UPLOAD_ROOT = path.resolve(
  /* turbopackIgnore: true */ process.cwd(),
  process.env.UPLOAD_DIR ?? ".uploads",
);

/** Keys we generate: `<uuid>.<ext>`. Anything else is not ours. */
const KEY_PATTERN = /^[0-9a-f-]{36}\.[a-z0-9]{2,5}$/;

export class LocalDiskStorage implements StorageAdapter {
  constructor(private readonly root: string = UPLOAD_ROOT) {}

  private resolve(key: string): string {
    // Defence in depth: the key is validated by shape, and the resolved path
    // is then checked to still sit inside the root. Either alone would do;
    // both together mean a traversal needs two independent failures.
    if (!KEY_PATTERN.test(key)) {
      throw new Error("Invalid storage key");
    }
    const full = path.resolve(this.root, key);
    if (full !== path.join(this.root, key)) {
      throw new Error("Invalid storage key");
    }
    return full;
  }

  async put(bytes: Uint8Array, extension: string): Promise<string> {
    const safeExtension = extension.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5);
    const key = `${randomUUID()}.${safeExtension}`;
    await mkdir(this.root, { recursive: true });
    await writeFile(this.resolve(key), bytes);
    return key;
  }

  async get(key: string): Promise<Uint8Array> {
    return new Uint8Array(await readFile(this.resolve(key)));
  }

  async exists(key: string): Promise<boolean> {
    try {
      const info = await stat(this.resolve(key));
      return info.isFile();
    } catch {
      return false;
    }
  }

  async delete(key: string): Promise<void> {
    await unlink(this.resolve(key)).catch(() => undefined);
  }
}

export const storage: StorageAdapter = new LocalDiskStorage();
