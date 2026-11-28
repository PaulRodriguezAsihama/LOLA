import {RequestBodyObject} from '@loopback/rest'

export const SingleFileRequest = (tag: string): RequestBodyObject => ({
  description: 'Project image to update: ' + tag,
  required: true,
  content: {
    'multipart/form-data': {
      'x-parser': 'stream',
      schema: {
        type: 'object',
        properties: {
          [tag]: {
            type: 'string',
            format: 'binary'
          },
        }
      }
    }
  }
})

export const SingleFileWithDescriptionRequest = (tag: string): RequestBodyObject => ({
  description: 'Project image to update: ' + tag,
  required: true,
  content: {
    'multipart/form-data': {
      'x-parser': 'stream',
      schema: {
        type: 'object',
        properties: {
          [tag]: {
            type: 'string',
            format: 'binary'
          },
          description: {
            type: 'string',
            maxLength: 64
          }
        }
      }
    }
  }
})
