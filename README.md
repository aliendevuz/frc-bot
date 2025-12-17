# 🚀 Firebase Remote Config Admin Bot

**Enterprise-grade Telegram bot** bilan Firebase Remote Config ni boshqaring. MVVM arxitekturasi, Server-driven UI, va Navigation Stack kutubxonasi bilan qurilgan.

---

## ✨ Asosiy Imkoniyatlar

- 📋 **Konfiguratsiyalar ro'yxati** - Barcha konfiguratsiyalarni pagination bilan ko'rish
- ➕ **Yangi qo'shish** - STRING, NUMBER, BOOLEAN, JSON tiplarida
- ✏️ **Tahrirlash** - Interactive inline keyboard orqali
- 🗑️ **O'chirish** - Confirmation dialog bilan
- 💾 **Working Copy** - O'zgarishlar apply qilmaguncha saqlanadi
- ✅ **Apply/Discard** - Xavfsiz commit va rollback
- 🔄 **Stack Navigation** - Android/iOS kabi back navigation
- ⚠️ **Danger Actions** - Unsaved changes alert
- 📊 **Real-time Sync** - Firebase bilan sync

---

## 🏗️ Arxitektura

### MVVM Pattern

```
┌─────────────────────────────────────────┐
│           Telegram Client               │
└─────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│              Handlers                   │
│  (Command, Callback, Text)              │
└─────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│            ViewModels                   │
│  (Business Logic, State Management)     │
└─────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│            Repositories                 │
│  (Data Access Layer)                    │
└─────────────────────────────────────────┘
                  │
        ┌─────────┴─────────┐
        ▼                   ▼
┌──────────────┐    ┌──────────────┐
│  DynamoDB    │    │   Firebase   │
│ (LocalStack) │    │ Remote Config│
└──────────────┘    └──────────────┘
```

### Core Components

**Navigation Stack Library**
- `push(page)` - Yangi page ochish
- `pop()` - Orqaga qaytish
- `replace(page)` - Page almashtirish
- `reset(page)` - Stack tozalash
- `canGoBack()` - Back mumkinligini tekshirish

**State Management**
- User state per session
- Working copy vs Applied copy
- Dirty fields tracking
- DynamoDB persistence

**Repository Pattern**
- `UserStateRepository` - User state CRUD
- `ConfigRepository` - Config CRUD + Firebase sync

---

## 📦 Installation

### 1. Prerequisites

- Node.js 18+
- Docker (LocalStack uchun)
- Telegram Bot Token
- Firebase Service Account JSON

### 2. Clone & Install

```bash
git clone <repository>
cd firebase-remote-config-bot
npm install
```

### 3. Setup Environment

```bash
cp .env.example .env
```

`.env` faylini to'ldiring:

```env
# Main bot token
BOT_TOKEN=123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11

# Dev bot for error logs
DEV_BOT_TOKEN=987654:XYZ-ABC9876mnOp-qrs12T3w4x567yu89
DEV_ADMIN_USER_ID=123456789

# Firebase credentials (JSON string)
FIREBASE_SERVICE_ACCOUNT={"type":"service_account","project_id":"..."}

# AWS/LocalStack
AWS_REGION=us-east-1
DYNAMODB_ENDPOINT=http://localhost:4566
AWS_ACCESS_KEY_ID=test
AWS_SECRET_ACCESS_KEY=test

# DynamoDB Tables
USER_STATES_TABLE=user_states
CONFIG_MODELS_TABLE=config_models
```

### 4. Start LocalStack

```bash
npm run setup:localstack
```

### 5. Create DynamoDB Tables

```bash
npm run setup:tables
```

### 6. Run Bot

```bash
# Development mode (hot reload)
npm run dev

# Production build
npm run build
npm start
```

---

## 🎮 Foydalanish

### Commands

| Command | Tavsif |
|---------|--------|
| `/start` | Botni boshlash |
| `/help` | Yordam xabari |
| `/home` | Bosh sahifaga qaytish |
| `/back` | Orqaga navigation |
| `/apply` | O'zgarishlarni saqlash |
| `/discard` | O'zgarishlarni bekor qilish |
| `/restart` | Botni qayta boshlash |
| `/end` | Sessiyani yakunlash |
| `/ai` | (Kelajakda) AI yordamchi |

### Navigation Flow

```
HOME
 ├── CONFIG_LIST (pagination)
 │    ├── CONFIG_DETAIL
 │    │    ├── Edit (inline)
 │    │    ├── Delete (confirmation)
 │    │    └── Reset (if dirty)
 │    └── CREATE_CONFIG
 │         ├── Step 1: Name
 │         ├── Step 2: Type
 │         └── Step 3: Value
 ├── CREATE_CONFIG
 ├── APPLY_CHANGES (if dirty)
 ├── HELP
 └── ABOUT
```

### UI Examples

