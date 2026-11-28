import {expect} from '@loopback/testlab';
import {SolanaPdaService} from '../../../services';

describe('SolanaPdaService (unit)', () => {
  let service: SolanaPdaService;

  beforeEach(() => {
    service = new SolanaPdaService();
  });

  it('returns the same deterministic id for equivalent normalized inputs', () => {
    const first = service.deriveDeterministicId('campaign', [' Project-1 ', ' Campaign-A ']);
    const second = service.deriveDeterministicId('campaign', ['project-1', 'campaign-a']);

    expect(first).to.equal(second);
  });

  it('returns a different id when seeds differ', () => {
    const first = service.deriveDeterministicId('campaign', ['project-1', 'campaign-a']);
    const second = service.deriveDeterministicId('campaign', ['project-1', 'campaign-b']);

    expect(first).to.not.equal(second);
  });

  it('real PDA derivation is deterministic for exact same input', () => {
    const first = service.deriveCampaignPda('project-1', 'campaign-a');
    const second = service.deriveCampaignPda('project-1', 'campaign-a');

    expect(first).to.equal(second);
  });

  it('real PDA derivation produces different addresses for different seeds', () => {
    const first = service.deriveCampaignPda('project-1', 'campaign-a');
    const second = service.deriveCampaignPda('project-1', 'campaign-b');

    expect(first).to.not.equal(second);
  });

  it('includes namespace as a prefix for traceability', () => {
    const deterministicId = service.deriveDeterministicId('project', ['abc-123']);

    expect(deterministicId.startsWith('project_')).to.equal(true);
  });

  it('throws when namespace is missing', () => {
    expect(() => service.deriveDeterministicId('', ['seed'])).to.throw();
  });

  it('throws when any seed becomes empty after normalization', () => {
    expect(() => service.deriveDeterministicId('campaign', ['   '])).to.throw();
  });
});
