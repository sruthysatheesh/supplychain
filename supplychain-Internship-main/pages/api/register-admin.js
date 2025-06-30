import nextConnect from 'next-connect';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { connectToDatabase } from '../../lib/mongodb';


export default async function handler(req, res){
      if (req.method !== "GET") {
    return res.status(405).json({ message: "Method Not Allowed" });
  }

  try {
    const { db } = await connectToDatabase('farm-registrations');
    const result = await db.collection('farms').find({}).toArray();

    res.status(200).json({
      message: 'Farm registered get!',
      text:result,
    });
  } catch (error) {
    console.error('registration error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};



