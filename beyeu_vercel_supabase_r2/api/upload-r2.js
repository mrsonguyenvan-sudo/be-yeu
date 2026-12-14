import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '4mb'
    }
  }
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const {
    R2_ACCOUNT_ID,
    R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY,
    R2_BUCKET_NAME,
    R2_PUBLIC_URL
  } = process.env;

  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET_NAME || !R2_PUBLIC_URL) {
    return res.status(503).json({ error: 'Cloudflare R2 environment variables are not configured.' });
  }

  try {
    const { filename = 'image.jpg', contentType = 'image/jpeg', base64Data, folder = 'uploads' } = req.body || {};
    if (!base64Data || typeof base64Data !== 'string') {
      return res.status(400).json({ error: 'Missing base64Data' });
    }

    const cleanBase64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
    const buffer = Buffer.from(cleanBase64, 'base64');

    const safeFolder = String(folder || 'uploads').replace(/[^a-z0-9_-]/gi, '');
    const safeName = String(filename || 'file.jpg').replace(/[^a-z0-9._-]/gi, '_');
    const key = `${safeFolder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName}`;

    const s3 = new S3Client({
      region: 'auto',
      endpoint: `https://${R2_ACCOUNT_ID.trim()}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: R2_ACCESS_KEY_ID.trim(),
        secretAccessKey: R2_SECRET_ACCESS_KEY.trim()
      }
    });

    await s3.send(new PutObjectCommand({
      Bucket: R2_BUCKET_NAME.trim(),
      Key: key,
      Body: buffer,
      ContentType: contentType || 'application/octet-stream',
      CacheControl: 'public, max-age=31536000, immutable'
    }));

    const publicBase = R2_PUBLIC_URL.trim().replace(/\/$/, '');
    return res.status(200).json({ url: `${publicBase}/${key}`, key });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'R2 upload failed' });
  }
}
