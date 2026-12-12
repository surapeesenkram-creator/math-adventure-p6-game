# คู่มือการเผยแพร่เกม MATH ADVENTURE 3D บน GitHub Pages (ฟรี 100%)

โปรเจกต์นี้ทำงานแบบ **Static Web Application (Client-side 100%)** บนเบราว์เซอร์โดยตรง ไม่ต้องใช้ Node.js Server, Backend หรือ API Key ใด ๆ จึงสามารถเผยแพร่ฟรีบน GitHub Pages ได้ทันที

## ขั้นตอนการอัปโหลดและเปิดใช้งาน GitHub Pages

1. **สร้าง Repository ใหม่บน GitHub** (ตั้งค่าเป็น Public เพื่อให้ใช้ GitHub Pages ฟรี)
2. **อัปโหลดโค้ดทั้งหมดขึ้น GitHub** ไปยัง branch `main`
   - ตรวจสอบว่ามีไฟล์ `.github/workflows/deploy.yml` อยู่ใน Repository ด้วย
   - ห้ามอัปโหลดไฟล์ `.env` จริง (`.gitignore` ได้ป้องกันไว้ให้แล้ว)
3. **เปิดใช้งาน GitHub Pages**
   - เข้าไปที่หน้า Repository บน GitHub → คลิก **Settings** → เลือกเมนู **Pages** ทางซ้าย
   - ในหัวข้อ **Build and deployment** → **Source** ให้เลือกเป็น **GitHub Actions**
4. **รอระบบ Build & Deploy อัตโนมัติ**
   - เข้าไปที่แท็บ **Actions** เพื่อดูสถานะ Workflow `Deploy MATH ADVENTURE 3D to GitHub Pages`
   - เมื่อขึ้นเครื่องหมายถูกสีเขียว จะได้ URL สาธารณะ เช่น `https://<username>.github.io/<repo-name>/` พร้อมเล่นได้ทั้งบนคอมพิวเตอร์ แท็บเล็ต และมือถือทันที
