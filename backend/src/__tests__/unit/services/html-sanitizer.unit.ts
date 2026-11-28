import {expect} from '@loopback/testlab';
import {HtmlSanitizerService} from '../../../services';

describe('Html Sanitizer Service', () => {
  const service = new HtmlSanitizerService();

  it('should remove script tags', () => {
    const input = '<p>Hello</p><script>alert("XSS")</script>';
    expect(service.sanitizeHtml(input)).to.be.equal('<p>Hello</p>');
  });

  it('should remove onclick attributes', () => {
    const input = '<a href="#" onclick="alert(\'XSS\')">Click me</a>';
    expect(service.sanitizeHtml(input)).to.be.equal('<a href="#">Click me</a>');
  });

  it('should remove onerror attributes', () => {
    const input = '<img src="invalid.jpg" onerror="alert(\'XSS\')" alt="Image">';
    expect(service.sanitizeHtml(input)).to.be.equal('');
  });

  it('should remove javascript: URLs', () => {
    const input = '<a href="javascript:alert(\'XSS\')">Click me</a>';
    expect(service.sanitizeHtml(input)).to.be.equal('<a>Click me</a>');
  });

  it('should remove data: URLs', () => {
    const input = '<a href="data:text/html;base64,PHNjcmlwdD5hbGVydCgnWFNTJyk8L3NjcmlwdD4=">Click me</a>';
    expect(service.sanitizeHtml(input)).to.be.equal('<a>Click me</a>');
  });

  it('should handle nested tags', () => {
    const input = '<div><script><p>Nested script</p></script></div>';
    expect(service.sanitizeHtml(input)).to.be.equal('<div></div>');
  });

  it('should remove iframe tags', () => {
    const input = '<iframe src="https://malicious-site.com"></iframe>';
    expect(service.sanitizeHtml(input)).to.be.equal('');
  });

  it('should remove svg tags with embedded script', () => {
    const input = '<svg><script>alert("XSS")</script></svg>';
    expect(service.sanitizeHtml(input)).to.be.equal('');
  });

  it('should handle uppercase tags and attributes', () => {
    const input = '<A HREF="javascript:alert(\'XSS\')" ONCLICK="alert(\'XSS\')">Click me</A>';
    expect(service.sanitizeHtml(input)).to.be.equal('<a>Click me</a>');
  });

  it('should remove meta tags with http-equiv refresh', () => {
    const input = '<meta http-equiv="refresh" content="0;url=http://malicious-site.com">';
    expect(service.sanitizeHtml(input)).to.be.equal('');
  });

  it('should handle entities in attributes', () => {
    const input = '<a href="&#106;&#97;&#118;&#97;&#115;&#99;&#114;&#105;&#112;&#116;&#58;alert(\'XSS\')">Click me</a>';
    expect(service.sanitizeHtml(input)).to.be.equal('<a>Click me</a>');
  });

  it('should remove style tags', () => {
    const input = '<style>body { background: url("javascript:alert(\'XSS\')"); }</style>';
    expect(service.sanitizeHtml(input)).to.be.equal('');
  });

  it('should handle empty input', () => {
    expect(service.sanitizeHtml('')).to.be.equal('');
  });

});
