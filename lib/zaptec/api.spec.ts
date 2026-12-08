import nock from 'nock';
import { ZaptecApi } from './api';
import assert from 'assert';

// Mock Homey object for tests
const mockHomey = {
  __: (key: string) => key
};

const api = new ZaptecApi('1.0.0', mockHomey);

describe('Zaptec API Client', () => {
  it('should use token after authentication', async () => {
    nock('https://api.zaptec.com')
      .post('/oauth/token', 'grant_type=password&username=test&password=123')
      .reply(200, {
        access_token: 'VALID_TOKEN',
        token_type: 'Bearer',
        expires_in: 9000,
      });

    nock('https://api.zaptec.com')
      .matchHeader('Authorization', 'Bearer VALID_TOKEN')
      .get('/api/chargers')
      .reply(200, {});

    await api.authenticate('test', '123');
    await api.getChargers({});
  });

  it('should retry authentication on transient 503 responses', async () => {
    const scope = nock('https://api.zaptec.com')
      .post('/oauth/token')
      .reply(503, 'Service Unavailable', { 'Retry-After': '0' })
      .post('/oauth/token')
      .reply(200, {
        access_token: 'RETRIED_TOKEN',
        token_type: 'Bearer',
        expires_in: 9000,
      });

    assert.strictEqual(await api.authenticate('test', '123'), 9000);
    assert.ok(scope.isDone());
  });
});
