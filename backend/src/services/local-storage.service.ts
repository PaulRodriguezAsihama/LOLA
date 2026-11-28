import {BindingScope, injectable} from '@loopback/core';
import {Count, repository} from '@loopback/repository';
import {HttpErrors} from '@loopback/rest';
import {randomBytes} from 'crypto';
import {mkdir, readFile, rm, writeFile} from 'fs/promises';
import path from 'path';
import {Transaction} from 'loopback-datasource-juggler/types/transaction-mixin';
import {FileStorage} from '../models/file-storage.model';
import {FileStorageRepository} from '../repositories';
import {FileType, mimeTypesAllowed} from '../types/files';

type Visibility = 'public' | 'identity';

@injectable({scope: BindingScope.TRANSIENT})
export class LocalStorageService {
  private readonly root = path.resolve(process.env.LOCAL_STORAGE_DIR ?? '.local-files');

  constructor(
    @repository(FileStorageRepository) protected fileStorageRepository: FileStorageRepository,
  ) {}

  async uploadAndRegisterFile(
    files: Express.Multer.File[],
    fileType: FileType,
    transaction?: Transaction,
    visibility: Visibility = 'public',
  ): Promise<FileStorage[]> {
    if (!files.length) throw new HttpErrors.BadRequest('Files not found');
    const baseUrl = (process.env.PUBLIC_FILE_BASE_URL ?? 'http://localhost:5011').replace(/\/$/, '');
    const metadata = files.map(file => {
      if (!file.buffer || !file.originalname || !mimeTypesAllowed[fileType]?.includes(file.mimetype)) {
        throw new HttpErrors.BadRequest('Invalid file or unsupported MIME type');
      }
      const key = randomBytes(12).toString('hex');
      return {
        key,
        bucket: visibility,
        originalName: Buffer.from(file.originalname, 'latin1').toString('utf8'),
        size: file.size,
        mimeType: file.mimetype,
        fileType,
        linkFile: visibility === 'public' ? `${baseUrl}/files/${key}` : `/identity-assets/${key}`,
      };
    });

    await mkdir(path.join(this.root, visibility), {recursive: true, mode: 0o700});
    const written: typeof metadata = [];
    try {
      for (const [index, file] of files.entries()) {
        const record = metadata[index];
        await writeFile(this.filePath(visibility, record.key), file.buffer, {flag: 'wx', mode: 0o600});
        written.push(record);
      }
      const saved = await this.fileStorageRepository.createAll(metadata, {transaction});
      this.afterTransaction(transaction, 'rollback', () => this.removeLocalFiles(saved));
      return saved;
    } catch (error) {
      await this.removeLocalFiles(written);
      throw error;
    }
  }

  async deleteFiles(files: FileStorage[], transaction?: Transaction): Promise<Count> {
    if (!files.length) return {count: 0};
    const result = await this.fileStorageRepository.deleteAll(
      {id: {inq: files.map(file => file.id)}}, {transaction},
    );
    if (transaction) {
      this.afterTransaction(transaction, 'commit', () => this.removeLocalFiles(files));
    } else {
      await this.removeLocalFiles(files);
    }
    return result;
  }

  async read(key: string, visibility: Visibility): Promise<{body: Buffer; mimeType: string}> {
    const filename = this.filePath(visibility, key);
    const record = await this.fileStorageRepository.findOne({where: {key, bucket: visibility}});
    if (!record) throw new HttpErrors.NotFound('File not found');
    try {
      return {body: await readFile(filename), mimeType: record.mimeType};
    } catch (error) {
      if (error.code === 'ENOENT') throw new HttpErrors.NotFound('File not found');
      throw error;
    }
  }

  private filePath(visibility: Visibility, key: string): string {
    if (!/^[a-f0-9]{24}$/.test(key)) throw new HttpErrors.NotFound('File not found');
    return path.join(this.root, visibility, key);
  }

  private async removeLocalFiles(files: Pick<FileStorage, 'bucket' | 'key'>[]): Promise<void> {
    for (const {bucket, key} of files) {
      if (bucket !== 'public' && bucket !== 'identity') continue;
      try {
        await rm(this.filePath(bucket, key), {force: true});
      } catch (error) {
        console.error('Error removing local file', key, error);
      }
    }
  }

  private afterTransaction(
    transaction: Transaction | undefined,
    event: 'commit' | 'rollback',
    work: () => Promise<void>,
  ): void {
    // LoopBack transactions expose the observer mixin at runtime.
    const observable = transaction as Transaction & {
      observe(name: string, observer: (context: unknown, next: () => void) => void): void;
    };
    observable?.observe(`after ${event}`, (_context, next) => {
      void work().finally(next);
    });
  }
}
