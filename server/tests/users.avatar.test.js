import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../src/app.js';
import { User } from '../src/models/index.js';
import { authHeader, createUser } from './helpers.js';

// Cloudinary simulé : aucun appel réseau, aucune clé nécessaire.
const { uploadStream, destroy, configured } = vi.hoisted(() => ({
  uploadStream: vi.fn(),
  destroy: vi.fn(),
  configured: { value: true },
}));
vi.mock('../src/config/cloudinary.js', () => ({
  isCloudinaryConfigured: () => configured.value,
  cloudinary: { uploader: { upload_stream: uploadStream, destroy } },
}));

const URL = '/api/users/me/avatar';
const CLOUD = 'https://res.cloudinary.com/demo/image/upload';
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(60)]);
const WEBP = Buffer.concat([
  Buffer.from('RIFF'),
  Buffer.from([0x24, 0, 0, 0]),
  Buffer.from('WEBPVP8 '),
  Buffer.alloc(40),
]);

let uploadCount;

beforeEach(() => {
  configured.value = true;
  uploadCount = 0;
  uploadStream.mockReset();
  uploadStream.mockImplementation((options, callback) => ({
    end: () => {
      uploadCount += 1;
      callback(null, { secure_url: `${CLOUD}/v2/${options.folder}/avatar-${uploadCount}.png` });
    },
  }));
  destroy.mockReset();
  destroy.mockResolvedValue({ result: 'ok' });
});

function patchAvatar(
  user,
  files = [{ buffer: PNG, filename: 'moi.png', contentType: 'image/png' }],
) {
  let req = request(app).patch(URL);
  if (user) req = req.set(authHeader(user));
  for (const file of files) {
    req = req.attach(file.field ?? 'avatar', file.buffer, {
      filename: file.filename,
      contentType: file.contentType,
    });
  }
  return req;
}

const deleteAvatar = (user) => {
  const req = request(app).delete(URL);
  return user ? req.set(authHeader(user)) : req;
};

