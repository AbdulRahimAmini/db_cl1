# 🏠 OMS — Orphan Management System
## راهنمای Deploy آنلاین: MongoDB Atlas + GitHub + Render.com

---

## مرحله ۱ — MongoDB Atlas (رایگان)

1. به **[mongodb.com/cloud/atlas](https://mongodb.com/cloud/atlas)** بروید → **Sign Up**
2. **Create a Cluster → M0 Free Tier** انتخاب کنید
3. **Database Access** → **Add New Database User**
   - Username: `oms`
   - Password: یک رمز انتخاب کنید (مثل `OMS2024!`)
   - Role: **Atlas admin** → **Add User**
4. **Network Access** → **Add IP Address** → **Allow Access from Anywhere** → **Confirm**
5. **Clusters → Connect → Connect your application**
6. Connection string را کپی کنید و `<password>` را با رمز واقعی عوض کنید:
```
mongodb+srv://oms:OMS2024!@cluster0.xxxxx.mongodb.net/oms?retryWrites=true&w=majority
```

---

## مرحله ۲ — GitHub

1. به **[github.com](https://github.com)** بروید → **New Repository**
2. Name: `oms-orphan-management` → **Private** → **Create**
3. این پوشه را آپلود کنید:

```bash
git init
git add .
git commit -m "OMS initial deploy"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/oms-orphan-management.git
git push -u origin main
```

---

## مرحله ۳ — Render.com (رایگان)

1. به **[render.com](https://render.com)** → **Sign Up with GitHub**
2. **New → Web Service** → repo `oms-orphan-management` انتخاب کنید
3. تنظیمات:
   - Build Command: `npm install`
   - Start Command: `node server.js`
   - Plan: **Free**
4. **Environment Variables:**
   - Key: `MONGODB_URI` → Value: ← connection string از مرحله ۱
5. **Create Web Service** → صبر کنید ۳-۵ دقیقه

**آدرس:** `https://oms-orphan-management.onrender.com`

---

## ورود اول به سیستم

```
Org ID:   my-orphan-org   ← هر نام دلخواه (فقط a-z, 0-9, -)
Username: admin
Password: admin123
```

> ⭐ **اولین بار:** موسسه خودکار ساخته می‌شود. همیشه همان Org ID را بنویسید.

### کاربران پیش‌فرض:
| Username | Password  | نقش          |
|----------|-----------|--------------|
| admin    | admin123  | مدیر کامل    |
| editor   | edit123   | ویرایشگر     |
| viewer   | view123   | فقط مشاهده   |

---

## ساختار فایل‌ها

```
orphan-app/
├── server.js          ← بک‌اند Express + MongoDB
├── package.json
├── render.yaml
├── .env.example
├── .gitignore
└── public/
    └── index.html     ← کل سیستم مدیریت
```

---

## نکات مهم

| موضوع | توضیح |
|-------|-------|
| 💾 ذخیره | هر تغییر پس از ۰.۹ ثانیه خودکار به MongoDB ذخیره می‌شود |
| 🏠 Org ID | شناسه منحصربه‌فرد موسسه — همیشه همان را وارد کنید |
| 📦 داده‌ها | ایتام، کاربران، مکاتب، نمرات، فارغ‌التحصیلان، کتابخانه |
| 💰 هزینه | کاملاً رایگان (MongoDB M0 + Render Free) |
| ⚡ Sleep | Render Free بعد ۱۵ دقیقه می‌خوابد — اولین بار ۳۰ ثانیه طول می‌کشد |

---

## رفع مشکلات

**❌ خطای MongoDB:**
- Connection string را در Render → Environment Variables چک کنید
- Network Access در Atlas → Allow from Anywhere را تنظیم کنید

**❌ ورود کار نمی‌کند:**
- مطمئن شوید Org ID را دقیقاً مثل اولین بار وارد کردید
- سرور شاید خواب باشد — ۳۰ ثانیه صبر کنید
