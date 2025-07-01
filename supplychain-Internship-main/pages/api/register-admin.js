import { ObjectId } from "mongodb";
import { connectToDatabase } from "../../lib/mongodb";

export default async function handler(req, res) {
  const { db } = await connectToDatabase("farm-registrations");

  if (req.method === "GET") {
    try {
      const result = await db.collection("farms").find({}).toArray();
      return res.status(200).json({
        message: "Farms fetched!",
        text: result,
      });
    } catch (error) {
      console.error("GET error:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  if (req.method === "PATCH") {
    try {
      const { id, status, note } = req.body;
      console.log({ id, status, note })
            console.log(req.body)

      if (!id || !status) {
        return res.status(400).json({ message: "Missing 'id' or 'status'" });
      }

      const updateFields = { approval: status };
      if (status === "declined" && note) {
        updateFields.note = note;
      }

      const result = await db.collection("farms").updateOne(
        { _id: new ObjectId(id) },
        { $set: updateFields }
      );

      if (result.matchedCount === 0) {
        return res.status(404).json({ message: "Farm not found" });
      }

      return res.status(200).json({ message: "Status updated" });
    } catch (error) {
      console.error("PATCH error:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  // If method is not GET or PATCH
  return res.status(405).json({ message: "Method Not Allowed" });
}



