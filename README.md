# Watch Together - مشروع مشاهدة الفيديو الجماعي

موقع حديث يسمح للمستخدمين بإنشاء غرف لمشاهدة الفيديوهات بشكل متزامن مع الدردشة التفاعلية.

## المميزات

- 🎬 مشاهدة الفيديو بشكل متزامن مع أصدقائك
- 💬 دردشة تفاعلية في الوقت الفعلي
- 🔐 غرف خاصة وعامة
- 👤 تسجيل دخول عبر Google والبريد الإلكتروني
- 🌙 دعم الوضع الداكن/الفاتح
- 📱 تصميم متجاوب لجميع الشاشات
- 🔗 دعم روابط YouTube, Vimeo, MP4

## التقنيات

- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Video Player**: Video.js
- **Backend**: Firebase
  - Authentication
  - Firestore Database
  - Realtime Database

## الإعداد

### 1. إنشاء مشروع Firebase

1. اذهب إلى [Firebase Console](https://console.firebase.google.com/)
2. أنشئ مشروع جديد
3. فعّل Authentication:
   - Google Sign-in
   - Email/Password
4. أنشئ Firestore Database
5. أنشئ Realtime Database

### 2. إضافة مفاتيح Firebase

افتح ملف `js/firebase-config.js` واستبدل القيم التالية:

```
javascript
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_PROJECT_ID.appspot.com",
    messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
    appId: "YOUR_APP_ID",
    databaseURL: "https://YOUR_PROJECT_ID-default-rtdb.firebase.io"
};
```

### 3. تشغيل المشروع

افتح ملف `index.html` في متصفحك أو استخدم خادم محلي:

```
bash
# باستخدام Python
python -m http.server 8000

# أو باستخدام Node.js
npx serve .
```

## هيكل المشروع

```
watch-together/
├── index.html          # الصفحة الرئيسية (Splash Screen)
├── login.html          # تسجيل الدخول
├── register.html       # إنشاء حساب
├── room.html           # غرفة المشاهدة
├── css/
│   ├── variables.css   # متغيرات CSS
│   ├── main.css        # الأنماط الرئيسية
│   ├── splash.css      # شاشة الترحيب
│   ├── auth.css       # أنماط التسجيل
│   └── room.css       # أنماط الغرفة
├── js/
│   ├── firebase-config.js  # إعدادات Firebase
│   ├── auth.js         # إدارة المصادقة
│   ├── room.js         # إدارة الغرف
│   ├── video.js        # مشغل الفيديو
│   ├── chat.js         # الدردشة
│   └── app.js          # التطبيق الرئيسي
└── README.md
```

## القواعد الأمنية (Firestore)

```
json
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users collection
    match /users/{userId} {
      allow read: if true;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Rooms collection
    match /rooms/{room allow read: if true;
      allowId} {
      create: if request.auth != null;
      allow update: if request.auth != null;
      allow delete: if request.auth != null && request.auth.uid == resource.data.creatorId;
      
      // Participants subcollection
      match /participants/{participantId} {
        allow read: if true;
        allow write: if request.auth != null;
      }
    }
  }
}
```

## القواعد الأمنية (Realtime Database)

```
json
{
  "rules": {
    ".read": true,
    ".write": "auth != null",
    "rooms": {
      "$roomId": {
        "video": {
          ".write": "auth != null"
        },
        "participants": {
          "$userId": {
            ".write": "auth != null"
          }
        }
      }
    },
    "chats": {
      "$roomId": {
        "messages": {
          ".write": "auth != null"
        }
      }
    }
  }
}
```

## طرق استخدام الرابط

### إنشاء غرفة
1. سجّل دخولك
2. اضغط على "إنشاء غرفة جديدة"
3. أدخل اسم الغرفة واختر نوعها
4. يمكنك إضافة رابط فيديو اختياري
5. شارك الرابط مع أصدقائك

### الانضمام لغرفة
1. سجّل دخولك
2. اضغط على رابط الدعوة أو أدخله يدوياً
3. استمتع بالمشاهدة مع الآخرين!

## المساهمة

如果你想贡献代码，请随时提交 Pull Request！

## الترخيص

MIT License
