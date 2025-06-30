import nextConnect from 'next-connect';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { connectToDatabase } from '../../lib/mongodb';

// Ensure uploads folder exists
const uploadDir = path.join(process.cwd(), 'public/uploads'); 
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer setup
const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  },
});
const upload = multer({ storage });

const handler = nextConnect({
  onError(error, req, res) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Something went wrong!' });
  },
  onNoMatch(req, res) {
    res.status(405).json({ error: `Method '${req.method}' Not Allowed` });
  },
});
 
handler.use(upload.array('certificates'));

handler.post(async (req, res) => {
  try {
    const {
      farmName,
      farmingType,
      farmDescription,
      country,
      region,
      address,
      coordinates,
      walletAddress,
      organicCertified,
      fairtradeCertified,
      otherCertification,
      certificationDetails,
      dataSharing,
      termsAgreement,
    } = req.body;

    const uploadedFilePaths = req.files.map((file) => `/uploads/${file.filename}`);

    const { db } = await connectToDatabase('farm-registrations');

    const newFarm = {
      farmName,
      farmingType,
      farmDescription,
      country,
      region,
      address,
      coordinates,
      walletAddress,
      organicCertified: organicCertified === 'true',
      fairtradeCertified: fairtradeCertified === 'true',
      otherCertification: otherCertification === 'true',
      certificationDetails,
      dataSharing,
      termsAgreement: termsAgreement === 'true',
      certificateFiles: uploadedFilePaths,
      createdAt: new Date(),
      approval: 'pending',
      note:''
    };

    const result = await db.collection('farms').insertOne(newFarm);

    res.status(200).json({
      message: 'Farm registered successfully!',
      id: result.insertedId,
    });
  } catch (error) {
    console.error('registration error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

export const config = {
  api: {
    bodyParser: false, 
  },
};

export default handler;