**Home Page**
```
🏠 Firebase Remote Config - Admin Panel

📱 Telegram orqali Firebase Remote Config sozlamalarini boshqaring.

Funksiyalar:
• ⚙️ Konfiguratsiyalarni ko'rish va tahrirlash
• ➕ Yangi sozlamalar qo'shish
• 🗑 Kerakmaslarini o'chirish
• ✅ O'zgarishlarni Firebase'ga yuklash

⚠️ Saqlangan bo'lmagan 3 ta o'zgarish mavjud

[📋 Konfiguratsiyalar ro'yxati]
[➕ Yangi konfiguratsiya]
[✅ O'zgarishlarni saqlash]
[❌ O'zgarishlarni bekor qilish]
```

**Config Detail**
```
⚙️ feature_enable

Turi: BOOLEAN
Qiymati: true

⚠️ O'zgartirilgan
Eski qiymat: false

📅 Yaratilgan: 15/01/2025, 10:30
🔄 Yangilangan: 15/01/2025, 14:45

[✅ ON]  <- Toggle button
[🔄 Qaytarish]
[🗑 O'chirish]
```

---

## 🧪 Testing

### LocalStack DynamoDB

LocalStack running ekanligini tekshirish:

```bash
aws --endpoint-url=http://localhost:4566 dynamodb list-tables
```

### Manual Testing Flow

1. `/start` - Bot ishga tushadi
2. "Konfiguratsiyalar ro'yxati" - Listni ko'rish
3. Config tanlash - Detail page
4. Toggle/Edit - Working copy yangilash
5. Orqaga - List page
6. `/apply` - Changes apply qilish
7. Firebase'da tekshirish

---

## 📊 DynamoDB Schema

### Table: `user_states`

| PK | SK | Attributes |
|----|----|------------|
| USER#123 | STATE | stack, workingCopy, appliedCopy, dirtyFields, messageId, chatId, updatedAt |

### Table: `config_models`

| PK | SK | Attributes |
|----|----|-----------| 
| CONFIGS | CONFIG#feature_x | configKey, type, value, description, createdAt, updatedAt |

---

## 🔧 Architecture Deep Dive

### Navigation Stack

```typescript
class NavigationStack {
  push(pageType, state?)    // Yangi page qo'shish
  pop()                     // Oxirgi page o'chirish
  replace(pageType, state?) // Joriy page almashtirish
  reset(pageType, state?)   // Stack tozalash
  canGoBack()              // Back mumkinmi?
  getCurrentPage()         // Joriy page
  serialize()              // DynamoDB uchun
  deserialize()            // DynamoDB'dan
}
```

### State Manager

```typescript
class StateManager {
  createUserState(userId, chatId)
  getUserState(userId)
  updateWorkingCopy(userId, key, value)
  discardChanges(userId)
  applyChanges(userId)
  hasUnsavedChanges(userId)
}
```

### Repository Pattern

```typescript
class ConfigRepository {
  getAllConfigs()
  getConfig(key)
  createConfig(config)
  updateConfig(key, value)
  deleteConfig(key)
  syncFromFirebase()
  applyToFirebase(configs)
}
```

---

## 🚨 Error Handling

Bot barcha xatolarni avtomatik ushlaydi va DEV_BOT ga yuboradi:

```typescript
class ErrorLogger {
  logError(error, context)
  logInfo(message)
  logWarning(message)
}
```

Xato log format:

```
🚨 ERROR LOG

Time: 2025-01-15T10:30:00Z
Error: TypeError
Message: Cannot read property 'x' of undefined

Stack: at ConfigRepository.getConfig...

Context: {"userId": "123", "action": "get_config"}
```

---

## 🎯 Best Practices

### Working Copy Model

1. Foydalanuvchi edit qiladi → `workingCopy` yangilanadi
2. `dirtyFields` tracker o'zgarishlarni yozib boradi
3. Apply → `workingCopy` → `appliedCopy` + Firebase
4. Discard → `workingCopy` ← `appliedCopy`

### Danger Actions

`/home`, `/restart`, `/end` commands unsaved changes alertni ko'rsatadi:

```
⚠️ Diqqat!

Sizda 3 ta saqlanmagan o'zgarish mavjud.

[✅ O'zgarishlarni saqlash]
[❌ Bekor qilish va davom etish]
[🔙 Bekor qilish]
```

### DynamoDB Single-Table Design

- **Partition Key**: `USER#<userId>` yoki `CONFIGS`
- **Sort Key**: `STATE` yoki `CONFIG#<key>`
- Pay-per-request billing
- No GSI needed

---

## 🔮 Kelajakda

- [ ] `/ai` - ChatGPT integration
- [ ] Broadcast messages
- [ ] Analytics dashboard
- [ ] Multi-language support
- [ ] Role-based access control
- [ ] Config versioning
- [ ] A/B testing support

---

## 📝 License

MIT

---

## 🙏 Credits

Built with ❤️ using:
- [Telegraf.js](https://telegraf.js.org/)
- [Firebase Admin SDK](https://firebase.google.com/docs/admin/setup)
- [AWS SDK v3](https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/)
- [LocalStack](https://localstack.cloud/)
- [TypeScript](https://www.typescriptlang.org/)

---

**Happy Coding! 🚀**