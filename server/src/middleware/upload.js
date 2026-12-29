const mongoose = require('mongoose');
const multer = require('multer');
const sharp = require('sharp');

const Image = mongoose.model('ProduceImage', new mongoose.Schema({ data: Buffer }));
const receive = multer({
  storage: multer.memoryStorage(),
  limits: { files: 5, fileSize: 5 * 1024 * 1024, fields: 20, fieldSize: 8192, parts: 26 },
}).array('images', 5);

async function prepare(req, res, next) {
  req.images = [];
  try {
    for (const file of req.files || []) {
      const image = sharp(file.buffer, { limitInputPixels: 24000000 });
      const { format } = await image.metadata();
      if (!['jpeg', 'png', 'webp'].includes(format)) throw new Error('Unsupported image');
      const data = await image
        .rotate()
        .resize(1600, 1600, {
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp()
        .toBuffer();
      req.images.push(new Image({ data }));
    }
    next();
  } catch {
    res
      .status(400)
      .json({ success: false, message: 'Use valid JPEG, PNG or WebP images up to 24 MP.' });
  }
}

async function saveListing(listing, images, actor) {
  const audit = actor?.role === 'admin';
  if (!images.length && !audit) return listing.save();
  return Image.db.transaction(async (session) => {
    for (const image of images) await image.save({ session });
    await listing.save({ session });
    if (audit) {
      await require('../models/Audit').record(
        session,
        actor,
        listing.archived ? 'archive' : 'edit',
        'listings',
        listing._id,
        'Direct listing management',
      );
    }
  });
}

async function serve(req, res, next) {
  try {
    const image = await Image.findById(req.params.id);
    if (!image) return res.sendStatus(404);
    res
      .set('Cache-Control', 'public, max-age=86400, immutable')
      .type('image/webp')
      .send(image.data);
  } catch (error) {
    next(error);
  }
}

module.exports = { receive, prepare, saveListing, serve };
