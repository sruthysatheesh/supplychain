import nextConnect from 'next-connect';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

// Ensure uploads folder exists
const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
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

handler.post((req, res) => {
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

  const uploadedFileNames = req.files.map((file) => file.filename);

  console.log('Form Data:', req.body);
  console.log('Uploaded Files:', uploadedFileNames);

  res.status(200).json({ message: 'Farm registered successfully!' });
});

// ✅ This is now the correct ESM export
export default handler;

// ✅ Required for file upload with FormData
export const config = {
  api: {
    bodyParser: false,
  },
};
