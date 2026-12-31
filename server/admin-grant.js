import { createApp } from "./app.js";
const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error("Kullanım: npm run admin:grant -- hesap@eposta.com");
  process.exitCode = 1;
} else {
  const { db } = createApp();
  try {
    const user = db.prepare("SELECT id FROM users WHERE email=?").get(email);
    if (!user)
      throw Error(
        "Bu e-postayla kayıtlı hesap bulunamadı. Önce sitede hesap oluştur.",
      );
    db.prepare("UPDATE users SET role='admin' WHERE id=?").run(user.id);
    console.log(
      "Hesaba yönetici yetkisi verildi. Yönetici girişi ekranını kullanabilirsin.",
    );
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    db.close();
  }
}
