const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { config } = require('../config/env');
const { getFirebaseBucket } = require('../config/firebase');

async function storeResumeFile({ userId, originalName, mimeType, buffer }) {
  const safeExt = path.extname(originalName || '').toLowerCase() || '.pdf';
  const storedName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${safeExt}`;
  const storagePath = `resumes/${userId}/${storedName}`;

  const bucket = getFirebaseBucket();
  if (bucket) {
    const file = bucket.file(storagePath);
    await file.save(buffer, {
      contentType: mimeType,
      resumable: false,
      metadata: {
        metadata: {
          originalName,
          uploadedBy: String(userId),
        },
      },
    });

    let signedUrl = '';
    try {
      const [url] = await file.getSignedUrl({
        action: 'read',
        expires: Date.now() + 7 * 24 * 60 * 60 * 1000,
      });
      signedUrl = url;
    } catch (_err) {
      signedUrl = `gs://${bucket.name}/${storagePath}`;
    }

    return {
      storedName,
      storageProvider: 'firebase',
      storagePath,
      fileUrl: signedUrl,
    };
  }

  // Local disk fallback when Firebase Storage bucket is not configured
  const userDir = path.join(config.uploads.localDir, 'resumes', String(userId));
  fs.mkdirSync(userDir, { recursive: true });
  const localPath = path.join(userDir, storedName);
  fs.writeFileSync(localPath, buffer);

  return {
    storedName,
    storageProvider: 'local',
    storagePath: localPath,
    fileUrl: '',
  };
}

module.exports = { storeResumeFile };