describe('US1.6 — PATCH /api/users/me/avatar', () => {
  it('envoie la photo dans rehla/avatars, recadrée en carré 400×400 sur le visage', async () => {
    const user = await createUser();

    const res = await patchAvatar(user);

    expect(res.status).toBe(200);
    expect(res.body.user.avatarUrl).toBe(`${CLOUD}/v2/rehla/avatars/avatar-1.png`);
    expect(res.body.user).not.toHaveProperty('password');
    expect(uploadStream).toHaveBeenCalledTimes(1);
    expect(uploadStream.mock.calls[0][0]).toMatchObject({
      folder: 'rehla/avatars',
      resource_type: 'image',
      transformation: [{ width: 400, height: 400, crop: 'fill', gravity: 'face' }],
    });
    expect((await User.findById(user._id)).avatarUrl).toBe(
      `${CLOUD}/v2/rehla/avatars/avatar-1.png`,
    );
    expect(destroy).not.toHaveBeenCalled();
  });

  it.each([
    ['JPEG', JPEG, 'moi.jpg', 'image/jpeg'],
    ['WebP', WEBP, 'moi.webp', 'image/webp'],
  ])('accepte une image %s', async (_label, buffer, filename, contentType) => {
    const user = await createUser();

    const res = await patchAvatar(user, [{ buffer, filename, contentType }]);

    expect(res.status).toBe(200);
    expect(res.body.user.avatarUrl).toMatch(/rehla\/avatars\//);
  });

  it('remplace la photo : l’ancienne est supprimée de Cloudinary', async () => {
    const user = await createUser({ avatarUrl: `${CLOUD}/v1/rehla/avatars/ancienne.jpg` });

    const res = await patchAvatar(user);

    expect(res.status).toBe(200);
    expect(res.body.user.avatarUrl).toBe(`${CLOUD}/v2/rehla/avatars/avatar-1.png`);
    expect(destroy).toHaveBeenCalledTimes(1);
    expect(destroy).toHaveBeenCalledWith('rehla/avatars/ancienne', { resource_type: 'image' });
  });

  it('ne supprime pas une ancienne photo hébergée ailleurs que dans rehla/avatars', async () => {
    const user = await createUser({ avatarUrl: 'https://example.com/photo.png' });
    const other = await createUser({ avatarUrl: `${CLOUD}/v1/rehla/services/dar.jpg` });

    expect((await patchAvatar(user)).status).toBe(200);
    expect((await patchAvatar(other)).status).toBe(200);

    expect(destroy).not.toHaveBeenCalled();
  });

  it('la photo reste en place si la suppression de l’ancienne échoue', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    destroy.mockRejectedValue(new Error('Cloudinary indisponible'));
    const user = await createUser({ avatarUrl: `${CLOUD}/v1/rehla/avatars/ancienne.jpg` });

    const res = await patchAvatar(user);

    expect(res.status).toBe(200);
    expect((await User.findById(user._id)).avatarUrl).toBe(
      `${CLOUD}/v2/rehla/avatars/avatar-1.png`,
    );
  });

  it.each([
    ['un PDF', Buffer.from('%PDF-1.4 contenu'), 'cv.pdf', 'application/pdf'],
    ['un GIF', Buffer.from('GIF89a........'), 'anim.gif', 'image/gif'],
    [
      'un SVG',
      Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),
      'logo.svg',
      'image/svg+xml',
    ],
  ])('refuse %s (400)', async (_label, buffer, filename, contentType) => {
    const user = await createUser();

    const res = await patchAvatar(user, [{ buffer, filename, contentType }]);

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Format de photo non accepté.');
    expect(res.body.details).toEqual([
      { field: 'avatar', message: `« ${filename} » n'est pas une image JPEG, PNG ou WebP.` },
    ]);
    expect(uploadStream).not.toHaveBeenCalled();
  });

  it('refuse un faux PNG (type annoncé image/png, contenu texte)', async () => {
    const user = await createUser();

    const res = await patchAvatar(user, [
      {
        buffer: Buffer.from('ceci n’est pas une image'),
        filename: 'faux.png',
        contentType: 'image/png',
      },
    ]);

    expect(res.status).toBe(400);
    expect(res.body.details).toEqual([
      { field: 'avatar', message: "« faux.png » n'est pas une image JPEG, PNG ou WebP valide." },
    ]);
    expect(uploadStream).not.toHaveBeenCalled();
  });

  it('refuse une photo de plus de 2 Mo (400)', async () => {
    const user = await createUser();
    const big = Buffer.concat([PNG, Buffer.alloc(2 * 1024 * 1024)]);

    const res = await patchAvatar(user, [
      { buffer: big, filename: 'grande.png', contentType: 'image/png' },
    ]);

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('La photo de profil doit peser au plus 2 Mo.');
    expect(res.body.details[0].field).toBe('avatar');
    expect(uploadStream).not.toHaveBeenCalled();
  });

  it('refuse plusieurs photos ou un autre champ que « avatar » (400)', async () => {
    const user = await createUser();
    const png = { buffer: PNG, filename: 'a.png', contentType: 'image/png' };

    const two = await patchAvatar(user, [png, { ...png, filename: 'b.png' }]);
    const wrongField = await patchAvatar(user, [{ ...png, field: 'photo' }]);

    expect(two.status).toBe(400);
    expect(two.body.message).toBe('Envoyez une seule photo de profil.');
    expect(wrongField.status).toBe(400);
    expect(wrongField.body.details).toEqual([
      { field: 'avatar', message: 'Envoyez une seule photo de profil, dans le champ « avatar ».' },
    ]);
    expect(uploadStream).not.toHaveBeenCalled();
  });

  it('refuse une requête sans fichier (400)', async () => {
    const user = await createUser();

    const res = await patchAvatar(user, []);

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Choisissez une photo de profil à envoyer.');
    expect(res.body.details[0].field).toBe('avatar');
  });

  it('Cloudinary indisponible : 503 avec un message clair, la photo actuelle est gardée', async () => {
    configured.value = false;
    const user = await createUser({ avatarUrl: `${CLOUD}/v1/rehla/avatars/actuelle.jpg` });

    const res = await patchAvatar(user);

    expect(res.status).toBe(503);
    expect(res.body.message).toBe(
      "L'envoi des photos est momentanément indisponible. Réessayez dans quelques instants.",
    );
    expect((await User.findById(user._id)).avatarUrl).toBe(
      `${CLOUD}/v1/rehla/avatars/actuelle.jpg`,
    );
  });

  it('fonctionne pour un prestataire et un administrateur', async () => {
    const prestataire = await createUser({ role: 'prestataire' });
    const admin = await createUser({ role: 'admin' });

    expect((await patchAvatar(prestataire)).status).toBe(200);
    expect((await patchAvatar(admin)).status).toBe(200);
  });

  it('exige d’être connecté (401)', async () => {
    const res = await patchAvatar(null);

    expect(res.status).toBe(401);
    expect(uploadStream).not.toHaveBeenCalled();
  });
});

describe('US1.6 — DELETE /api/users/me/avatar', () => {
  it('retire la photo du compte et de Cloudinary', async () => {
    const user = await createUser({ avatarUrl: `${CLOUD}/v1/rehla/avatars/moi.webp` });

    const res = await deleteAvatar(user);

    expect(res.status).toBe(200);
    expect(res.body.user).not.toHaveProperty('avatarUrl');
    expect((await User.findById(user._id)).avatarUrl).toBeUndefined();
    expect(destroy).toHaveBeenCalledWith('rehla/avatars/moi', { resource_type: 'image' });
  });

  it('sans photo : rien à supprimer, réponse 200', async () => {
    const user = await createUser();

    const res = await deleteAvatar(user);

    expect(res.status).toBe(200);
    expect(res.body.user).not.toHaveProperty('avatarUrl');
    expect(destroy).not.toHaveBeenCalled();
  });

  it('exige d’être connecté (401)', async () => {
    expect((await deleteAvatar(null)).status).toBe(401);
  });
});

describe('US1.6 — suppression d’un compte par l’administrateur', () => {
  it('supprime aussi la photo de profil sur Cloudinary', async () => {
    const admin = await createUser({ role: 'admin' });
    const user = await createUser({ avatarUrl: `${CLOUD}/v1/rehla/avatars/partant.png` });

    const res = await request(app).delete(`/api/admin/users/${user._id}`).set(authHeader(admin));

    expect(res.status).toBe(204);
    expect(destroy).toHaveBeenCalledWith('rehla/avatars/partant', { resource_type: 'image' });
  });
});
