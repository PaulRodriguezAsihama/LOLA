import {HttpErrors, Request, Response} from '@loopback/rest';
import multer, {MulterError} from 'multer';
import {promisify} from 'util';
import {PROD_MODE} from './others';

export async function parseFormData(request: Request, response: Response, fields: multer.Field[], maxFileSize = 5 * 1024 * 1024) {
  const storage = multer.memoryStorage();
  const upload = multer({
    storage,
    limits: {fileSize: maxFileSize}
  });

  try {
    const asyncUpload = promisify(upload.fields(fields));
    await asyncUpload(request, response);
  } catch (error) {
    if (error instanceof MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        throw new HttpErrors.PayloadTooLarge('El tamaño del archivo supera el límite de 5MB');
      }
      throw new HttpErrors.BadRequest(error.message);
    }
    throw new HttpErrors.BadRequest('Archivos incorrectos');
  }
}

export async function errorMessageResponse(error: Error, errorMessage: string) {
  const message = {
    message: errorMessage,
    details: error.message ?? error
  };

  if (PROD_MODE) {
    message.details = '';
  }

  return message;
}
