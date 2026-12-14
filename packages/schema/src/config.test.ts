import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_CONFIG, parseReelkitConfig } from './config';

const s3 = {
  kind: 's3',
  endpoint: 'https://s3.eu-central-003.backblazeb2.com',
  region: 'eu-central-003',
  bucket: 'b',
};

test('an empty config is the default: the sibling folder, no storage', () => {
  assert.deepEqual(parseReelkitConfig({}), DEFAULT_CONFIG);
  assert.deepEqual(DEFAULT_CONFIG, {
    content: { dir: '../reelkit-content', storage: { kind: 'none' } },
  });
});

test('an s3 storage without prefix gets an empty prefix', () => {
  const config = parseReelkitConfig({ content: { dir: 'x', storage: s3 } });
  assert.deepEqual(config.content.storage, { ...s3, prefix: '' });
  assert.equal(config.content.dir, 'x');
});

test('an s3 storage without bucket is refused, naming the field', () => {
  const { bucket: _, ...noBucket } = s3;
  assert.throws(
    () => parseReelkitConfig({ content: { storage: noBucket } }),
    (err: Error) => err.message.includes('bucket'),
  );
});

test('an unknown storage kind is refused', () => {
  assert.throws(() => parseReelkitConfig({ content: { storage: { kind: 'ftp' } } }));
});

test('unknown keys are refused at every level', () => {
  assert.throws(() => parseReelkitConfig({ contnet: {} }));
  assert.throws(() => parseReelkitConfig({ content: { folder: 'x' } }));
  assert.throws(() => parseReelkitConfig({ content: { storage: { ...s3, bukcet: 'b' } } }));
});
