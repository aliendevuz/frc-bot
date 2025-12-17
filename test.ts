import dotenv from 'dotenv';

dotenv.config();

const raw = process.env.FIREBASE_SERVICE_ACCOUNT;

if (!raw) {
  console.error("FIREBASE_SERVICE_ACCOUNT topilmadi!");
  process.exit(1);
}

try {
  // Agar .env ichida bitta qatorda JSON bo‘lsa (escaped bo‘lishi mumkin)
  const parsed = JSON.parse(raw);

  console.log("Firebase Service Account (parsed):");
  console.log(parsed);

  // Chiroyli formatlab chiqarish
  console.log("\nPretty JSON:");
  console.log(JSON.stringify(parsed, null, 2));
  
} catch (err) {
  console.error("JSON formatida xato:", err);
}
