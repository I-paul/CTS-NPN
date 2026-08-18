import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
const uuidv4 = () => crypto.randomUUID();

export class DocumentStore {
  private readonly storagePath: string;

  constructor(storagePath: string = path.join(process.cwd(), 'uploads')) {
    this.storagePath = storagePath;
    this.init();
  }

  private async init() {
    try {
      await fs.access(this.storagePath);
    } catch {
      await fs.mkdir(this.storagePath, { recursive: true });
    }
  }

  async put(fileBuffer: Buffer, originalFilename: string): Promise<string> {
    const ext = path.extname(originalFilename);
    const storageKey = `${uuidv4()}${ext}`;
    const filePath = path.join(this.storagePath, storageKey);
    await fs.writeFile(filePath, fileBuffer);
    return storageKey;
  }

  async get(storageKey: string): Promise<Buffer> {
    const filePath = path.join(this.storagePath, storageKey);
    return fs.readFile(filePath);
  }

  async delete(storageKey: string): Promise<void> {
    const filePath = path.join(this.storagePath, storageKey);
    try {
      await fs.unlink(filePath);
    } catch (err: any) {
      if (err.code !== 'ENOENT') throw err;
    }
  }
}

export const documentStore = new DocumentStore();
