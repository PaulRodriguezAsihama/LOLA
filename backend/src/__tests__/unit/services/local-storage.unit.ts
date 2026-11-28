import {expect} from '@loopback/testlab';
import {mkdtemp, rm} from 'fs/promises';
import {tmpdir} from 'os';
import path from 'path';
import {FileStorage} from '../../../models';
import {FileStorageRepository} from '../../../repositories';
import {LocalStorageService} from '../../../services/local-storage.service';

describe('LocalStorageService', () => {
  let root: string;
  let previousRoot: string | undefined;
  let records: FileStorage[];
  let storage: LocalStorageService;
  const file = {
    originalname: 'test.png',
    mimetype: 'image/png',
    buffer: Buffer.from('test data'),
    size: 9,
  } as Express.Multer.File;

  beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'cattletoken-files-'));
    previousRoot = process.env.LOCAL_STORAGE_DIR;
    process.env.LOCAL_STORAGE_DIR = root;
    records = [];
    storage = new LocalStorageService({
      createAll: async (files: FileStorage[]) => files.map(metadata => {
        const record = new FileStorage({...metadata, id: metadata.key});
        records.push(record);
        return record;
      }),
      findOne: async ({where}: {where: {key: string; bucket: string}}) =>
        records.find(record => record.key === where.key && record.bucket === where.bucket),
      deleteAll: async ({id}: {id: {inq: string[]}}) => {
        const count = records.length;
        records = records.filter(record => !id.inq.includes(record.id));
        return {count: count - records.length};
      },
    } as unknown as FileStorageRepository);
  });

  afterEach(async () => {
    if (previousRoot === undefined) delete process.env.LOCAL_STORAGE_DIR;
    else process.env.LOCAL_STORAGE_DIR = previousRoot;
    await rm(root, {recursive: true, force: true});
  });

  it('serves a public upload and removes it when deleted', async () => {
    const [record] = await storage.uploadAndRegisterFile([file], 'image');
    expect((await storage.read(record.key, 'public')).body).to.eql(file.buffer);
    expect((await storage.deleteFiles([record])).count).to.equal(1);
    await expect(storage.read(record.key, 'public')).to.be.rejectedWith('File not found');
  });

  it('keeps identity uploads out of the public namespace', async () => {
    const [record] = await storage.uploadAndRegisterFile([file], 'image', undefined, 'identity');
    expect(record.linkFile).to.equal(`/identity-assets/${record.key}`);
    expect((await storage.read(record.key, 'identity')).body).to.eql(file.buffer);
    await expect(storage.read(record.key, 'public')).to.be.rejectedWith('File not found');
  });

  it('rejects invalid keys and MIME types', async () => {
    await expect(storage.read('../secret', 'public')).to.be.rejectedWith('File not found');
    await expect(storage.uploadAndRegisterFile([{...file, mimetype: 'text/html'}], 'image'))
      .to.be.rejectedWith('Invalid file or unsupported MIME type');
  });
});
