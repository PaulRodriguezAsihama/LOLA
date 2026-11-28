import { /* inject, */ BindingScope, injectable} from '@loopback/core';
import sanitizeHtml from 'sanitize-html';

@injectable({scope: BindingScope.TRANSIENT})
export class HtmlSanitizerService {
  constructor(/* Add @inject to inject parameters */) { }

  sanitizeHtml(htmlString: string) {
    let sanitizedContent: string = '';

    sanitizedContent = sanitizeHtml(htmlString);

    return sanitizedContent;
  }
}
