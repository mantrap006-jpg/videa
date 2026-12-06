import mongoose from "mongoose";

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("Set MONGODB_URI before running this migration.");

await mongoose.connect(uri, { bufferCommands: false });
try {
  const collection = mongoose.connection.collection("videos");
  const duplicateIds = await collection.aggregate([
    { $match: { youtubeId: { $type: "string", $gt: "" } } },
    { $group: { _id: "$youtubeId", count: { $sum: 1 }, ids: { $push: "$_id" } } },
    { $match: { count: { $gt: 1 } } },
    { $limit: 10 }
  ]).toArray();

  if (duplicateIds.length) {
    throw new Error(
      "Duplicate YouTube IDs exist. Resolve these records before creating the unique index: " +
      duplicateIds.map(item => item._id + " (" + item.count + ")").join(", ")
    );
  }

  const indexes = await collection.indexes();
  const oldTitleIndex = indexes.find(index => index.name === "unique_normalized_video_title");
  if (oldTitleIndex) {
    await collection.dropIndex("unique_normalized_video_title");
    console.log("Removed the obsolete unique movie-title index.");
  }

  await collection.createIndex(
    { titleKey: 1 },
    { name: "video_title_key", sparse: true }
  );
  await collection.createIndex(
    { youtubeId: 1 },
    { name: "unique_youtube_video_id", unique: true, partialFilterExpression: { youtubeId: { $type: "string", $gt: "" } } }
  );
  console.log("Movie indexes updated: titles may repeat; YouTube video IDs remain unique.");
} finally {
  await mongoose.disconnect();
}
