export type FileType = 'image' | 'document' | 'mixed';
export type ImageType = {
  buffer: Buffer;
  mimetype?: string;
  originalname: string;
  size: number;
};
export const mimeTypesAllowed: {[K in FileType]: string[]} = {
  document: ['application/pdf', 'application/json'],
  image: ['image/png', 'image/png', 'image/png', 'image/png', 'image/jpeg'],
  mixed: [
    //PDF Document
    'application/pdf',
    //Word Document
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    //Excel Document
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    //AutoCAD files
    'image/x-dwg', 'image/x-dxf', 'drawing/x-dwf',
    //Images
    'image/png', 'image/jpeg'
  ]
};
