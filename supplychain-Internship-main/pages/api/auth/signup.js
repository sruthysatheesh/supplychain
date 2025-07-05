import { connectToDatabase } from "../../../lib/mongodb";
import bcrypt from 'bcrypt';

export default async function handler(req, res) {

      const { db } = await connectToDatabase("signup");

  if (req.method !== 'POST') return res.status(405).json({ message: 'Method not allowed' });

  const { name, email, password, role, Phone, wallet } = req.body;

  if (!email || !password || !role) {
    return res.status(400).json({ message: 'Missing required fields' });
  }
    //   const hashedPassword = await bcrypt.hash(password, 10);
  console.log(role);

  try {

    const existingUser = await db.collection("Farmer").findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }
        
    await db.collection("users").insertOne({ name, email, password, role, Phone, wallet });

    res.status(201).json({ message: 'User registered successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Internal server error' });
  }
}