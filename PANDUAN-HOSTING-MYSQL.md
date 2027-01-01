# Panduan Online Gratis (PHP + MySQL) — InfinityFree

Link portofolio publik **tidak menampilkan tombol/link Admin** agar hanya Anda yang tahu alamat panel adminnya.

- **Website Portofolio:** `https://domain-anda/`
- **Link Admin Pribadi (bookmark sendiri):** `https://domain-anda/admin.html` *(sudah diberi `noindex, nofollow` agar tidak muncul di Google)*

---

## 1. Buat Hosting & Database Gratis di InfinityFree
1. Daftar di [infinityfree.com](https://www.infinityfree.com) → **Create Account** (pilih subdomain gratis, mis. `agungwibisono.rf.gd`).
2. Di Control Panel (vPanel) → **MySQL Databases** → buat database baru (mis. `portofolio`).
3. Catat 4 informasi ini dari halaman MySQL Databases:
   - `MySQL Host Name` (contoh: `sql123.infinityfree.com`)
   - `MySQL Database Name` (contoh: `if0_12345678_portofolio`)
   - `MySQL User Name` (contoh: `if0_12345678`)
   - `MySQL Password`

## 2. Import Database
1. Buka **phpMyAdmin** dari Control Panel.
2. Pilih database Anda di panel kiri.
3. Buka tab **Import** → pilih file `database.sql` → klik **Import / Go**.

> **Catatan:** Di InfinityFree, hapus 3 baris `CREATE DATABASE ...` dan `USE ...;` di bagian atas `database.sql` sebelum import (karena database sudah dibuat lewat panel).

## 3. Upload File Proyek
Upload isi folder `c:\Users\USER\portofolio` ke dalam folder `htdocs/` di File Manager InfinityFree (atau FTP):
- `index.html`, `styles.css`, `script.js`
- `admin.html`, `admin.css`, `admin.js`
- `assets/`
- `api/` (`config.php`, `portfolio.php`, `auth.php`, `admin.php`, `install.php`)
- `uploads/.htaccess`

## 4. Pasang Kredensial Database
Di dalam folder `htdocs/api/`, salin `config.local.php.example` menjadi **`config.local.php`**, lalu isi dengan 4 data MySQL dari Langkah 1.

*(File `api/config.local.php` otomatis di-ignore Git sehingga password database Anda tidak akan pernah ter-push ke GitHub.)*

## 5. Buat Akun Admin Pertama & Seed Data
Buat akun admin pertama melalui CLI atau request `POST` JSON ke `https://domain-anda/api/install.php`:
```json
{
  "email": "ujangggg27@gmail.com",
  "password": "PasswordKuatMinimal8Karakter",
  "name": "Agung Wibisono"
}
```
Setelah berhasil, **hapus file `api/install.php`** dari hosting untuk keamanan.

## 6. Selesai!
- Bagikan hanya **`https://domain-anda/`** ke perusahaan / CV / WhatsApp.
- Simpan **`https://domain-anda/admin.html`** sebagai bookmark pribadi Anda untuk menambah/mengubah proyek, profil, skill, testimoni, foto, dan CV PDF secara real-time.
