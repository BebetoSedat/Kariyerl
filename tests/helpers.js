export async function register(
  base,
  email = "test@example.com",
  name = "Test Kullanıcısı",
  extra = {},
) {
  const response = await fetch(base + "/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password: "TestParola123!", ...extra }),
  });
  if (response.status !== 201)
    throw Error("Test hesabı oluşturulamadı: " + (await response.text()));
  return response.headers.get("set-cookie").split(";")[0];
}
